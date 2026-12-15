# FLOW
## Cover load
1. `index.html` inline script: adds `.js`, and `.intro-seen` on repeat visits.
2. `script.js: finish()`: the intro ends once the page has loaded, or after 4 s at most, then calls `go()`.
3. `style.css: .js.go`: the entrance animations run.
4. `hyperspeed.js: start()`: builds the scene; `launch()` holds full boost for 0.9 s.
5. `hyperspeed.js: frame()`: draws each frame; stops when the cover is off screen or paused.
