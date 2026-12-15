# TESTING
| Command | Pass looks like |
|---|---|
| `python -m http.server 8123 --bind 127.0.0.1` (leave running) | serves the site |
| `NODE_PATH="$(npm root -g)/@playwright/cli/node_modules" node tests/cover.check.cjs` (Git Bash, needs Chrome) | `cover ok` |

## Manual user path (one, end to end)
1. Open the site in a new tab: the intro plays, the name sweeps in, the road launches.
2. Hold the mouse on the cover: the road speeds up. Press Pause motion: it freezes.
3. Scroll to the end: numbers count up, the car draws itself, the header label rolls.
4. Hover the portrait: the real photo shows in a circle. Scroll: the car follows the track.
5. Send a message with the contact form and check the inbox.
