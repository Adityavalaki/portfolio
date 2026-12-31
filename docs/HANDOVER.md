# HANDOVER
Lane: B (real users): public portfolio with a contact form; recruiters would notice if it broke.
Read first: ARCHITECTURE.md, CONSTRAINTS.md

<!-- Newest entry on top. Five lines, every session. -->
## 2026-12-16 — model: Claude Haiku 5.5, then Claude Opus 5.5
- Done: the race flag is a still flag in the top bar with a lap count; its message is smaller, in the bottom right corner (D-015). Both are on main.
- In progress: nothing.
- Broken or risky: main went ahead before defense/portfolio-site.md was written. The live site was not checked after the push. Pawport's links (ASSUMPTIONS 11) and real sponsor logos (ASSUMPTIONS 9) are still open. Not tried on a real phone, Safari or Firefox.
- Next: check the live site; try a real phone; write defense/portfolio-site.md in Aditya's own words.
- Do not touch: #runnerMsg must stay outside .runner. The bar slides with a transform, which would drag the fixed message along with it.

## 2026-12-15 (eighth change) — model: Claude Opus 5.5
- Done: two projects added, F1 Race Strategy Analysis (06) and Pawport (07); the cover now counts 07 projects.
- In progress: nothing.
- Broken or risky: Pawport's links still carry the old repo name in their addresses (ASSUMPTIONS 11). Real sponsor logos (ASSUMPTIONS 9). Not tried on a real phone, Safari or Firefox.
- Next: rename that repo and its Vercel address, then update the two links; try a real phone; write defense/portfolio-site.md in Aditya's own words; then merge to main.
- Do not touch: the project count sits in index.html and in tests/cover.check.cjs. Change both together.

## 2026-12-15 (seventh change) — model: Claude Opus 5.5
- Done: the scrolling pauses are fixed, in style.css only (bugs/BUG-001.md).
- In progress: nothing.
- Broken or risky: real sponsor logos (ASSUMPTIONS 9). Not tried on a real phone, Safari or Firefox.
- Next: try a real phone; write defense/portfolio-site.md in Aditya's own words; then merge to main.
- Do not touch: no backdrop-filter, and no filter on anything that contains moving parts. They bring the pauses back.

## 2026-12-15 (sixth change) — model: Claude Opus 5.5
- Done: the 3D car in the technical spec is rebuilt: smooth bodywork, lacquered paint with Aditya's name, a window onto the engine, real shadows.
- In progress: nothing.
- Broken or risky: fast scrolling still pauses for 0.2 to 0.45 s at four places (scroll 120, 240, 960 and 6000 on a 1440 px screen). It happens without the 3D car too; cause not found. Real sponsor logos (ASSUMPTIONS 9). Not tried on a real phone, Safari or Firefox.
- Next: find those pauses; try a real phone; write defense/portfolio-site.md in Aditya's own words; then merge to main.
- Do not touch: the order of the triangles in loft() (car3d.js). Reversed, the body turns inside out and its text reads backwards.

## 2026-12-15 (fifth change) — model: Claude Opus 5.5
- Done: the loading screen is an F1 start: five red lights, then lights out.
- In progress: nothing.
- Broken or risky: the portrait shows real sponsor logos (ASSUMPTIONS 9). Not tried on a real phone, Safari or Firefox.
- Next: try it on a real phone; write defense/portfolio-site.md in Aditya's own words; then merge to main.
- Do not touch: the 4 s limit in script.js. It opens the page even if a picture never loads.

## 2026-12-15 (fourth change) — model: Claude Opus 5.5
- Done: wind tunnel behind the cover instead of the road; the circuit car drives smoothly; the 3D scenes are built before the visitor scrolls.
- In progress: nothing.
- Broken or risky: the portrait shows real sponsor logos (ASSUMPTIONS 9). Not tried on a real phone, Safari or Firefox.
- Next: try it on a real phone; write defense/portfolio-site.md in Aditya's own words; then merge to main.
- Do not touch: the shade in `.road::after` (style.css). Without it the smoke is too bright behind the small text.

## 2026-12-15 (third change) — model: Claude Opus 5.5
- Done: new portrait photo; liquid hover reveal; race flags; speed-limited car on the circuit; 3D car with team radio in the technical spec.
- In progress: Aditya is choosing a new cover background from six ideas.
- Broken or risky: the portrait shows real sponsor logos (ASSUMPTIONS 9). Not tried on a real phone, Safari or Firefox.
- Next: pick the background; try it on a real phone; write defense/portfolio-site.md in Aditya's own words; then merge to main.
- Do not touch: driver.webp and helmet.webp share one 960x1056 frame, and PAD in reveal.js must match .suit__liquid in style.css.

## 2026-12-15 (second change) — model: Claude Opus 5.5
- Done: racing suit and helmet over the portrait with a hover lens; circuit and car down the page; light streaks; road behind the contact section.
- In progress: nothing.
- Broken or risky: the suit and helmet pictures are AI-generated. Not tried on a real phone, Safari or Firefox.
- Next: try it on a real phone; write defense/portfolio-site.md in Aditya's own words; then merge to main.
- Do not touch: suit.webp, race.webp and cover.webp share one 960x1056 frame. Change one and the lens no longer lines up.

## 2026-12-15 — model: Claude Opus 5.5
- Done: Hyperspeed road as the cover background; load, scroll and reveal motion from the MotionSites "Pitwall" spec; docs scaffolded.
- In progress: racing-suit portrait with a hover lens, and page-wide motion.
- Broken or risky: none known. CV download links fixed.
- Next: try the cover on a real phone; write defense/portfolio-site.md in Aditya's own words.
- Do not touch: the licence notice at the top of hyperspeed.js.
