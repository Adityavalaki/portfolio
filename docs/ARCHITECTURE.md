# ARCHITECTURE
Static site, no build step.

## Modules and what each owns
- `index.html`: all content. Complete without JavaScript.
- `style.css`: look, entrance animations, fallbacks for print and reduced motion.
- `script.js`: intro, running header, contents overlay, reveals, count-ups, the circuit and its flags, contact form.
- `reveal.js`: the liquid stroke that opens the helmet. Decoration only.
- `car3d.js`: the 3D car and the team radio in the technical spec. Without WebGL the flat drawing stays.
- `hyperspeed.js`: the WebGL road behind every `[data-road]` section (cover, contact) and its pause button. Decoration only.

## Data flow
```
intro ends -> script.js go() -> html.go class -> CSS plays the cover entrance
                             -> "go" event    -> hyperspeed.js launches the road
scroll speed / held pointer / launch -> one boost value -> speed, trail length, field of view
contact form -> script.js validation -> api.web3forms.com -> Aditya's inbox
```

## Trust boundaries (where outside input enters)
- The contact form is the only user input.
