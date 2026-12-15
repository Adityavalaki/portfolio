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
