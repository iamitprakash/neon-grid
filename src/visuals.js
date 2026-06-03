// NEON GRID - HIGH-PERFORMANCE AUDIO VISUALIZER & PARTICLE SYSTEM

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 4 + 2;
    // Explode in radial direction
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 1.5;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.color = color;
    this.alpha = 1.0;
    this.decay = Math.random() * 0.02 + 0.015;
    this.gravity = 0.05;
  }

  update() {
    this.x += this.vx;
    this.vy += this.gravity; // Subtle gravity downward
    this.y += this.vy;
    this.alpha -= this.decay;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Visualizer {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.analyser = null;
    this.particles = [];
    this.animationId = null;
    this.dataArray = null;
    this.width = 0;
    this.height = 0;

    // Row color mapping matching CSS
    this.colors = [
      '#ff007f', // neon pink
      '#9d4edd', // neon purple
      '#0077b6', // neon blue
      '#00f2fe', // neon cyan
      '#39ff14', // neon lime
      '#ff9f1c', // neon orange
      '#e63946', // red
      '#ff00c8'  // magenta
    ];
  }

  init(canvas, analyser) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.analyser = analyser;
    
    // Set up FFT buffer
    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
    
    // Set size
    this.resize();
    window.addEventListener('resize', () => this.resize());
    
    // Start animation loop
    this.loop();
  }

  resize() {
    if (!this.canvas) return;
    
    // Get bounding box size to prevent pixelation on high-DPI screens
    const rect = this.canvas.parentNode.getBoundingClientRect();
    this.width = rect.width || 380;
    this.height = rect.height || 140;
    
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    
    this.ctx.scale(dpr, dpr);
  }

  // Explode particles at a specific position matching note trigger
  triggerPulse(rowIndex) {
    if (!this.ctx) return;
    
    const color = this.colors[rowIndex] || '#00f2fe';
    const count = 12;
    
    // Distribute source points horizontally across visualizer
    const spacing = this.width / 9;
    const x = spacing * (rowIndex + 1);
    const y = this.height * 0.7; // Lower center of screen
    
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, color));
    }
  }

  loop() {
    this.animationId = requestAnimationFrame(() => this.loop());
    this.render();
  }

  render() {
    if (!this.ctx || !this.analyser) return;

    // 1. Fade background for trails effect (motion blur)
    this.ctx.fillStyle = 'rgba(4, 6, 13, 0.25)';
    this.ctx.fillRect(0, 0, this.width, this.height);

    // 2. Draw subtle tech gridlines background
    this.ctx.strokeStyle = 'rgba(0, 242, 254, 0.03)';
    this.ctx.lineWidth = 1;
    for (let i = 20; i < this.width; i += 20) {
      this.ctx.beginPath();
      this.ctx.moveTo(i, 0);
      this.ctx.lineTo(i, this.height);
      this.ctx.stroke();
    }
    for (let i = 20; i < this.height; i += 20) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, i);
      this.ctx.lineTo(this.width, i);
      this.ctx.stroke();
    }

    // 3. Fetch FFT Frequency Data
    this.analyser.getByteFrequencyData(this.dataArray);
    
    // 4. Draw Soundwave Ribbons (low frequency on left, high on right)
    const barCount = this.analyser.frequencyBinCount;
    this.ctx.beginPath();
    
    const sliceWidth = this.width / (barCount * 0.5); // Focus on lower/middle range
    let x = 0;
    
    this.ctx.moveTo(0, this.height);
    
    for (let i = 0; i < barCount * 0.5; i++) {
      const v = this.dataArray[i] / 255.0; // Normalized 0-1
      const y = this.height - (v * this.height * 0.85) - 5;
      
      if (i === 0) {
        this.ctx.moveTo(x, y);
      } else {
        // Curve to make it organic and fluid
        const prevX = x - sliceWidth;
        const prevV = this.dataArray[i - 1] / 255.0;
        const prevY = this.height - (prevV * this.height * 0.85) - 5;
        const cpX = prevX + sliceWidth / 2;
        this.ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
      }
      
      x += sliceWidth;
    }
    
    // Complete path down to bottom right
    this.ctx.lineTo(this.width, this.height);
    this.ctx.lineTo(0, this.height);
    
    // Fill ribbon with neon cyan/purple gradient
    const grad = this.ctx.createLinearGradient(0, 0, this.width, 0);
    grad.addColorStop(0, '#00f2fe'); // Neon Cyan
    grad.addColorStop(0.5, '#9d4edd'); // Purple
    grad.addColorStop(1, '#ff007f'); // Pink
    
    this.ctx.fillStyle = grad;
    this.ctx.globalAlpha = 0.15;
    this.ctx.fill();
    
    // Stroke neon border
    this.ctx.globalAlpha = 1.0;
    this.ctx.strokeStyle = grad;
    this.ctx.lineWidth = 2.5;
    this.ctx.shadowBlur = 15;
    this.ctx.shadowColor = '#00f2fe';
    
    // Redraw curve outline
    this.ctx.beginPath();
    x = 0;
    for (let i = 0; i < barCount * 0.5; i++) {
      const v = this.dataArray[i] / 255.0;
      const y = this.height - (v * this.height * 0.85) - 5;
      if (i === 0) {
        this.ctx.moveTo(x, y);
      } else {
        const prevX = x - sliceWidth;
        const prevV = this.dataArray[i - 1] / 255.0;
        const prevY = this.height - (prevV * this.height * 0.85) - 5;
        const cpX = prevX + sliceWidth / 2;
        this.ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
      }
      x += sliceWidth;
    }
    this.ctx.stroke();
    this.ctx.shadowBlur = 0; // Reset glow for other drawings

    // 5. Update & Draw Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update();
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.draw(this.ctx);
      }
    }
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}

export const visuals = new Visualizer();
export default visuals;
