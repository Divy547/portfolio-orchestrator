# Signature moments

Every portfolio needs one thing people remember. Choose one and carry it through the page. It must come from the person's work: if you cannot finish "this belongs here because…", keep looking for the right one instead of dropping it. The table is a starting point. The best one is often more specific.

**Every one of these needs** a finished still state (reduced motion, no WebGL, slow phones), a keyboard or tap route, normal page scroll, the headline as real HTML text, and lazy loading for anything heavy.

| Moment | Belongs to | Cost | Start with |
|---|---|---|---|
| A wall that acts things out | Systems with a visible behaviour: retries, sync, checks | Ready | the `flip-dot` theme |
| A descent through layers | Systems, infrastructure, full stack | Ready | the `descent` theme |
| One scene behind the whole page | A process with stops: a request, a delivery, a build | High | `nextjs-cinematic-build/references/custom-scene.md`, `scope: page` |
| Pull-back reveal | Scale, context, "one part of something bigger" | Low to medium | `assets/signature/pull-back-reveal.html` |
| X-ray cursor | Anything with an inside: hardware, code behind a screen, before and after | Low | `assets/signature/xray-cursor.html` |
| Draggable 3D gallery | Work that is images: apps, photos, games | Low to medium | `assets/signature/drag-gallery.html` |
| Isometric flyover | Cities, logistics, system maps | Medium to high | SVG, or Three.js with an orthographic camera |
| Scroll-driven comic | A story, a history, how it works | Medium, mostly artwork | pinned sections and the band driver |
| Point cloud portrait | One person, data, music | Medium | Three.js `Points` |
| Paper cutout collage | Food, children, culture | Low to medium | layered SVG |
| Drivable world, walk-in room | Games and 3D work | Very high | only when that is the person's job |

The three files in `assets/signature/` are small, plain HTML studies. Open them in a browser, then port the idea into the site's own components and colours.

## Notes on building them

- **Pull-back reveal.** Start tight on a detail that seems complete, then scale down to show what it is part of. Use a sticky section with `animation-timeline: view()`. Draw it at its largest size so the close-up stays sharp. One per page.
- **X-ray cursor.** Two layers that line up exactly; the top one is masked with a circle at the pointer. On touch: drag. By keyboard: a button that shows the whole inside.
- **Draggable gallery.** A curved strip with inertia, snap and resistance at the ends. Arrow keys and visible buttons work too. Tell a drag from a click with a 6px threshold.
- **Isometric flyover.** The camera glides between named places tied to sections. One light direction.
- **Comic.** Real sections in reading order. Pin a panel only while something changes in it. Bubbles are HTML text. Stacked on phones.
- **Point cloud portrait.** Settle into the likeness within 2 seconds and then mostly rest. Only the user's own photo, processed on their computer.
- **Collage.** Visible cut edges, one light direction, short hard shadows, movement under 40px. A collage of stock icons looks cheap.

Good company, not a replacement: a headline at an unexpected scale, the real product running live, one superb photo.
