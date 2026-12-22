# Motion principles

Motion has two jobs with different rules.

- **Interface motion** explains what changed and where it came from. If nothing is lost when it is instant, make it instant.
- **Scene motion** shows the subject and makes the page worth remembering. Do not use the interface rules to argue it away.

## The motion floor

A portfolio has all five, unless the user chose `calm` (which may drop the third and fourth):

1. **Opening:** something happens by itself in the first 2 seconds, and it says what the person does.
2. **Living scene:** made from the subject's real behaviour, and it continues past the hero.
3. **Scroll scene:** at least one section where scrolling changes the scene, not only fades text in.
4. **Something to do:** one direct action with a visible result.
5. **Ending:** the contact section is designed as a payoff.

## Scene motion that works

- One scene, many views. Each section gets its own view of it.
- Real behaviour over random movement: a real retry, a real merge.
- `v += (goal - v) * (1 - exp(-dt * 6))` feels the same at any frame rate and can always be interrupted.
- On phones the text sits low, so move the subject up instead of only shrinking it.
- Native scrolling, a pause button, sections pinned with `position: sticky`, resolution that drops on slow devices.

## Interface timing

| Use | Duration | Easing |
|---|---|---|
| Press, hover, toggle | 100 to 160ms | ease-out |
| Menu, tooltip | 150 to 220ms | ease-out; leaving is about 25% faster |
| Dialog, sheet | 220 to 350ms | ease-out |
| Shared element, page change | 300 to 500ms | ease-in-out |
| Signature moment | as needed | choreographed, runs once |

## Rules worth keeping in mind

| Principle | Rule |
|---|---|
| Slow in, slow out | Entering: ease-out. Moving on screen: ease-in-out. Linear only for scroll-driven values |
| Arcs | Something that crosses the screen follows a curve |
| Anticipation | A small opposite move first, 60 to 100ms. Not on frequent actions |
| Follow-through | Parts settle at different times, or overshoot 2 to 5% |
| Staggering | 30 to 60ms apart, at most 6 items, in reading order |
| Exaggeration | One property, one element, at the best moment |
| Solid drawing | One light, one perspective, consistent weight |
| Origin | Things grow from what opened them. Start at `scale(.96)`, never 0 |
| Interruptible | It can be reversed halfway without a jump. Never block input until it ends |
| Rubber banding | Past a limit, movement resists. Never on page scroll |
| Quick answer | Show a press within 100ms and a result within 400ms |
| Large, near targets | 44px minimum on touch |
| Few choices | One primary action per view |
| One exception | Only one thing per view looks different. That is the accent's job |
| Peak and end | Spend the effort on the best moment and the last one |

## Before finishing

- Press everything twice, quickly. Reverse it halfway. Nothing jumps or queues.
- Turn on reduced motion: all content is visible and finished.
- Anything that moves by itself for more than 5 seconds can be paused. Loops stop off screen.
