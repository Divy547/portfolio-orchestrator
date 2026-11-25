'use client';
// The backend instant-proof: a small, honest, in-browser simulation of a real project's event delivery rules
// (outbox, idempotency, retry with backoff and jitter, dead-letter queue, replay). Every rule comes from the
// flagship's repo through `content/site.json` `proof.rules` (source labelled); nothing here is measured, and
// the disclaimer says so. No server, no network. Waits are shortened; the log shows the real computed delay.
//
// Accessibility: real buttons, a polite live log, counts as a description list. Reduced motion: no pulse
// animation (CSS), shorter waits; the state changes still happen. Without JS the stages and intro still render.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { ProofSpec } from '@/lib/content';

type DState = 'PENDING' | 'IN_FLIGHT' | 'COMPLETED' | 'FAILED' | 'DEAD_LETTER';
type Delivery = { id: string; eventId: string; state: DState; attempts: number; max: number };
type Stage = ProofSpec['stages'][number]['id'];
type LogKey = keyof ProofSpec['log'];

const fmt = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function EventPipeline({ spec }: { spec: ProofSpec }) {
  const { rules, log: L } = spec;
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [events, setEvents] = useState(0);
  const [lines, setLines] = useState<{ n: number; text: string }[]>([]);
  const [active, setActive] = useState<Stage | null>(null);
  const [receiverUp, setReceiverUp] = useState(true);
  const [reduced, setReduced] = useState(false);

  const gen = useRef(0);          // bumps on reset/unmount: every pending async step checks it and stops
  const seq = useRef(0);
  const lineNo = useRef(0);
  const upRef = useRef(true);
  const dels = useRef<Delivery[]>([]);
  const lastEvent = useRef<{ id: string; key: string } | null>(null);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    const t = timers.current;
    return () => { mq.removeEventListener('change', sync); gen.current++; t.forEach(id => window.clearTimeout(id)); t.clear(); };
  }, []);

  const say = useCallback((key: LogKey, v: Record<string, string | number> = {}) => {
    lineNo.current += 1;
    const n = lineNo.current;
    setLines(prev => [...prev.slice(-7), { n, text: fmt(L[key], v) }]);
  }, [L]);

  const patch = useCallback((id: string, p: Partial<Delivery>) => {
    dels.current = dels.current.map(d => (d.id === id ? { ...d, ...p } : d));
    setDeliveries(dels.current);
  }, []);

  const wait = useCallback((ms: number, g: number) => new Promise<boolean>(resolve => {
    const id = window.setTimeout(() => { timers.current.delete(id); resolve(g === gen.current); }, ms);
    timers.current.add(id);
  }), []);

  const step = reduced ? 60 : 420;

  // One delivery's life. A fresh delivery is claimed from the outbox by the worker and enqueued; a retry or a replay
  // goes back through the queue (a delayed job), not through the outbox. Then the dispatcher claims it and POSTs.
  const run = useCallback(async (id: string, g: number, fresh: boolean) => {
    let first = fresh;
    for (;;) {
      const d = dels.current.find(x => x.id === id);
      if (!d) return;
      if (first) {
        setActive('worker'); say('claimed', { id: d.eventId });
        if (!(await wait(step, g))) return;
        setActive('queue'); say('enqueued', { id: d.eventId });
        if (!(await wait(step, g))) return;
      } else {
        setActive('queue');
        if (!(await wait(step, g))) return;
      }
      first = false;
      setActive('dispatcher'); patch(id, { state: 'IN_FLIGHT' });
      say('posting', { id: d.eventId, n: d.attempts + 1, max: d.max });
      if (!(await wait(step, g))) return;
      setActive('receiver');
      if (upRef.current) {
        patch(id, { state: 'COMPLETED', attempts: d.attempts + 1 });
        say('delivered', { id: d.eventId });
        if (!(await wait(step, g))) return;
        setActive(null);
        return;
      }
      const attempts = d.attempts + 1;
      say('failed', { id: d.eventId, n: attempts, max: d.max });
      if (attempts >= d.max) {
        patch(id, { state: 'DEAD_LETTER', attempts });
        say('deadLetter', { id: d.eventId, max: d.max });
        setActive(null);
        return;
      }
      patch(id, { state: 'FAILED', attempts });
      // The real rule: delay = random in [0, min(max, base * 2^(attempt - 1))), "full jitter".
      const ceiling = Math.min(rules.maxDelayMs, rules.baseDelayMs * 2 ** (attempts - 1));
      const delay = Math.floor(Math.random() * ceiling);
      say('retry', { id: d.eventId, delay: secs(delay), ceiling: secs(ceiling) });
      setActive(null);
      if (!(await wait(reduced ? 80 : Math.min(1500, Math.max(300, delay / 5)), g))) return;
    }
  }, [patch, say, step, wait, reduced, rules.baseDelayMs, rules.maxDelayMs]);

  const send = useCallback(() => {
    const g = gen.current;
    seq.current += 1;
    const n = seq.current;
    const eventId = `evt_${n}`;
    const key = `order-${n}`;
    lastEvent.current = { id: eventId, key };
    setEvents(c => c + 1);
    setActive('api'); say('accepted', { id: eventId, key });
    const delivery: Delivery = { id: `dlv_${n}`, eventId, state: 'PENDING', attempts: 0, max: rules.maxAttempts };
    dels.current = [...dels.current, delivery];
    setDeliveries(dels.current);
    void (async () => {
      if (!(await wait(step, g))) return;
      setActive('outbox'); say('outbox', { id: eventId });
      if (!(await wait(step, g))) return;
      await run(delivery.id, g, true);
    })();
  }, [rules.maxAttempts, run, say, step, wait]);

  const duplicate = useCallback(() => {
    const last = lastEvent.current;
    if (!last) { say('idle'); return; }
    setActive('api'); say('duplicate', { id: last.id, key: last.key });
    void wait(step, gen.current).then(ok => { if (ok) setActive(null); });
  }, [say, step, wait]);

  const setUp = useCallback((up: boolean) => {
    upRef.current = up; setReceiverUp(up);
    say(up ? 'receiverUp' : 'receiverDown');
  }, [say]);

  const replay = useCallback(() => {
    const g = gen.current;
    const dead = dels.current.filter(d => d.state === 'DEAD_LETTER');
    for (const d of dead) {
      patch(d.id, { state: 'PENDING', max: d.attempts + rules.replayExtraAttempts });
      say('replay', { id: d.eventId, extra: rules.replayExtraAttempts });
      void run(d.id, g, false);
    }
  }, [patch, rules.replayExtraAttempts, run, say]);

  const reset = useCallback(() => {
    gen.current += 1;
    timers.current.forEach(id => window.clearTimeout(id)); timers.current.clear();
    dels.current = []; setDeliveries([]); setEvents(0); setLines([]); setActive(null);
    seq.current = 0; lastEvent.current = null; upRef.current = true; setReceiverUp(true);
  }, []);

  const count = (s: DState) => deliveries.filter(d => d.state === s).length;
  const deadCount = count('DEAD_LETTER');

  return (
    <section id="proof" className="section proof" data-depth="logic" aria-labelledby="proof-h">
      <header data-reveal="">
        <p className="kicker mono">{spec.kicker}</p>
        <h2 id="proof-h" className="display">{spec.heading}</h2>
        <p>{spec.intro}</p>
      </header>

      <div className="pipe" data-reveal="" data-live="">
        <ol className="pipe-stages">
          {spec.stages.map((s, i) => (
            <li key={s.id} className={`pipe-stage${active === s.id ? ' active' : ''}`} data-stage={s.id} style={{ '--i': i } as CSSProperties}>
              <span className="pipe-label">{s.label}</span>
              <span className="pipe-note">{s.note}</span>
            </li>
          ))}
        </ol>

        <div className="pipe-controls">
          <button type="button" className="btn" onClick={send}>{spec.controls.send}</button>
          <button type="button" className="btn ghost" onClick={duplicate}>{spec.controls.duplicate}</button>
          <button type="button" className="btn ghost" aria-pressed={!receiverUp} onClick={() => setUp(!receiverUp)}>
            {receiverUp ? spec.controls.receiverDown : spec.controls.receiverUp}
          </button>
          <button type="button" className="btn ghost" onClick={replay} disabled={deadCount === 0}>{spec.controls.replay}</button>
          <button type="button" className="link-btn" onClick={reset}>{spec.controls.reset}</button>
        </div>

        <div className="pipe-grid">
          <dl className="pipe-counts mono">
            <div><dt>{spec.states.events}</dt><dd data-count="events">{events}</dd></div>
            <div><dt>{spec.states.outbox}</dt><dd data-count="outbox">{events}</dd></div>
            <div><dt>{spec.states.pending}</dt><dd data-count="PENDING">{count('PENDING')}</dd></div>
            <div><dt>{spec.states.inFlight}</dt><dd data-count="IN_FLIGHT">{count('IN_FLIGHT')}</dd></div>
            <div><dt>{spec.states.completed}</dt><dd data-count="COMPLETED">{count('COMPLETED')}</dd></div>
            <div><dt>{spec.states.failed}</dt><dd data-count="FAILED">{count('FAILED')}</dd></div>
            <div><dt>{spec.states.deadLetter}</dt><dd data-count="DEAD_LETTER">{deadCount}</dd></div>
          </dl>
          <div className="pipe-log mono" role="log" aria-live="polite" aria-label={spec.heading}>
            <ol>
              {lines.length === 0 ? <li className="idle">{L.idle}</li> : lines.map(l => <li key={l.n}>{l.text}</li>)}
            </ol>
          </div>
        </div>
        <p className="pipe-disclaimer mono">{spec.disclaimer}</p>
      </div>
    </section>
  );
}
