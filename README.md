# Liga Mahasiswa Malaysia

## Run

```sh
npm install
npm run dev
```

```sh
npm run build
npm run preview
```

The intro plays on page load. Click the SiriusXM logo or **Replay intro** to replay it. A keyboard-focusable **Skip intro** button is available during playback. System reduced-motion preferences show the final composition directly.

## Implementation

- `src/main.ts`: the four-font sequence, original 110ms cuts, easing, stagger, reveal, and dialog interactions.
- `src/style.css`: responsive layout and locally served typefaces.
- `public/fonts/`: the original site's GT America, Trim Poster, Playground, Gooper, and Exposure webfonts.
- `public/logo.svg`: the original site's SiriusXM Media logo.

Reference: https://culturetrends.siriusxmmedia.com/ . Font and logo assets were retrieved from the reference site's public resources. Their ownership remains with their respective owners.

The recording begins on an already-loaded screen, then reloads. This implementation starts with the actual intro rather than reproducing the screen-recording's reload delay. The cookie consent popup is replaced by a privacy-information button; no tracking services are loaded. The entry button opens an introduction dialog with a link to the original full experience.
