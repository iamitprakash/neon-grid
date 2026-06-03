import './style.css';
import { audio } from './audio.js';
import { visuals } from './visuals.js';

// --- CONFIG & PRESETS ---
const PRESETS = {
  empty: {
    bpm: 120,
    waveform: 'sine',
    attack: 0.05,
    decay: 0.15,
    sustain: 0.40,
    release: 0.25,
    cutoff: 2000,
    Q: 1.0,
    delayTime: 0.3,
    delayFeedback: 0.30,
    reverbMix: 0.20,
    notes: []
  },
  cyberpunk: {
    bpm: 125,
    waveform: 'sawtooth',
    attack: 0.02,
    decay: 0.2,
    sustain: 0.3,
    release: 0.3,
    cutoff: 1800,
    Q: 2.0,
    delayTime: 0.35,
    delayFeedback: 0.40,
    reverbMix: 0.25,
    notes: [
      [7, 0], [7, 2], [7, 4], [7, 6], [7, 8], [7, 10], [7, 12], [7, 14], // Bassline A3
      [5, 2], [5, 6], [5, 10], [5, 14], // Counter bass D4
      [3, 4], [3, 12], // Melody G4
      [1, 0], [1, 8], [2, 10], [0, 12] // Accents C5, A4, D5
    ]
  },
  chiptune: {
    bpm: 140,
    waveform: 'square',
    attack: 0.01,
    decay: 0.08,
    sustain: 0.1,
    release: 0.1,
    cutoff: 4000,
    Q: 1.0,
    delayTime: 0.22,
    delayFeedback: 0.25,
    reverbMix: 0.05,
    notes: [
      [7, 0], [6, 1], [5, 2], [4, 3], [3, 4], [2, 5], [1, 6], [0, 7],
      [7, 8], [6, 9], [5, 10], [4, 11], [3, 12], [2, 13], [1, 14], [0, 15]
    ]
  },
  ambient: {
    bpm: 80,
    waveform: 'triangle',
    attack: 0.25,
    decay: 0.4,
    sustain: 0.6,
    release: 1.2,
    cutoff: 750,
    Q: 0.5,
    delayTime: 0.6,
    delayFeedback: 0.55,
    reverbMix: 0.65,
    notes: [
      [7, 0], [5, 0], [4, 0], [2, 0], // Long chord 1
      [6, 8], [4, 8], [3, 8], [1, 8], // Long chord 2
      [0, 4], [2, 12] // Light sparse accents
    ]
  },
  techno: {
    bpm: 130,
    waveform: 'square',
    attack: 0.01,
    decay: 0.1,
    sustain: 0.2,
    release: 0.15,
    cutoff: 1200,
    Q: 6.0, // High resonance filter sweep
    delayTime: 0.3,
    delayFeedback: 0.45,
    reverbMix: 0.15,
    notes: [
      [7, 0], [7, 4], [7, 8], [7, 12], // Heavy kick pulse row
      [6, 2], [6, 6], [6, 10], [6, 14],
      [4, 0], [4, 2], [4, 4], [4, 6], [4, 8], [4, 10], [4, 12], [4, 14],
      [2, 3], [2, 7], [2, 11], [2, 15],
      [1, 1], [0, 5], [1, 9], [0, 13]
    ]
  }
};

// --- DOM ELEMENTS ---
const gridEl = document.getElementById('grid-sequencer');
const btnPlay = document.getElementById('btn-play');
const btnClear = document.getElementById('btn-clear');
const btnRandom = document.getElementById('btn-random');
const selectPreset = document.getElementById('select-preset');

const inputBpm = document.getElementById('input-bpm');
const valBpm = document.getElementById('val-bpm');

const waveBtns = document.querySelectorAll('.wave-btn');

const inputAttack = document.getElementById('input-attack');
const valAttack = document.getElementById('val-attack');
const inputDecay = document.getElementById('input-decay');
const valDecay = document.getElementById('val-decay');
const inputSustain = document.getElementById('input-sustain');
const valSustain = document.getElementById('val-sustain');
const inputRelease = document.getElementById('input-release');
const valRelease = document.getElementById('val-release');

