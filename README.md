# Game1 - Match-3 Speed Game

A fast match-3 game with powerups and digging mechanics, built with PlayCanvas, React, and Node.js, as a PWA targeting Google Play via Trusted Web Activity (TWA).

## Tech Stack

- **PlayCanvas**: 3D game engine for rendering
- **React**: UI framework
- **Node.js**: Backend (if needed for APIs)
- **PWA**: Progressive Web App with service worker
- **TWA**: Trusted Web Activity for Google Play deployment

## Setup

1. Install Node.js (version 18+ recommended)

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

## PWA Configuration

- Manifest: `public/manifest.webmanifest`
- Service Worker: `public/service-worker.js`
- Icons: Place PNG icons in `public/icons/` (192x192 and 512x512)

## TWA Setup

To package as TWA for Google Play:

1. Install Bubblewrap CLI:
   ```bash
   npm install -g @bubblewrap/cli
   ```

2. Initialize TWA:
   ```bash
   bubblewrap init --manifest https://your-domain.com/manifest.webmanifest
   ```

3. Build APK:
   ```bash
   bubblewrap build
   ```

Ensure the PWA is hosted on HTTPS and meets TWA requirements.

## Game Features

- Match-3 gameplay
- Powerups
- Digging mechanics (cascades)

## Development

- Use Vite for fast development
- ESLint for code quality
- Prettier for formatting

## Gem Generator

The `public/gemGenerator.js` script provides a PlayCanvas component for generating procedural gem meshes.

### Usage in PlayCanvas Editor

1. Add the script to your PlayCanvas project.
2. Attach the `gemGenerator` script to an entity.
3. Configure attributes:
   - Shape: diamond, hex, triangle, round
   - Size: gem size
   - Thickness: extrusion depth (0 for flat)
   - Color: RGB color
   - Metalness/Gloss: material properties

### Programmatic Usage

```javascript
// In a PlayCanvas script
const gemEntity = this.app.root.findByName('gemGeneratorEntity');
const gemGen = gemEntity.script.gemGenerator;

// Generate on the entity
gemGen.generateOnThisEntity();

// Or create a new gem entity
const newGem = gemGen.createGem({
  shape: 'diamond',
  size: 0.45,
  color: new pc.Color(0.2, 0.8, 1)
### Testing the Gem Generator

Open `public/gem-test.html` in a browser to see a sample gem rendered with PlayCanvas.