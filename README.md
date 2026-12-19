# 🌴 TURBO TROPICS: MAYHEM RACING

<div align="center">

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.174-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000000)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Web Audio](https://img.shields.io/badge/Web_Audio-Procedural_DSP-FF5E1A?style=for-the-badge)
![License: MIT](https://img.shields.io/badge/License-MIT-FACC15?style=for-the-badge)

**A zero-dependency-asset, 60 FPS 3D WebGL arcade kart & off-road racing game built with Three.js, React 19, TypeScript, GPU-pooled particles, and a 12-mood procedural Web Audio adaptive soundtrack.**

<br />

[![Download Playable Game ZIP](https://img.shields.io/badge/⬇_Download_Playable_Game_(v1.0.0_ZIP)-FF5E1A?style=for-the-badge)](https://github.com/chinmoyy12/turbo-tropics-mayhem-racing/releases/latest/download/turbo-tropics-mayhem-racing-v1.0.0-playable.zip)
[![View Releases](https://img.shields.io/badge/GitHub_Releases-v1.0.0-22D3EE?style=for-the-badge&logo=github)](https://github.com/chinmoyy12/turbo-tropics-mayhem-racing/releases/latest)
[![Download Source ZIP](https://img.shields.io/badge/Source_Code_ZIP-main-0F172A?style=for-the-badge&logo=github)](https://github.com/chinmoyy12/turbo-tropics-mayhem-racing/archive/refs/heads/main.zip)

</div>

---

## Download & Play (1-Click Portable Edition)

Want to play right away without installing dependencies or running a build?

1. **[Download the Playable ZIP (`turbo-tropics-mayhem-racing-v1.0.0-playable.zip`)](https://github.com/chinmoyy12/turbo-tropics-mayhem-racing/releases/latest/download/turbo-tropics-mayhem-racing-v1.0.0-playable.zip)** from the [Latest Release](https://github.com/chinmoyy12/turbo-tropics-mayhem-racing/releases/latest).
2. Extract the ZIP folder anywhere on your computer (requires [Node.js](https://nodejs.org/) v18+).
3. Launch with one click:
   - **Windows:** Double-click `PLAY_WINDOWS.bat`
   - **macOS / Linux:** Run `chmod +x play.sh && ./play.sh`
4. Your browser automatically opens at **`http://127.0.0.1:4188/`** — hit the track!

---

## Visual Showcase

| Cinematic Startup | 3D Cove Main Menu |
| :---: | :---: |
| ![Startup Screen](docs/screenshots/startup-intro.png) | ![Main Menu 3D Showroom](docs/screenshots/main-menu.png) |

| Island Customs Garage | 6-Biome Track Select |
| :---: | :---: |
| ![Garage & Upgrades](docs/screenshots/garage.png) | ![Track Select](docs/screenshots/track-select.png) |

| Live Racing (Drift + Nitro) | 3D Victory Podium |
| :---: | :---: |
| ![Active Race](docs/screenshots/active-race.png) | ![3D Podium](docs/screenshots/podium-3d.png) |

---

## Key Features

### 1. 4-Stage Cinematic Startup & Live 3D Showroom
- **Stage 1 — Atmospheric Presentation:** Twilight tropical backdrop, moving clouds, swaying palm silhouettes, floating golden particles, and custom 3D-depth **TURBO TROPICS** typography.
- **Stage 2 — Logo Reveal:** Animated speeding racer silhouette streak, synthesized engine rev & audio logo sting, **Skip Intro** control, and shorter repeat-launch cadence persisted via `localStorage`.
- **Stage 3 — Staged Loading Screen:** Non-blocking, real multi-stage procedural PBR texture generation progress with rotating gameplay tips.
- **Stage 4 — Live 3D Turntable Menu:** Interactive drag-orbit camera, wheel spin, suspension idle breathing, engine idle hum, and **Rev** burst reaction.

### 2. 6 Distinct Biome Circuits
| Circuit | Biome | Highlights |
| :--- | :--- | :--- |
| **Coral Coast** | Tropical | Sandy beaches, turquoise lagoon, waterfall, moving crabs, jump ramps |
| **Emerald Canopy** | Jungle | Mist-shrouded timber & canopy bends, mud zones, fireflies |
| **Magma Caldera** | Volcano | Lava rivers, rising ash/embers, high-elevation basalt jumps |
| **Frost Peak** | Snow | Alpine pines, slippery glacier ice zones, snow flurries |
| **Sunstone Ruins** | Ruins | Sandstone colonnades, floating golden relics, desert dust sweeps |
| **Neon Horizon** | Futuristic | Cyber-grid skyway, rain streaks, patrol drones, chained boost lanes |

Choose **1 Lap (Sprint)**, **3 Laps (Standard)**, or **5 Laps (Endurance)** alongside **Rookie**, **Pro**, or **Mayhem** AI difficulty.

### 3. Vehicles, Articulated Drivers & Arcade Physics
- **4 Distinct Vehicle Classes:**
  - **Tropic Runner** — Agile Dune Buggy (tubular roll-cage & crisp drift turn-in)
  - **Kona Crusher** — Heavy Monster Kart (high off-road momentum & rugged durability)
  - **Riptide GT** — Aero Drift Coupe (rapid 3-tier drift spark charge)
  - **Volt Apex** — Hyper Plasma Racer (top-end velocity & high-efficiency nitro core)
- **4 Animated Drivers with Special Abilities (`Q`):**
  - **Kai "Wave" Nalani** (*Turbo Wave* surge)
  - **Mira Solis** (*Canopy Aegis* shield + speed burst)
  - **Brutus Kael** (*Magma Shockwave* area blast)
  - **Nova-7** (*Overdrive Surge* nitro refill + magnet boost)
- **Physics & Combat:**
  - `CatmullRomCurve3` closed spline tracks with 4-sector sequential anti-cheat lap & checkpoint validation.
  - 3-tier **Drift Charge** (Cyan → Orange → Purple mini-turbo + nitro refill), **Turbo Start** countdown launch window, 6 **Power-Ups** (*Rocket Coconut*, *Tiki Shield*, *Storm Bolt*, *Glacier Burst*, *Seismic Pulse*, *Gold Magnet*), ramps, boost pads, and smooth barrier slide collisions.

### 4. Procedural Web Audio Adaptive Music & SFX
- **12 Original Procedural Musical Loops:** Unique themes for Startup, Main Menu, Garage, Track Select, all 6 Race Biomes, Victory, and Defeat.
- **Adaptive Mixing:** Music layers dynamically respond to vehicle speed, Nitro activation, and Final Lap intensity, with smooth low-pass ducking when paused.
- **4 Per-Vehicle Engine Voices:** Distinct synthesized RPM/gear audio profiles (`buggy`, `monster`, `drift`, `hyper`) plus full SFX and a persisted **6-channel audio mixer** (`Master`, `Music`, `Engine`, `SFX`, `Ambient`, `UI`) + Mute toggle.

### 5. GPU-Pooled VFX, Camera Director & Progression
- Pre-allocated `InstancedMesh` particle pool (`900` particles + `240` skid decals) with **Low / Medium / High** FX quality presets, **Reduced Motion**, and **Camera Shake** settings.
- Smoothly damped **Camera Director** supporting Showcase, Garage, Race Intro sweep, Countdown grid, Chase / Far / Hood racing views (`C`), slow-motion finish, and 3D Podium fireworks.
- Persistent `localStorage` career profile: Coins, Rank XP & Levels, Engine/Drift/Nitro/Armor upgrades (Lv 0–5), track records, Achievements, and downloadable **PNG Shareable Result Cards**.

---

## Controls

| Action | Desktop Keyboard | Mobile / Touch |
| :--- | :--- | :--- |
| **Accelerate / Brake / Reverse** | `W` / `S` or `↑` / `↓` | `GAS` / `BRAKE` pads |
| **Steer** | `A` / `D` or `←` / `→` | `◀` / `▶` pads |
| **Drift (Hold & Release)** | `Space` or `Shift` | `DRIFT` button |
| **Nitro Boost** | `N` or `X` | `NITRO` button |
| **Fire Power-Up** | `F` or `Enter` | `ITEM` button |
| **Driver Special** | `Q` | `SPECIAL` button |
| **Cycle Camera View** | `C` | Top HUD Camera icon |
| **Reset to Track** | `R` | — |
| **Pause / Resume** | `Esc` or `P` | Top HUD Pause icon |

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/chinmoyy12/turbo-tropics-mayhem-racing.git
cd turbo-tropics-mayhem-racing

# 2. Install dependencies
npm install

# 3. Start the local development server (http://127.0.0.1:5188/)
npm run dev

# 4. Run TypeScript check, unit tests & production build
npx tsc -b
npm test
npm run build

# 5. Run Playwright E2E browser tests
npx playwright install chromium
npm run test:e2e
```

---

## Architecture Overview

```text
src/
  data/           # Typed definitions for 6 tracks, 4 vehicles, 4 drivers, power-ups & achievements
  engine/
    audio.ts          # 12-mood Web Audio sequencer, 4 RPM engine synths, 6-channel mixer & SFX
    cameraDirector.ts # Eased showcase, intro, chase/far/hood, finish slow-mo & podium cameras
    GameEngine.ts     # Three.js renderer, scene stages, fixed-step loop, input & HUD telemetry
    particleSystem.ts # Pre-allocated InstancedMesh pool (sparks, flames, weather, confetti)
    physics.ts        # Spline queries, drift/nitro physics, 4-sector lap anti-cheat, AI racers
    shareCard.ts      # Offscreen Canvas PNG race summary card generator
    storage.ts        # Persistent localStorage career, records, upgrades & settings manager
    textures.ts       # Staged procedural CanvasTexture PBR material generator
    trackBuilder.ts   # Procedural 3D track ribbons, curbs, ramps, gantry arches & animated biomes
    vehicleBuilder.ts # Articulated 3D chassis, suspension, spinning wheels & animated drivers
  components/     # Decoupled React 19 + Tailwind CSS v4 HUD, menus, garage, settings & podium UI
tests/
  physics.test.ts     # Deterministic Node unit tests for splines, physics, checkpoints & upgrades
  e2e/game.spec.ts    # Automated Playwright desktop & mobile E2E suite
```

---

## License

Released under the [MIT License](LICENSE).
