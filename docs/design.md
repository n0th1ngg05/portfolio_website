# Design notes

**Purpose:** a personal brand site for everyone, with engineering and creative work as equal halves.

**Agreed:** dark theme since 23 December 2026 (near-black page, white text; it was white with black text before), one colour family per side across the dust and highlights: engineer blue, creator magenta; an iOS-style glass switch; cinematic motion; no portrait, photos or showreel; phone, WhatsApp and resume are public; CGPA is not; hosted on Netlify.

**Approaches considered:** one page with a switch (chosen), one long scroll (the second half gets seen less), two pages (no transition moment).

**The idea:** his handle is n0th1ng, so everything forms out of nothing. The page is a dark room with one cloud of glowing dust in it. The dust gathers into his name over a rolling sea, and scrolling breaks it apart and rebuilds it as each project. Everything else is black, white or glass; the accent colour appears only on the dust, on whatever is selected, and on the live part of a drawing. Engineer is blue, creator is magenta.

**How it carries through**
- The name always runs margin to margin: tall and narrow for the engineer, low and wide for the creator.
- Words sit above or to the left, dust sits below or to the right, so text never competes with it.
- The pointer is one bright speck of the dust: it sheds a trail, opens into a ring over anything you can press, and bursts on a click. Touch screens and reduced motion keep the normal pointer.
- The cursor opens a hole in the dust, a click sends a ring through it, and the eye in V.I.E.W follows the cursor.
- The switch lives in the header on the page's own margins. Tapping it scatters the dust, which gathers again in the other colour and the other width.
- On wide screens the projects share one fixed stage. Scrolling only chooses the next step; the words change in place and the dust always plays its change to the end, so every place someone can stop is a finished picture. A row of project names shows where you are and jumps between them.
- Each engineering project is explained by two forms the dust takes as you scroll: one brain, then a master and four workers; a queue at the lights, then the green; an eye, then a person past the fence; one server, then two pools without it; an outline, then the working KontrolPanel.
- The creator side is an LED wall playing Lights, Camera, Action and Replay, with no event names; tapping it sends a ripple.
- The career timeline is threads of light. The dust builds the grid first, and only when it stands does a playhead sweep to today and draw the threads; pointing at one shows its details.
- Dots that make letters and figures are evenly spaced, outline first. Random dots clump and read as TV static.
- Check every change at 1536 x 730 as well: that is what a common Windows laptop shows.
- Type is one family at medium weight. Size and brightness make the hierarchy, not boldness.

**Build:** Vite, React, TypeScript, GSAP ScrollTrigger, one hand-written WebGL particle system (`src/field/`: 60,000 particles, 20,000 on phones), plain CSS. No backend. Without WebGL the name is plain white text and each project shows a flat diagram from `src/diagrams/`. Reduced motion shows the dust standing still.
