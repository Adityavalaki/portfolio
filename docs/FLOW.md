# FLOW
## Cover load
1. `index.html` inline script: adds `.js`, and `.intro-seen` on repeat visits.
2. `style.css` lights the five columns. `script.js: finish()` runs when all are lit and the page has loaded, or after 4 s at most: a short random hold, lights out, then `go()`.
3. `style.css: .js.go`: the entrance animations run.
4. `tunnel.js: start()`: finds the portrait so the smoke can bend around it; `launch()` raises the wind for 0.9 s.
5. `tunnel.js: frame()`: draws each frame; stops when the cover is off screen or paused.
6. 1.2 s after the intro `car3d.js` builds the 3D car, and at 2.2 s `hyperspeed.js` builds the contact road. Both wait until they are on screen.

## Portrait
1. `driver.webp` is the base and `helmet.webp` lies on top, from the first paint.
2. `reveal.js: stroke()` follows the pointer. `simulate()` moves the ink 60 times a second; the second shader cuts the helmet wherever there is enough ink.
3. While that runs, `.is-open` hides the still helmet and shows the canvas. 2.3 s after the pointer leaves, the still picture returns.

## Circuit and flags
1. `script.js: build()` draws the track from the section positions, and again whenever the page changes size.
2. On scroll, `goal()` finds the point on the track at 55% of the window height; `step()` drives the car there at no more than its top speed.
3. `raceControl()` picks the flag: green while scrolling, VSC when stopped, blue when the car is over half a screen behind, chequered at the end.
4. `showFlag()` colours the flag in the top bar (`#runnerFlag`) and shows the message in the bottom right corner (`#runnerMsg`), which folds away after 4.5 s.
5. `update()` writes the lap and the section name in the top bar. Laps are counted from the sections with `data-n`, so a new section changes the total by itself.

## 3D car
1. `car3d.js: start()` builds the car while the visitor reads the cover. The engine cover is closed, with a window; it lifts when the power unit is called.
2. Pointing at a part, its numbered pin or its row sends a `part` event on `.tech`; `script.js` lights the row, `car3d.js` turns the car and plays the radio message.
3. The radio text is read from the rows in `index.html`, so it is written once.
