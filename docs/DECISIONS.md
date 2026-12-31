# DECISIONS
<!-- One entry per meaningful decision, drafted BEFORE the change. Newest at the bottom. -->

## D-001: Port Hyperspeed to plain JavaScript
Date: 2026-12-15   Model: Claude Opus 5.5
Context: Hyperspeed is a React component; this site is static HTML with no build step.
Options:   1) add React and a bundler  2) port it to one ES module  3) record it as a looping video
Chosen: 2
Why: only one effect is needed, and the component is already plain three.js inside a useEffect.
Trade-off: upstream fixes have to be copied over by hand.
Revisit if: the site moves to React.

## D-002: Self-host three.js
Date: 2026-12-15   Model: Claude Opus 5.5
Options:   1) CDN import  2) two pinned files in assets/vendor  3) npm plus bundler
Chosen: 2
Why: no third-party host can change or drop the code, and there is still no build step.
Trade-off: about 180 KB gzipped, not tree-shaken; updates are manual.
Revisit if: a second library or a build step arrives.

## D-003: Dark cover, red glow instead of the red panel
Date: 2026-12-15   Model: Claude Opus 5.5
Options:   1) light-theme road on paper  2) dark cover, keep the panel  3) dark cover, glow behind the portrait
Chosen: 3
Why: light trails need a dark ground; the panel hid the oncoming traffic and most of the road on phones.
Trade-off: the site is no longer light throughout, and the flat red panel is gone.
Revisit if: Aditya prefers the panel (restore the old `.cover__block` rule in style.css).

## D-004: Take motion values from MotionSites, not its media
Date: 2026-12-15   Model: Claude Opus 5.5
Context: the account has no Studio plan, so generated video, images and premium designs are locked.
Options:   1) buy a plan  2) use the free Pitwall spec's timings and easing  3) copy Pitwall's card spiral
Chosen: 2
Why: free, and it fits the race theme. The spiral needs fictional campaign photos that say nothing about Aditya.
Trade-off: no bespoke video.
Revisit if: a plan is bought.

## D-005: Racing suit and helmet as two aligned pictures (superseded by D-007)
Date: 2026-12-15   Model: Claude Opus 5.5
Context: Aditya asked for a racing suit and helmet over the portrait, with the photo showing in a circle on hover.
Options:   1) draw the suit in SVG  2) a 3D model  3) generated pictures lined up with the real photo
Chosen: 3 (Canva image generation, then cut out and aligned with OpenCV)
Why: it has to look like the same person in the same pose, or the lens shows a mismatch. The suit picture keeps the real head.
Trade-off: 126 KB more on first load, and the suit is not a real photo.
Revisit if: a real photo in a suit exists. It must match the 960x1056 frame.

## D-006: A circuit and car as the page-wide motion
Date: 2026-12-15   Model: Claude Opus 5.5
Context: the motion should run through the whole page, related to the road but not the same.
Options:   1) the WebGL road behind every section  2) an SVG circuit in the margins, road only at the start and end
Chosen: 2
Why: trails behind long text hurt reading and cost battery. The margins and section gaps are empty.
Trade-off: on phones the margin is 16px, so the track and car are small.
Revisit if: the section padding or page margins change a lot.

## D-007: New portrait, opened by a liquid stroke
Date: 2026-12-15   Model: Claude Opus 5.5
Context: Aditya sent a photo already in a racing suit, and rejected the suit-up animation, the round lens and the automatic glimpse.
Options:   1) round lens  2) a flame that burns the helmet away  3) a liquid stroke that follows the pointer
Chosen: 3. Option 2 was built first and rejected: "flame" meant the smooth movement, as on landonorris.com, not fire.
Why: a small fluid simulation carries the opening, so the stroke bends, thins to a point and closes by itself. A masked trail without flow looks like a smear.
Trade-off: needs WebGL 2 with half-float textures. Without it the helmet fades on hover.
Revisit if: the helmet should be what hovering reveals, with the face at rest. Then swap which layer the stroke cuts.

## D-008: Race flags react to scrolling, and the car has a top speed (the flag's place and look: D-015)
Date: 2026-12-15   Model: Claude Opus 5.5
Context: the car should move as the reader scrolls, fall behind a fast reader, and flags should say so.
Options:   1) judge by scroll speed  2) judge by the distance between reader and car
Chosen: 2 for the blue flag, scrolling or stopped for green and VSC yellow, end of page for the chequered flag
Why: the message says "stay with the car", so it must be true on screen: blue shows when the car is over half a screen behind.
Trade-off: one more fixed element. Its message folds away after 4.5 s.
Revisit if: readers find the flag distracting.

## D-009: The 3D car is built in code
Date: 2026-12-15   Model: Claude Opus 5.5
Context: the technical spec needs a 3D car where each part can be pointed at.
Options:   1) a downloaded model  2) Spline or a video  3) shapes built in car3d.js with the three.js already on the site
Chosen: 3
Why: each part is its own group, so it can be highlighted and named. No licence question, no multi-megabyte download.
Trade-off: simpler surfaces than a modelled car.
Revisit if: a licensed model with separate parts is available.

