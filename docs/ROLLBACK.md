# ROLLBACK
Last known good commit: 2a6951e (before the new portrait, flags and 3D car); 1530f69 (before the suit and circuit); 746c7a1 (before the Hyperspeed cover)

## Undoing a change
- Code: `git revert <sha>` of the cover commit.
- Data changes: none.
- Switch the road off only: remove the hyperspeed.js script tag and the two modulepreload links in index.html. The cover stays ink.
- Re-check afterwards: tests/cover.check.cjs (its road checks will fail with the road off).
