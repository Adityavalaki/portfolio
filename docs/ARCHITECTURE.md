# ARCHITECTURE
Static site, no build step.

## Modules and what each owns
- `index.html`: all content. Complete without JavaScript.
- `style.css`: look, entrance animations, fallbacks for print and reduced motion.
- `script.js`: intro, running header, contents overlay, reveals, count-ups, the circuit and its flags, contact form.
- `reveal.js`: the liquid stroke that opens the helmet. Decoration only.
- `car3d.js`: the 3D car and the team radio in the technical spec. Without WebGL the flat drawing stays.
- `tunnel.js`: the wind tunnel behind the cover and its pause button. Plain WebGL, no library. Decoration only.
- `hyperspeed.js`: the WebGL road behind every `[data-road]` section (contact) and its pause button. Decoration only.

## Data flow
```
intro ends -> script.js go() -> html.go class -> CSS plays the cover entrance
                             -> "go" event    -> tunnel.js raises the wind; car3d.js and hyperspeed.js build their scenes
scroll speed / held pointer / launch -> one wind (cover) or boost (contact) value
contact form -> script.js validation -> api.web3forms.com -> Aditya's inbox
```

## Trust boundaries (where outside input enters)
- The contact form is the only user input.
