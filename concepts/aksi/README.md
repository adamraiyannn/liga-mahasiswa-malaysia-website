# Aksi spacing checkpoints

- `space-before/`: exact CSS and TypeScript before the negative-space trial.
- `space-after/`: exact CSS and TypeScript after the trial; currently active.

Trial changes only `src/aksi.css`: heading gap 64 → 40px on desktop,
48 → 32px on mobile; vertically centre each activity within the shared
height stage so short descriptions balance against both arrows.

Preserved: full-screen section, all copy, shuffled order, 26px triangle
icons, swipe/drag, transitions, changing backgrounds and two-edge fades.

To revert this trial, restore only `space-before/aksi.css` to
`src/aksi.css`. TypeScript is included for reference, but is identical
between these checkpoints. Do not overwrite future unrelated work.
