# Culfest 2026 · Find My Photos

Scan your face and get every Culfest photo you appear in.

- **Private:** face detection (InsightFace SCRFD) and matching (ArcFace) run in the student's
  browser. No face or selfie is ever uploaded.
- **Scales:** full-quality photos live on Google Drive. GitHub only holds small previews and the
  face list (about 85 MB for 4,000 photos). Tested with 4,000 photos and 10,000 faces.
- **Built with:** React + Vite, GSAP (ScrollTrigger, DrawSVG mandalas, marquee), and
  [React Bits](https://reactbits.dev) components (Aurora, SplitText, ShinyText, SpotlightCard,
  Magnet, AnimatedContent). Deploys to GitHub Pages through GitHub Actions.

👉 **Setup, adding photos, settings and troubleshooting: see [GUIDE.md](GUIDE.md).**

## Folder map

```
public/config.js        ← all settings (edit on GitHub, no rebuild knowledge needed)
public/indexer.html     ← committee tool: reads a day's Drive folder, finds faces, saves to this repo
public/photos/          ← saved by the indexer: index.json, faces.bin, packs/*.zip (previews, unpacked at build)
public/models/          ← face models (also served from jsDelivr)
public/face-engine.js   ← face detection and fingerprints (shared by the site and the indexer)
apps-script/            ← Google Apps Script: portal settings, Drive folder list, full-quality downloadssrc/                    ← the React website
.github/workflows/      ← builds and publishes the site on every push
```

## Develop

```
npm install
npm run dev
```
