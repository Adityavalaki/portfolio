# ROLLBACK
Last known good commit: 7fdd791 (before the flag moved to the top bar); 6aee716 (before the scrolling fix); 7179afe (before the rebuilt 3D car); 3bbb74d (before the start lights); ba6eab8 (before the wind tunnel and the smoother car); 2a6951e (before the new portrait, flags and 3D car); 1530f69 (before the suit and circuit); 746c7a1 (before the Hyperspeed cover)

## Undoing a change
- Code: `git revert <sha>` of the cover commit.
- Data changes: none.
- Switch the smoke off only: remove the tunnel.js script tag in index.html. The cover stays ink. The same works for hyperspeed.js and the contact road.
- Re-check afterwards: tests/cover.check.cjs (its smoke checks will fail with the smoke off).