const inputCutoff = document.getElementById('input-cutoff');
const valCutoff = document.getElementById('val-cutoff');
const inputQ = document.getElementById('input-q');
const valQ = document.getElementById('val-q');

const inputDelayTime = document.getElementById('input-delay-time');
const valDelayTime = document.getElementById('val-delay-time');
const inputDelayFeedback = document.getElementById('input-delay-feedback');
const valDelayFeedback = document.getElementById('val-delay-feedback');
const inputReverbMix = document.getElementById('input-reverb-mix');
const valReverbMix = document.getElementById('val-reverb-mix');

const inputVolume = document.getElementById('input-volume');
const valVolume = document.getElementById('val-volume');
const canvas = document.getElementById('visualizer-canvas');

// Playhead element creation
const playheadBar = document.createElement('div');
playheadBar.className = 'playhead-bar';
gridEl.appendChild(playheadBar);

// --- APP INITIALIZATION ---
function initApp() {
  buildGridUI();
  loadPreset('cyberpunk'); // Default startup preset
  
  // Bind GUI Controls
  bindEvents();
}

// Dynamically generate the 16x8 sequencer grid
function buildGridUI() {
  gridEl.querySelectorAll('.grid-cell').forEach(cell => cell.remove());
  
  // 8 rows (y) x 16 columns (x)
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 16; c++) {
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.dataset.row = r;
      cell.dataset.step = c;
      cell.dataset.noteIndex = r;
      
      // Toggle cell state on click
      cell.addEventListener('mousedown', (e) => {
        // Initialise audio on first click (browser security)
        audio.init();
        
        const active = cell.classList.toggle('active');
        audio.grid[r][c] = active ? 1 : 0;
        
        // Trigger a preview of the note when clicked
        if (active) {
          audio.triggerSynthVoice(audio.frequencies[r], audio.ctx.currentTime, r);
          visuals.triggerPulse(r);
        }
      });
      
      gridEl.appendChild(cell);
    }
  }
}

// Synchronise the grid UI with the audio engine's grid state
function syncGridUI() {
  const cells = gridEl.querySelectorAll('.grid-cell');
  cells.forEach(cell => {
    const r = parseInt(cell.dataset.row);
    const c = parseInt(cell.dataset.step);
    if (audio.grid[r][c] === 1) {
      cell.classList.add('active');
    } else {
      cell.classList.remove('active');
    }
  });
}