## D-010: A wind tunnel behind the cover, the road only at the end
Date: 2026-12-15   Model: Claude Opus 5.5
Context: Aditya picked "Wind tunnel" from six live ideas (sparks, rain, start lights, live timing and slipstream were the others).
Options:   1) wind tunnel on the cover, road behind contact  2) wind tunnel in both places  3) remove the road
Chosen: 1
Why: Aditya asked about the home screen only. The smoke bends around the portrait, so cover and portrait read as one picture. It needs no library.
Trade-off: two backgrounds to look after.
Revisit if: the road no longer fits next to the wind tunnel. Then option 3 also removes hyperspeed.js.

## D-011: The car on its own layer, the 3D scenes built early
Date: 2026-12-15   Model: Claude Opus 5.5
Context: the car jerked. It overshot and snapped to a stop, changed speed at once in corners, moved in 8px steps, and the page froze while 3D scenes were built mid-scroll.
Options:   1) only soften the car's motion  2) also remove the work that blocked each frame
Chosen: 2
Why: measured at reading speed, the 95th percentile speed jump per frame fell from 928 to about 130 px/s, the fastest turn in normal scrolling from over 3000 to about 800 degrees/s, and the 95th percentile frame from 28 to 14-21 ms.
Trade-off: the 3D car and the contact road are built 1 to 2 s after the intro even if the visitor never scrolls there. They draw nothing until they are on screen.
Revisit if: weak phones stutter on the cover. Then go back to building them near their section.

## D-012: Start lights as the loading screen
Date: 2026-12-15   Model: Claude Opus 5.5
Context: Aditya picked the "Lights out" idea for the loading screen, in place of the thin red progress line.
Options:   1) the WebGL version from the ideas page  2) the same lights in CSS
Chosen: 2
Why: the loading screen must appear before anything else has loaded, and CSS opacity keeps moving while the scripts start up.
The lights stay on until the page is ready, so they report progress and are not only a delay.
Trade-off: at least 2.5 s on the first visit in a tab, about the same as before. Later page loads in that tab skip it.
Revisit if: visitors find it slow. Shorten the 0.36 s between lights in style.css.

## D-013: The 3D car rebuilt, still in code
Date: 2026-12-15   Model: Claude Opus 5.5
Context: Aditya asked for a better-looking car. The old one had flat panels, a floating engine cover, and body skins that were inside out.
Options:   1) polish the old model  2) rebuild the shapes, paint and light in code  3) download a modelled car
Chosen: 2
Why: the faults were in the shapes, so polish would not hide them. Model files bring licences, team trademarks and megabytes, and rarely come split into our six parts.
The engine cover is now closed with a window in it, so the car looks whole and every component can still be seen.
Pieces that share a paint are joined into one to keep the richer car affordable.
Trade-off: about 15% slower: 89 fps against 105 for the old car on the laptop's integrated graphics (average of 8 and 4 loads, run in turns). car3d.js grew from 24 to 38 KB.
Revisit if: a licensed model with separate parts is available.

## D-014: Drop the effects that froze the scroll
Date: 2026-12-15   Model: Claude Opus 5.5
Context: the page paused for 0.1 to 0.45 s at the same places on every first visit (bugs/BUG-001.md).
Options:   1) draw every effect once behind the start lights  2) replace the costly effects with cheap ones that look the same
Chosen: 2 for the top bar and the flag; for the portrait's glow, will-change, which has it drawn during the start lights
Why: the browser skips what it cannot see, so drawing effects early behind the loader is not reliable. The replacements look nearly the same.
Trade-off: the top bar is solid, no longer slightly see-through; the waving cloth has no shadow, its message still has one.
Revisit if: a new effect brings a pause back.

## D-015: The flag in the top bar, its message by the car
Date: 2026-12-16   Model: Claude Haiku 5.5, then Claude Opus 5.5 (written after the change)
Context: Aditya wanted the waving flag out of the bottom right corner and in the top bar, without the waving. When it changes colour is still D-008.
Options:   1) a still flag  2) a lap counter  3) a sector bar  4) a flag button that opens a note  5) start lights  6) 1 and 2 together
Chosen: 6, as "LAP 2/5 · EXPERIENCE". The lap replaces the section number.
The message was first placed under the top bar. Aditya had it moved back to the bottom right corner, smaller.
Why: Aditya's choice from a mockup of all the ideas. The flag and the lap answer two questions at a glance: how am I driving, and how far along am I.
Trade-off: the flag and its message are now in two places. The top bar is hidden over the cover, so there only the message shows. Up to 900px wide the lap is hidden to save room.
Revisit if: readers do not connect the message with the flag.
