// NEON GRID - WEB AUDIO API SYNTHESIZER ENGINE

class AudioEngine {
  constructor() {
    this.ctx = null;
    
    // Scales: A Minor Pentatonic
    // D5, C5, A4, G4, E4, D4, C4, A3
    this.frequencies = [587.33, 523.25, 440.00, 392.00, 329.63, 293.66, 261.63, 220.00];
    
    // Synth Parameters (defaults)
    this.settings = {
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
      volume: 0.70,
      bpm: 120
    };

    // Sequencer state
    this.isPlaying = false;
    this.currentStep = 0;
    this.totalSteps = 16;
    this.nextNoteTime = 0.0;
    this.lookahead = 25.0; // ms
    this.scheduleAheadTime = 0.1; // seconds
    this.timerId = null;
    
    // Grid pattern data: 8 rows (notes) x 16 columns (steps)
    // 0 = inactive, 1 = active
    this.grid = Array(8).fill().map(() => Array(16).fill(0));
    
    // Callback to notify UI when a step is played
    this.onStepTrigger = null;
  }

  init() {
    if (this.ctx) return;
    
    // Create AudioContext
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master volume gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.settings.volume, this.ctx.currentTime);
    
    // Analyser Node for visualizer
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    
    // Delay effect nodes
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayFeedbackGain = this.ctx.createGain();
    this.delayNode.delayTime.setValueAtTime(this.settings.delayTime, this.ctx.currentTime);
    this.delayFeedbackGain.gain.setValueAtTime(this.settings.delayFeedback, this.ctx.currentTime);
    
    // Connect feedback loop for delay
    this.delayNode.connect(this.delayFeedbackGain);
    this.delayFeedbackGain.connect(this.delayNode);
    
    // Reverb node (Convolver)
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createReverbImpulseResponse(2.0, 2.0);
    
    // Wet/Dry mix gains for FX
    this.dryGain = this.ctx.createGain();
    this.delayWetGain = this.ctx.createGain();
    this.reverbWetGain = this.ctx.createGain();
    
    this.dryGain.gain.setValueAtTime(1.0 - Math.max(this.settings.delayFeedback, this.settings.reverbMix) * 0.5, this.ctx.currentTime);
    this.delayWetGain.gain.setValueAtTime(this.settings.delayFeedback, this.ctx.currentTime);
    this.reverbWetGain.gain.setValueAtTime(this.settings.reverbMix, this.ctx.currentTime);
    
    // Routing connections
    // Synth Voice -> dryGain -> masterGain
    // Synth Voice -> delayNode -> delayWetGain -> masterGain
    // Synth Voice -> reverbNode -> reverbWetGain -> masterGain
    this.delayNode.connect(this.delayWetGain);
    
    this.dryGain.connect(this.masterGain);
    this.delayWetGain.connect(this.masterGain);
    this.reverbWetGain.connect(this.masterGain);
    
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  // Generates custom impulse response for spatial convolution reverb
  createReverbImpulseResponse(duration, decay) {
    const sampleRate = this.ctx ? this.ctx.sampleRate : 44100;
    const length = sampleRate * duration;
    const buffer = this.ctx ? this.ctx.createBuffer(2, length, sampleRate) : null;
    if (!buffer) return null;
    
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    
    for (let i = 0; i < length; i++) {
      const pct = i / length;
      const envelope = Math.pow(1 - pct, decay);
      left[i] = (Math.random() * 2 - 1) * envelope;
      right[i] = (Math.random() * 2 - 1) * envelope;
    }
    
    return buffer;
  }

  // Update master settings in real-time
  updateSetting(key, value) {
    this.settings[key] = value;
    
    if (!this.ctx) return;
    
    if (key === 'volume') {
      this.masterGain.gain.linearRampToValueAtTime(value, this.ctx.currentTime + 0.05);
    } else if (key === 'delayTime') {
      this.delayNode.delayTime.setValueAtTime(value, this.ctx.currentTime);
    } else if (key === 'delayFeedback') {
      this.delayFeedbackGain.gain.linearRampToValueAtTime(value, this.ctx.currentTime + 0.05);
      this.delayWetGain.gain.setValueAtTime(value, this.ctx.currentTime);
    } else if (key === 'reverbMix') {
      this.reverbWetGain.gain.setValueAtTime(value, this.ctx.currentTime);
    }
  }

  // Play a single note at a specific time with synth parameters
  triggerSynthVoice(frequency, time, rowColorIndex) {
    if (!this.ctx) return;
    
    // Create voice components
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const voiceGain = this.ctx.createGain();
    
    // Configure Oscillator
    osc.type = this.settings.waveform;
    osc.frequency.setValueAtTime(frequency, time);
    
    // Configure Filter
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.settings.cutoff, time);
    filter.Q.setValueAtTime(this.settings.Q, time);
    
    // Configure Envelope (ADSR)
    const { attack, decay, sustain, release } = this.settings;
    voiceGain.gain.setValueAtTime(0, time);
    voiceGain.gain.linearRampToValueAtTime(1, time + attack);
    voiceGain.gain.exponentialRampToValueAtTime(sustain + 0.001, time + attack + decay);
    
    // Routing for dry + FX signals
    osc.connect(filter);
    filter.connect(voiceGain);
    
    voiceGain.connect(this.dryGain);
    voiceGain.connect(this.delayNode);
    voiceGain.connect(this.reverbNode);
    
    // Stop oscillator & clean up voice
    const stopTime = time + attack + decay + release;
    voiceGain.gain.setValueAtTime(sustain, stopTime - release);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, stopTime);
    
    osc.start(time);
    osc.stop(stopTime);
  }

  // High-precision clock scheduling loop
  scheduler() {
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleNote(this.currentStep, this.nextNoteTime);
      this.advanceStep();
    }
    this.timerId = setTimeout(() => this.scheduler(), this.lookahead);
  }

  // Advance step based on BPM
  advanceStep() {
    const secondsPerBeat = 60.0 / this.settings.bpm;
    const stepDuration = secondsPerBeat / 4; // 16th notes
    this.nextNoteTime += stepDuration;
    
    this.currentStep = (this.currentStep + 1) % this.totalSteps;
  }

  // Schedule notes for a grid column
  scheduleNote(stepIndex, time) {
    let triggeredNotes = [];
    
    for (let r = 0; r < 8; r++) {
      if (this.grid[r][stepIndex] === 1) {
        const freq = this.frequencies[r];
        this.triggerSynthVoice(freq, time, r);
        triggeredNotes.push(r);
      }
    }
    
    // Schedule callback to main thread for visual sync
    if (this.onStepTrigger) {
      // Use Web Audio context time comparison to align the UI visual pulse
      const delayMs = (time - this.ctx.currentTime) * 1000;
      setTimeout(() => {
        if (this.isPlaying) {
          this.onStepTrigger(stepIndex, triggeredNotes);
        }
      }, Math.max(0, delayMs));
    }
  }

  toggle() {
    this.init();
    
    // Resume context if suspended (browser security policy)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = !this.isPlaying;
    
    if (this.isPlaying) {
      this.currentStep = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.scheduler();
    } else {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    
    return this.isPlaying;
  }

  clear() {
    this.grid = Array(8).fill().map(() => Array(16).fill(0));
  }

  randomize() {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 16; c++) {
        // 15% probability of node trigger
        this.grid[r][c] = Math.random() < 0.15 ? 1 : 0;
      }
    }
  }
}

export const audio = new AudioEngine();
export default audio;