// Load sequencer presets & update all control positions/values
function loadPreset(presetName) {
  const preset = PRESETS[presetName];
  if (!preset) return;

  // 1. Update values in Audio Engine
  audio.clear();
  preset.notes.forEach(([r, c]) => {
    audio.grid[r][c] = 1;
  });
  
  // Update state values
  Object.keys(preset).forEach(key => {
    if (key !== 'notes') {
      audio.updateSetting(key, preset[key]);
    }
  });

  // 2. Sync UI sliders and labels
  syncGridUI();

  // Waveform
  waveBtns.forEach(btn => {
    if (btn.dataset.wave === preset.waveform) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Tempo
  inputBpm.value = preset.bpm;
  valBpm.textContent = preset.bpm;

  // ADSR
  inputAttack.value = preset.attack;
  valAttack.textContent = preset.attack.toFixed(2) + 's';
  inputDecay.value = preset.decay;
  valDecay.textContent = preset.decay.toFixed(2) + 's';
  inputSustain.value = preset.sustain;
  valSustain.textContent = preset.sustain.toFixed(2);
  inputRelease.value = preset.release;
  valRelease.textContent = preset.release.toFixed(2) + 's';

  // Filter
  inputCutoff.value = preset.cutoff;
  valCutoff.textContent = preset.cutoff + 'Hz';
  inputQ.value = preset.Q;
  valQ.textContent = preset.Q.toFixed(1);

  // FX Bus
  inputDelayTime.value = preset.delayTime;
  valDelayTime.textContent = preset.delayTime.toFixed(1) + 's';
  inputDelayFeedback.value = Math.round(preset.delayFeedback * 100);
  valDelayFeedback.textContent = Math.round(preset.delayFeedback * 100) + '%';
  inputReverbMix.value = Math.round(preset.reverbMix * 100);
  valReverbMix.textContent = Math.round(preset.reverbMix * 100) + '%';
}

// Bind event listeners to UI components
function bindEvents() {
  // Playback toggling
  btnPlay.addEventListener('click', () => {
    const isPlaying = audio.toggle();
    
    // Start Visualizer canvas if first time play
    if (isPlaying) {
      btnPlay.classList.add('playing');
      btnPlay.innerHTML = '<span class="btn-icon">■</span> PAUSE';
      
      // Initialize visualizer rendering if not already running
      if (!visuals.canvas) {
        visuals.init(canvas, audio.analyser);
      }
      playheadBar.style.opacity = '1';
    } else {
      btnPlay.classList.remove('playing');
      btnPlay.innerHTML = '<span class="btn-icon">▶</span> PLAY';
      playheadBar.style.opacity = '0';
      
      // Clear outstanding step pulse indicators
      gridEl.querySelectorAll('.grid-cell').forEach(c => c.classList.remove('playing-step'));
    }
  });

  // Clear Board
  btnClear.addEventListener('click', () => {
    audio.clear();
    syncGridUI();
  });

  // Randomise pattern
  btnRandom.addEventListener('click', () => {
    audio.randomize();
    syncGridUI();
  });

  // Preset loading selector
  selectPreset.addEventListener('change', (e) => {
    loadPreset(e.target.value);
  });

  // Tempo Slider
  inputBpm.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    valBpm.textContent = val;
    audio.updateSetting('bpm', val);
  });

  // Waveform Button Group
  waveBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      waveBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      audio.updateSetting('waveform', btn.dataset.wave);
    });
  });

  // Envelope Controls
  inputAttack.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valAttack.textContent = val.toFixed(2) + 's';
    audio.updateSetting('attack', val);
  });
  inputDecay.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valDecay.textContent = val.toFixed(2) + 's';
    audio.updateSetting('decay', val);
  });
  inputSustain.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valSustain.textContent = val.toFixed(2);
    audio.updateSetting('sustain', val);
  });
  inputRelease.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valRelease.textContent = val.toFixed(2) + 's';
    audio.updateSetting('release', val);
  });

  // Filter Controls
  inputCutoff.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    valCutoff.textContent = val + 'Hz';
    audio.updateSetting('cutoff', val);
  });
  inputQ.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valQ.textContent = val.toFixed(1);
    audio.updateSetting('Q', val);
  });

  // FX controls
  inputDelayTime.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valDelayTime.textContent = val.toFixed(1) + 's';
    audio.updateSetting('delayTime', val);
  });
  inputDelayFeedback.addEventListener('input', (e) => {
    const val = parseInt(e.target.value) / 100;
    valDelayFeedback.textContent = e.target.value + '%';
    audio.updateSetting('delayFeedback', val);
  });
  inputReverbMix.addEventListener('input', (e) => {
    const val = parseInt(e.target.value) / 100;
    valReverbMix.textContent = e.target.value + '%';
    audio.updateSetting('reverbMix', val);
  });

  // Master volume control
  inputVolume.addEventListener('input', (e) => {
    const val = parseInt(e.target.value) / 100;
    valVolume.textContent = e.target.value + '%';
    audio.updateSetting('volume', val);
  });

  // Audio Sequencer Trigger Hook - aligns playback sync with GUI
  audio.onStepTrigger = (stepIndex, activeRows) => {
    // 1. Move playhead sweep bar
    // Standard column offset: (stepIndex / 16 columns) * 100%
    const colPercentage = (stepIndex / 16) * 100;
    playheadBar.style.left = `calc(${colPercentage}% - 1px)`;
    
    // 2. Highlight current column cells for tempo pulse
    const cells = gridEl.querySelectorAll('.grid-cell');
    cells.forEach(cell => {
      const c = parseInt(cell.dataset.step);
      if (c === stepIndex) {
        cell.classList.add('playing-step');
      } else {
        cell.classList.remove('playing-step');
      }
    });

    // 3. Trigger Particle burst in visualizer canvas for every playing note
    activeRows.forEach(rowIndex => {
      visuals.triggerPulse(rowIndex);
    });
  };
}

// Start application
window.addEventListener('DOMContentLoaded', initApp);
