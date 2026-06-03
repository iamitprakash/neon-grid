# 🌌 NEON GRID - Interactive Synthesizer & Audio Visualizer

An immersive, highly interactive electronic grid sequencer and audio visualizer with modern cyberpunk aesthetics, rich neon glowing visuals, and real-time audio synthesis.

![NEON GRID Playing Screen](media/preview.png)

## 🎹 Features

* **High-Precision Lookahead Sequencer:** Built on the Web Audio API using a drift-free lookahead scheduler clock (ideal for accurate tempo lock).
* **Melodic Scale Mapping:** Uses an 8-note **A Minor Pentatonic** scale mapping across the grid rows, ensuring every random or manual pattern sounds completely harmonious.
* **Digital FX Bus:** Includes custom-built feedback delay and a synthetic exponential stereo **Reverb Convolver** generated programmatically.
* **Synthesizer Voice:** Configurable waveforms (Sine, Triangle, Sawtooth, Square) with real-time ADSR envelope shaping and a lowpass biquad filter.
* **Dynamic Visualizer:** Real-time dual canvas visualizer displaying a neon bezier wave amplitude ribbon and particle explosions mapped to note trigger frequencies.
* **Smart Presets:** Pre-configured music sequences including *Cyber Synthwave*, *Chiptune Rush*, *Zen Ambient*, and *Neon Techno* that tweak synthesis settings dynamically.

---

## 🚀 Get Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed (recommended Node v18+).

### Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/iamitprakash/neon-grid.git
cd neon-grid
npm install
```

### Running Locally

To run the development server with Hot Module Replacement (HMR):

```bash
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/) in your browser.

### Building for Production

To create a optimized production bundle:

```bash
npm run build
```

---

## 📽️ Interactive Demo

![Interactive Demo](media/demo.webp)

---

## 🛠️ Tech Stack

* **Core Logic:** Vanilla ES Modules (JS)
* **Audio Processing:** Web Audio API (`AudioContext`, `ConvolverNode`, `DelayNode`, `AnalyserNode`)
* **Graphics:** HTML5 Canvas 2D
* **Styling:** Custom CSS (Glassmorphism, custom glowing sliders, Flexbox & Grid layouts)
* **Dev Server / Bundler:** Vite 5
