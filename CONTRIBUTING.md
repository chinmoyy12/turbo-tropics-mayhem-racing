# Contributing to Turbo Tropics: Mayhem Racing

Thanks for checking out **Turbo Tropics: Mayhem Racing**! Contributions for new tracks, vehicle classes, audio layers, gameplay refinements, and QA tests are welcome.

## Development Workflow

1. Fork the repository and create a topic branch:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the local development server:
   ```bash
   npm run dev
   ```
4. Verify TypeScript types, unit tests, and the production build before opening a pull request:
   ```bash
   npx tsc -b && npm test && npm run build
   ```
5. Optionally run Playwright E2E checks:
   ```bash
   npx playwright install chromium
   npm run test:e2e
   ```

## Guidelines

- Keep the 60 FPS simulation loop decoupled from React UI state (use throttled HUD snapshots).
- Maintain zero external asset dependencies where procedural CanvasTextures or Web Audio DSP can run offline.
- Ensure all new features remain responsive across desktop (`1280x720+`) and mobile (`390x844`) viewports.
