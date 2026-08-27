// Synthesizer using Web Audio API for CelestialLoom
class CelestialSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    
    // Minor pentatonic scale for harmonious interactions (C minor pentatonic)
    this.scale = [
      65.41,   // C2 (deep bass)
      77.78,   // Eb2
      87.31,   // F2
      98.00,   // G2
      116.54,  // Bb2
      130.81,  // C3
      155.56,  // Eb3
      174.61,  // F3
      196.00,  // G3
      233.08,  // Bb3
      261.63,  // C4 (middle)
      311.13,  // Eb4
      349.23,  // F4
      392.00,  // G4
      466.16,  // Bb4
      523.25,  // C5
      622.25,  // Eb5
      698.46,  // F5
      783.99,  // G5
      932.33,  // Bb5
      1046.50, // C6
    ];
  }

  // Initialize Audio Context on user click/interaction
  init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      
      // Master volume control
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.12, this.ctx.currentTime); // Low default volume for pleasant ambiance
      
      // Reverb / Delay simulation node
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayGain = this.ctx.createGain();
      
      this.delayNode.delayTime.setValueAtTime(0.35, this.ctx.currentTime); // 350ms delay
      this.delayGain.gain.setValueAtTime(0.25, this.ctx.currentTime); // 25% feedback
      
      // Hook up delay feedback loop
      this.delayNode.connect(this.delayGain);
      this.delayGain.connect(this.delayNode);
      
      // Compressor to avoid clipping during multiple simultaneous sounds
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-15, this.ctx.currentTime);
      limiter.knee.setValueAtTime(12, this.ctx.currentTime);
      limiter.ratio.setValueAtTime(12, this.ctx.currentTime);
      limiter.attack.setValueAtTime(0.003, this.ctx.currentTime);
      limiter.release.setValueAtTime(0.08, this.ctx.currentTime);

      // Connections: Synth -> Delay -> Master -> Limiter -> Output
      this.masterGain.connect(limiter);
      this.delayNode.connect(this.masterGain);
      this.delayGain.connect(this.masterGain);
      
      limiter.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API not supported in this browser:", e);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.12, this.ctx.currentTime);
    }
    return this.muted;
  }

  // Resume context if suspended (browser security)
  async resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  // Get frequency based on body mass mapping
  getFrequencyForMass(mass) {
    // Map mass logarithmically to index of scale
    // Heavy mass = low note; light mass = high note
    const logMass = Math.log10(Math.max(1, mass));
    // scale length is 21
    // let's map logMass from 0 to 4 (mass 1 to 10000) to indices 20 down to 0
    const rawIndex = 18 - Math.floor(logMass * 4.5);
    const index = Math.max(0, Math.min(this.scale.length - 1, rawIndex));
    return this.scale[index];
  }

  // Play a soft bell chime when a body is spawned
  playSpawnChime(mass) {
    if (this.muted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    const freq = this.getFrequencyForMass(mass);

    // Main oscillator (sine wave for pure tone)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    // Sub oscillator for warm overtones
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq * 1.5, now); // Perfect fifth or overtone

    // Setup volume envelope (fast attack, slow decay)
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    subGain.gain.setValueAtTime(0, now);
    subGain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    osc.connect(gain);
    subOsc.connect(subGain);

    gain.connect(this.masterGain);
    subGain.connect(this.masterGain);

    // Optional delay connection for spacey echo
    gain.connect(this.delayNode);

    osc.start(now);
    subOsc.start(now);

    osc.stop(now + 2.0);
    subOsc.stop(now + 1.5);
  }

  // Play chimes during collision events
  playCollisionChime(mode, intensity) {
    if (this.muted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    
    if (mode === 'merge') {
      // Consonant harmonic chord / sliding sine tone
      const baseFreq = this.getFrequencyForMass(intensity);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      // Sweeping frequency upward to indicate merger
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.33, now + 0.3);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);

      osc.start(now);
      osc.stop(now + 1.6);
    } 
    else if (mode === 'bounce') {
      // Short, metallic woodblock/triangle ping
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600 + Math.random() * 400, now);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.2);
    } 
    else if (mode === 'explode') {
      // Deep filtered noise explosion + sub drop
      const duration = 1.8;
      
      // 1. Bass drop oscillator
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(120, now);
      subOsc.frequency.exponentialRampToValueAtTime(30, now + 0.8);

      subGain.gain.setValueAtTime(0, now);
      subGain.gain.linearRampToValueAtTime(0.8, now + 0.05);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      subOsc.connect(subGain);
      subGain.connect(this.masterGain);
      subOsc.start(now);
      subOsc.stop(now + 1.5);

      // 2. White noise explosion burst
      try {
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        // Fill buffer with white noise
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = buffer;

        // Bandpass filter to make it sound like a space explosion rumble
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(1.5, now);
        filter.frequency.setValueAtTime(250, now);
        filter.frequency.exponentialRampToValueAtTime(60, now + duration);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0, now);
        noiseGain.gain.linearRampToValueAtTime(0.3, now + 0.08);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noiseNode.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.masterGain);

        noiseNode.start(now);
        noiseNode.stop(now + duration + 0.1);
      } catch (err) {
        // Fallback filter sweep if buffer fails
        const fallbackOsc = this.ctx.createOscillator();
        const fallbackGain = this.ctx.createGain();
        fallbackOsc.type = 'sawtooth';
        fallbackOsc.frequency.setValueAtTime(80, now);
        
        fallbackGain.gain.setValueAtTime(0.3, now);
        fallbackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        
        fallbackOsc.connect(fallbackGain);
        fallbackGain.connect(this.masterGain);
        fallbackOsc.start(now);
        fallbackOsc.stop(now + 0.6);
      }
    }
  }
}

export const synth = new CelestialSynth();
