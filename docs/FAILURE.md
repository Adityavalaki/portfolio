# FAILURE
| Dependency | Slow | Down | Wrong / empty | How we notice |
|---|---|---|---|---|
| three / hyperspeed.js | intro waits up to 4 s, then the page opens and the road appears late | plain ink cover | plain ink cover | tests/cover.check.cjs |
| suit.webp / race.webp | plain photo until both are ready | plain photo, no lens | plain photo | by looking |
| WebGL | lower frame rate; Pause button stops it | plain ink cover | n/a | only by looking: no client error reporting |
| Web3Forms | request aborted after 9 s | form shows the email address instead | same | no alerting: send a test message |
| Google Fonts | fallback font first | Arial-style fallback | n/a | by looking |

## Limits
- First limit we expect to hit: weak phone GPUs. Pixel ratio is capped at 1.5.
