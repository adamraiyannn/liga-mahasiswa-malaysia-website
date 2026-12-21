# Sejarah Liga concepts

Local design experiments only, deliberately excluded from production Vite entries.
No existing pages, navigation, routes, services or deployment configuration changed.

Run `npm run dev -- --port 4195 --strictPort`, then open:

- http://localhost:4195/concepts/sejarah/?konsep=1 : Kronologi, dated timeline.
- http://localhost:4195/concepts/sejarah/?konsep=2 : Bab Gerakan, chapter index and immersive opening.
- http://localhost:4195/concepts/sejarah/?konsep=3 : Arkib Editorial, varied magazine compositions.

All seven supplied Malay passages are retained. New introductory display copy is
concept copy, not an additional historical claim. English translation is not
included in these concepts. Theme controls are isolated from production preferences.
Existing optimized public-safe photographs are illustrative; event/date assignments
need confirmation before integration. Photos never repeat within a concept.
Only the second concept uses a section-background photo; it retains the shared
0.075 opacity and transparent top/bottom mask. Other photos are foreground figures.

Uses existing America, Exposure and Gotham fonts, monochrome theme tokens and
shared controls. Small screens use single-column reading layouts. Reduced motion
disables smooth scrolling and the restrained title entrance.

Verify:

```powershell
tsc --ignoreConfig --noEmit --resolveJsonModule --esModuleInterop --moduleResolution bundler --module esnext --target es2022 concepts/sejarah/sejarah.ts
node --check concepts/sejarah/verify.mjs
node concepts/sejarah/verify.mjs
```

The verification script uses locally installed Microsoft Edge via playwright-core.
It writes desktop, mobile and light/dark screenshots to `previews/`.
