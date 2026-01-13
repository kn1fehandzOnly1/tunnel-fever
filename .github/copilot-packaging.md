PWA + Google Play packaging (guide)

This document describes concrete steps to deliver the project as a Web PWA and as an Android app via Trusted Web Activity (TWA).

Targets
- Web: Progressive Web App (installable, offline-capable)
- Android: Trusted Web Activity (TWA) wrapping the PWA for Play Store distribution

Web PWA checklist
1. `public/manifest.webmanifest` — include `name`, `short_name`, `start_url`, `display: standalone`, theme/background colors, and icons at multiple sizes (192, 512).
2. `public/service-worker.js` — register a service worker at runtime (e.g., in `src/main.tsx` or `index.tsx`) and implement a cache strategy (precaching app shell + network-first for API requests).
3. HTTPS: serve the production site over HTTPS (required for service worker + installability).
4. Icons: provide PNG icons for Android packaging (192x192 and 512x512) in `public/icons/`.
5. Meta tags: add Apple Touch icons and manifest link in `index.html`.

Bubblewrap (preferred) — produce a TWA Android project
Prereqs: Java JDK, Android SDK, Node.js, npm

PowerShell commands (examples)
```powershell
# install bubblewrap
npm install -g @bubblewrap/cli

# initialize TWA (interactive). Use your deployed site URL for the manifest.
bubblewrap init --manifest=https://your-deployed-site/manifest.webmanifest

# build the Android project
bubblewrap build

# open in Android Studio to set signing and adjust targetSdkVersion
```

Notes
- App Links / Digital Asset Links: Bubblewrap can help generate and test the assetlinks.json. Host it at `https://<your-domain>/.well-known/assetlinks.json`.
- Signing: produce a signed AAB for Play Store upload via Android Studio or Gradle commands.
- Play policies: ensure privacy disclosures, ad/payment flows, and permissions are compliant.

Alternatives
- PWABuilder: web-based generator that creates TWA or wrappers. Useful if you don't want to install Android tooling locally.
- Capacitor: if you prefer native plugins or more complex native integration (in-app purchases, native ads), consider Capacitor or React Native.

Automation & CI
- You can automate Bubblewrap in CI if the CI runner has Android SDK and keystore available. Typical CI steps:
  1) Build production static site (`npm run build`).
  2) Deploy to a staging URL or upload static assets to artifact storage.
  3) Run `bubblewrap init --manifest=...` and `bubblewrap build`.
  4) Use Gradle to assemble and sign the AAB.

If you want, I can:
- Wire the PWA manifest/service-worker into a Vite build and add the necessary npm scripts.
- Scaffold a minimal Vite + React + TypeScript project with build/test/format scripts.
- Produce a Bubblewrap checklist and template commands tailored to your domain and signing setup.
