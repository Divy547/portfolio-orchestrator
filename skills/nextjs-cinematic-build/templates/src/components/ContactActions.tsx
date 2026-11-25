'use client';
// Contact actions that work without a mail client: a plain link opens (LinkedIn, GitHub, the résumé PDF, a webmail
// compose URL, a mailto), and a "copy" button puts the address on the clipboard and says so. Labels come from
// content/site.json (`sections.contact.actions`). The copy state is announced politely for screen readers.
import { useEffect, useRef, useState } from 'react';
import type { ContactAction } from '@/lib/content';

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}

export function ContactActions({ actions }: { actions: ContactAction[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  const live = actions.find(a => a.kind === 'copy' && a.label === copied);
  const liveText = live && live.kind === 'copy' ? live.copiedLabel : '';

  return (
    <div className="contact-actions">
      {actions.map(a => a.kind === 'copy' ? (
        <button
          key={a.label}
          type="button"
          className="btn ghost"
          onClick={async () => {
            if (!(await copyText(a.value))) return;
            setCopied(a.label);
            if (timer.current !== null) window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(null), 2200);
          }}
        >
          {copied === a.label ? a.copiedLabel : a.label}
        </button>
      ) : (
        <a
          key={a.label}
          className="btn ghost"
          href={a.href}
          {...(/^https?:/.test(a.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          {...(/\.pdf($|\?)/i.test(a.href) ? { download: '' } : {})}
        >
          {a.label}
        </a>
      ))}
      <span className="sr-only" role="status" aria-live="polite">{liveText}</span>
    </div>
  );
}
