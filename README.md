# Mikhail Ezhov portfolio

A buildless static site. Open a local server from the repository root:

```sh
python3 -m http.server 8080
```

## Checks

```sh
python3 tests/check_portfolio.py
node --check js/main.js
node --check js/projects.js
git diff --check
```

Before publishing, visually check Index, Work and About at desktop and mobile widths. Open a video and an image project; check Previous/Next, Escape, repeated opening and browser Back/Forward. Check per-preview play/pause controls and the reduced-motion preference. No account or external scripts are required.

## Content and media

- `index.html` contains the complete static gallery, biography and no-JavaScript fallback.
- `js/projects.js` contains viewer metadata. Keep project IDs/order in sync with the HTML gallery.
- `js/main.js` provides navigation, the native dialog viewer and visibility-aware motion.
- `img/previews/` contains silent, small 8-second clips for the gallery. Full original videos remain in `img/` and play only when requested in the viewer.
- Existing contact and project destinations are preserved. Truncated original copy was shortened to its known portion rather than reconstructed.

Vercel deploys the repository. Publish only authorized, tested changes and verify the new Vercel check and the production domain.
