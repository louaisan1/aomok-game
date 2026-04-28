# VELOCITY - 3D Web Racing Game

A high-performance, cross-platform 3D racing game built for web browsers using **Babylon.js**, **TypeScript**, and **Vite**.

![Racing Game](https://img.shields.io/badge/Engine-Babylon.js-blue) ![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue) ![WebGL](https://img.shields.io/badge/Graphics-WebGL%202.0-green)

## Features

### Core Gameplay
- **3D Racing**: Full 3D race track with barriers, environment, and multiple laps
- **AI Opponents**: 5 AI-controlled competitors with path-following intelligence
- **Vehicle Physics**: Arcade-style physics with acceleration, braking, drifting, and collisions
- **Lap System**: 3-lap races with checkpoint validation and timing

### Cross-Platform Controls
- **PC**: Full keyboard support (WASD / Arrow Keys + Space for brake)
- **Mobile**: On-screen touch buttons with responsive sizing
- **Gyroscope**: Optional motion-sensor steering on supported mobile devices

### Visual Effects
- **Tire Smoke**: Particle effects when drifting
- **Sparks**: On barrier contact at high speed
- **Speed Lines**: Visual effect at very high speeds
- **Dynamic FOV**: Camera field-of-view changes with speed

### Performance Optimization
- **Adaptive Quality**: Automatic GPU tier detection (low/medium/high)
- **Hardware Scaling**: Dynamic resolution scaling for mobile
- **Fog Culling**: Distance-based fog reduces draw calls
- **Efficient Particles**: Lightweight particle systems optimized for mobile
- **Baked Lighting Style**: Hemispheric + directional lighting (no real-time shadows computation)

### Responsive UI
- **Loading Screen**: Animated loading bar with progress updates
- **Main Menu**: Full-screen menu with controls info
- **HUD**: Speed (KM/H), lap counter, race position, timer, drift/off-track indicators
- **Pause Menu**: Resume, restart, quit options
- **Results Screen**: Final standings with times

## Tech Stack

| Component | Technology |
|-----------|-----------|
| 3D Engine | Babylon.js 7.x (WebGL 2.0) |
| Language | TypeScript 5.x |
| Build Tool | Vite 6.x |
| Physics | Custom arcade physics |
| UI | HTML/CSS overlay (responsive) |

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd aomok-game

# Install dependencies
npm install

# Start development server
npm run dev
```

The game will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

Output will be in the `dist/` directory, ready for static hosting.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
src/
├── main.ts                 # Entry point
├── game/
│   ├── Game.ts             # Main game orchestrator
│   ├── Track.ts            # Procedural track generation
│   ├── Car.ts              # Vehicle model & physics
│   ├── AIDriver.ts         # AI opponent logic
│   ├── Controls.ts         # Input handling (keyboard + touch + gyro)
│   ├── Camera.ts           # Follow camera system
│   ├── Particles.ts        # VFX particle effects
│   └── HUD.ts              # Heads-up display
├── ui/
│   ├── Menu.ts             # Main menu
│   ├── PauseMenu.ts        # Pause overlay
│   └── Results.ts          # Race results screen
└── utils/
    ├── Constants.ts        # Game configuration values
    └── MobileDetect.ts     # Device detection utilities
```

## Configuration

All game parameters are centralized in `src/utils/Constants.ts`:

### Car Settings
```typescript
CAR.MAX_SPEED        // Maximum speed (default: 120)
CAR.ACCELERATION     // Acceleration rate (default: 45)
CAR.BRAKE_FORCE      // Braking power (default: 60)
CAR.TURN_SPEED       // Steering responsiveness (default: 2.8)
CAR.DRIFT_FACTOR     // Drift grip (default: 0.92, lower = more slide)
```

### Track Settings
```typescript
TRACK.WIDTH          // Track width (default: 18)
TRACK.TOTAL_LAPS     // Laps per race (default: 3)
TRACK.BARRIER_HEIGHT // Barrier wall height (default: 1.5)
```

### AI Settings
```typescript
AI.COUNT             // Number of AI opponents (default: 5)
AI.SPEED_VARIANCE    // Speed randomization (default: 0.15)
AI.LOOK_AHEAD        // Path waypoint look-ahead (default: 3)
```

### Camera Settings
```typescript
CAMERA.FOLLOW_DISTANCE  // Distance behind car (default: 12)
CAMERA.FOLLOW_HEIGHT    // Height above car (default: 5)
CAMERA.SMOOTHING        // Camera smoothing factor (default: 0.06)
```

## Hosting

### Static Hosting (Recommended)
Build the project and serve the `dist/` folder:

```bash
npm run build
# Upload dist/ to any static host (Netlify, Vercel, S3, GitHub Pages, etc.)
```

### Docker
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
```

## Browser Compatibility

| Browser | Status |
|---------|--------|
| Chrome 80+ | Fully supported |
| Firefox 80+ | Fully supported |
| Safari 15+ | Fully supported |
| Edge 80+ | Fully supported |
| Mobile Chrome | Fully supported |
| Mobile Safari | Fully supported |

## Controls Reference

### PC
| Key | Action |
|-----|--------|
| W / Arrow Up | Accelerate |
| S / Arrow Down | Brake / Reverse |
| A / Arrow Left | Steer Left |
| D / Arrow Right | Steer Right |
| Space | Handbrake |
| Escape | Pause |

### Mobile
- **Left/Right arrows**: Steer
- **Up arrow**: Accelerate
- **Down arrow**: Brake
- **Phone icon** (top-right): Toggle gyroscope steering

## License

ISC
