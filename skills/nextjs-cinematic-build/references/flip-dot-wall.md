# The flip-dot wall

`theme.id: flip-dot`. A ready-made theme beside STRATA. The page is one wall of small discs, like an old departure board, and it stays behind every section. It writes the person's name, acts out each project, draws the skills, the figures, the portrait and the contact buttons. Discs flip away wherever there are words. It comes with a dark and a light mode, answers the cursor, and uses no 3D library.

Live example: https://divy547.vercel.app, code: https://github.com/Divy547/portfolio-v3.

## Install it

```bash
node scripts/scaffold.mjs --root $SITE --theme flip-dot            # from this skill's folder
node scripts/scaffold.mjs --root <empty folder> --theme flip-dot --sample   # try it with a fictional person
```

`examples/flip-dot/content/site.json` is a complete, valid content file. Copy its shape, never its words.

## How it works

| File in `src/components/wall/` | Job |
|---|---|
| `Wall.tsx` | Mounts the canvas after first paint. Steps aside with reduced motion, no WebGL or Save-Data |
| `engine.ts` | Reads the page, decides what every disc shows, draws it all with one shader |
| `pics.ts` | The pictures. Each is a pure function of time |
| `surface.ts` | What pictures are drawn with: `line`, `dot`, `box`, `poly`, `path`, `put` (letters) |
| `glyphs.ts` | Letter outlines of the heading font: A to Z, 0 to 9, `. , % + - / < > $ & #` and k m s x h b g |
| `WallStill.tsx` | The same picture as an SVG, made at build time, for everyone without the live wall |

The page talks to the wall through attributes only:

| Attribute | Meaning |
|---|---|
| `data-pic="retry"` | Perform this picture inside this element's box |
| `data-arg="..."` | What the picture should show: a name, a figure, the chosen project |
| `data-clear` | Discs move out of the way, so words never sit on dots. `data-clear="off"` pauses that |
| `data-solid` | The cursor does not knock discs over here (buttons) |

A new section needs no engine work: give its text `data-clear`, give an empty box `data-pic`, and put a `<WallStill>` of the same picture in it.

## Content it needs (`site.json`, `projects.json`)

- `tokens` and `tokensLight`, both complete. `accent` is also used for text, so it needs 4.5:1 on the canvas. In the light mode big shapes may be brighter: `tokensLight.shape`, 3:1. The validator measures them.
- `wall: { word, extra }`. `word` breaks as the visitor scrolls and is repaired as `word` + `extra`, with `extra` in the accent colour. Up to 9 letters each. A handle with a natural split is ideal (`MAYA` and `JS`). `extra` may be left out; never invent a nickname.
- `hero.bands`: exactly two, because the wall's timing is built around them: whole (`[0, 0.29]`, `align: left`), broken (`[0.33, 0.63]`, `align: right`), then `settle` for the repair. `heightVh` about 466. The three lines should be a small story about this person's work: what I build, what goes wrong, what still holds.
- `pic` for every flagship and, if wanted, every experience item (table below). Give each project its own.
- `sections.skills.style: dial`: 5 to 14 skills, each tagged with the projects that use it (`in`). `makes` marks a technology the project generates for others and is drawn as a ring.
- `sections.why` (optional): reasons to hire them. `figure` is written by the wall ("696"), `before` makes it turn from the old figure to the new one ("5.4s" to "0.8s"). The wall is decoration, so the same figure must be in `body`. Every figure needs a source. `tools` adds one more reason beside the build loop.
- `sections.contact`: `cta` is the big disc and the first three `actions` are the small ones. Keep labels to three words.
- `resume: { label, href }`: the pill button. It appears only when that PDF is in `public/`.
- `fonts`: Overpass is wired in, because the letters on the wall are cut from it.

## Pictures

| `pic` | What the visitor sees | Good for |
|---|---|---|
| `retry` | A message bounces off a closed door and arrives on the third try | Webhooks, queues, payments, anything with retries |
| `monitor` | Checks slide past, some fail, an incident opens and closes | Monitoring, tests, alerts |
| `swap` | A dashed outline fills in, then everything appears at once | Generators, deploys, build tools, migrations |
| `companion` | A small face that looks around, blinks and asks for you | Assistants, bots, desktop helpers |
| `sync` | Change the laptop and the phone follows | Sync, offline first, shared documents |
| `chat` | A question, three dots, an answer | Chat, support, language models |
| `network` | A signal spreads through layers to one answer | Machine learning, search, recommendations |
| `build` | Parts of a screen fly in and lock into place | Front end, design systems, site builders |
| `load` | Load climbs, response time drops once it is tuned | Performance work |
| `fanout` | One message reaches three servers | Pub/sub, real-time, notifications |
| `merge` | A branch leaves, gets commits, comes back | Open source work |
| `loop` | Change, test, keep or undo | Tools, automation, agents |

**Drawing a new one** is the best way to make the wall theirs. In `pics.ts` add a `Pic` and an entry in `PICS`:

- Size everything from `unit(w, h)`, so it works in any box. Lines under 1.4 discs disappear.
- One idea, three or four shapes, a loop of 5 to 13 seconds, and a clear end state. `still` is the moment that explains it best.
- `HOT` is the part that matters, `CREAM` the rest, `DIM` a hint, `OFF` cuts a hole. No grey, no thin outlines.
- Let things ease between places. Use `turns` only for the big moment, when discs flip one by one.
- Cover the caption and ask what the project does. If the picture doesn't say, change it.

## The portrait

Three states, set by the files that exist:

- **Drawn** (made for this theme): the wall draws the person in four inks, disc by disc. The photo is not on the site.
  ```bash
  uvx --from 'rembg[cpu,cli]' rembg i -om -m isnet-general-use .portfolio/inbox/portrait.jpg .portfolio/raw/matte.png
  uvx --with pillow,numpy,scipy,scikit-image python scripts/portrait-discs.py .portfolio/inbox/portrait.jpg .portfolio/raw/matte.png public/media/portrait
  ```
  Both run on the person's own computer. The first one downloads its model once, so ask before running it. Any other clean black and white cut-out works too. Then `media.mjs manifest` records `drawn`. **Look at `tone.webp`:** it must be a rough map in a few steps, not a small grey copy of the photo.
- **Ready**: the untouched photo, through `media.mjs portrait`.
- **Pending**: the initials on a disc.

Run the second command again whenever the colours change.

## Changing the look

- Colours: `tokens` and `tokensLight`. The icon, the stills and the portrait inks follow.
- Disc size: `--cell` in `globals.css` and `cellFor()` in `engine.ts`. Change both. Under 5px the wall stops looking like discs.
- Another font: change the imports in `layout.tsx`, then cut new letters with `scripts/glyphs.py`. Check that its licence allows it.

## Lessons from building it

- Drawing whole discs looked like pixel art. Neighbouring lit discs now join into one smooth shape, and that is what makes it look sharp. Keep it.
- A photo or a cut-paper portrait looked pasted on. Drawn by the wall in the wall's inks, it belongs.
- On a laptop each section fits one screen. Check 1280x720 and 1440x900 for anything cut off.
- A global `a:hover` colour turned the orange button's label orange, and it vanished. Any link on a filled shape needs its own hover colour.
- Preload the main font. Without that the headline shifted when it arrived (CLS 0.059, then 0).
- Lighthouse on a machine without a GPU scored the phone at about 70, because software drawing counts as blocking time. The same build scored 98 on a real host. Judge the deployed site.
