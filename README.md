# 80/20 Triathlon Training & Tracking

Phone-first training companion modeled on polarized 80/20 triathlon structure: about 80% of training time in Zones 1–2, 20% in Zones 3–5, a 3:1 build/recovery cadence, brick sessions, and a race-week taper.

## Features

- Sprint (12), Olympic (16), Half / 70.3 (18), and Full / Ironman (21) plans
- Level 0–3 volume with realistic weekly hour ranges
- Race-date calendar with Base, Build, Peak, and Taper weeks
- Same-week day swaps when life gets busy
- Structured swim, bike, run, brick, and rest workouts with zone bars
- Live 80/20 zone calculator for CSS, FTP, threshold pace, and LTHR
- One-tap completion plus duration, RPE, and notes
- Progress dashboard, `localStorage` persistence, and JSON export/import

## Run locally

```bash
npm install
npm run dev
```

The dev server and production build use the GitHub Pages base path `/8020-triathlon/`.

```bash
npm run build
```

## GitHub Pages

Pushes to `main` build and deploy through `.github/workflows/deploy.yml`. The published site is `https://hullander28.github.io/8020-triathlon/`. In the repository settings, set Pages source to GitHub Actions.

This app is an independent training tool inspired by public 80/20 Endurance intensity guidelines. It is not affiliated with 80/20 Endurance.
