# AlphaPulse - Mag7, Semis & Smart Money Flow Tracker

Static React + Vite + Tailwind CSS + PWA web application ready for automated publishing via GitHub Pages.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run lint
npm run build
```

## Direct GitHub Sync & Pages Deployment

This project is pre-configured with `.github/workflows/deploy.yml` to automatically typecheck, build, and publish to GitHub Pages on pushes to `main` or `master` (or manually via **Actions**).

1. In Google AI Studio, open **Settings (⚙️) → GitHub** and connect your GitHub account to link or create a repository (choose **Force push** on initial sync if connecting to an existing starter repo).
2. On GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. For any future updates in AI Studio, push directly from **⚙️ → GitHub**—no manual zip downloads or uploads needed.
