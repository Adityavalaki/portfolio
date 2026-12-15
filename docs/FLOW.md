# FLOW
## Cover load
1. `index.html` inline script: adds `.js`, and `.intro-seen` on repeat visits.
2. `script.js: finish()`: the intro ends once the page has loaded, or after 4 s at most, then calls `go()`.
3. `style.css: .js.go`: the entrance animations run.
4. `hyperspeed.js: start()`: builds the scene; `launch()` holds full boost for 0.9 s.
5. `hyperspeed.js: frame()`: draws each frame; stops when the cover is off screen or paused.

## Portrait
1. The plain photo shows first. `script.js` waits until both suit pictures have decoded, then adds `.is-suited`.
2. `style.css` runs `undress`, `dress`, `zip` and `helmet` once (2.2 s), then rests with the helmet on.
3. The pointer sets `--x`, `--y` and `--r`. Two opposite circular masks hide the suit and show the photo inside that circle.

## Circuit
1. `script.js: build()` draws the track from the section positions, and again whenever the page changes size.
2. On scroll, `goal()` finds the point on the track at 55% of the window height; `step()` eases the car to it, then stops.
