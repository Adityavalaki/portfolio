# FAILURE
| Dependency | Slow | Down | Wrong / empty | How we notice |
|---|---|---|---|---|
| tunnel.js | smoke appears late | plain ink cover | plain ink cover | tests/cover.check.cjs |
| three / hyperspeed.js | the road appears late | plain ink behind contact | same | by looking |
| helmet.webp / reveal.js | photo without the helmet until it loads | photo only, or the helmet fades on hover | same | tests/cover.check.cjs |
| car3d.js | flat drawing until it is ready | flat drawing, rows still readable | same | tests/cover.check.cjs |
| WebGL | lower frame rate; Pause button stops it | plain ink cover | n/a | only by looking: no client error reporting |
| Web3Forms | request aborted after 9 s | form shows the email address instead | same | no alerting: send a test message |
| Google Fonts | fallback font first | Arial-style fallback | n/a | by looking |

## Limits
- First limit we expect to hit: weak phone GPUs. Pixel ratio is capped at 1.5.
