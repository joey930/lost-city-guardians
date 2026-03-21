/**
 * SoundManager — handles BGM crossfade and procedural SFX via Web Audio API.
 * SFX are synthesized at runtime (no files needed).
 */
export class SoundManager {
  constructor(scene) {
    this.scene = scene;
    this.ctx = null; // AudioContext, created on first user interaction
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.currentBgm = null;
    this.currentBgmKey = null;
    this.bgmVolume = 0.35;
    this.sfxVolume = 0.5;
    this.initialized = false;
  }

  /** Must be called from a user gesture (pointerdown) */
  init() {
    if (this.initialized) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = this.bgmVolume;
    this.bgmGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.masterGain);

    this.buffers = {};
    this.initialized = true;
  }

  // ─── BGM ──────────────────────────────────────────────

  async loadBgm(key, url) {
    if (!this.initialized) return;
    if (this.buffers[key]) return;
    try {
      const resp = await fetch(url);
      const arrayBuf = await resp.arrayBuffer();
      this.buffers[key] = await this.ctx.decodeAudioData(arrayBuf);
    } catch (e) {
      console.warn('Failed to load BGM:', key, e);
    }
  }

  playBgm(key) {
    if (!this.initialized || !this.buffers[key]) return;
    if (this.currentBgmKey === key) return;

    // Fade out current
    if (this.currentBgm) {
      const oldGain = this.currentBgm._gainNode;
      oldGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1);
      const oldSource = this.currentBgm;
      setTimeout(() => { try { oldSource.stop(); } catch (_) {} }, 1100);
    }

    // Start new
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffers[key];
    source.loop = true;

    const gainNode = this.ctx.createGain();
    gainNode.gain.value = 0;
    gainNode.gain.linearRampToValueAtTime(this.bgmVolume, this.ctx.currentTime + 1);

    source.connect(gainNode);
    gainNode.connect(this.bgmGain);
    source._gainNode = gainNode;
    source.start(0);

    this.currentBgm = source;
    this.currentBgmKey = key;
  }

  stopBgm() {
    if (this.currentBgm) {
      const g = this.currentBgm._gainNode;
      g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
      const src = this.currentBgm;
      setTimeout(() => { try { src.stop(); } catch (_) {} }, 600);
      this.currentBgm = null;
      this.currentBgmKey = null;
    }
  }

  // ─── SFX (procedural synthesis) ───────────────────────

  /** Magic orb — soft rising tone */
  playSfxMagicOrb() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.15);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  /** Laser beam — sharp zap */
  playSfxLaser() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(2000, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.12);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);

    // Add noise crackle
    const noise = this.createNoise(0.06, 0.08);
    noise.connect(this.sfxGain);
    setTimeout(() => noise.disconnect(), 100);
  }

  /** Pulse wave — low whoosh */
  playSfxPulse() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.3);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  /** Teleport slash — quick swoosh + hit */
  playSfxSlash() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    // Swoosh
    const noise = this.createNoise(0.1, 0.12);
    noise.connect(this.sfxGain);
    setTimeout(() => noise.disconnect(), 140);

    // Hit thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.2);
    gain.gain.setValueAtTime(0, t);
    gain.gain.setValueAtTime(0.15, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  /** Gear throw — mechanical clink */
  playSfxGear() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    // Metallic ping
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(800, t + 0.08);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);

    // Second ping (harmonic)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(2200, t + 0.03);
    osc2.frequency.exponentialRampToValueAtTime(1000, t + 0.1);
    gain2.gain.setValueAtTime(0.06, t + 0.03);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(t + 0.03);
    osc2.stop(t + 0.12);
  }

  /** Shadow zone — dark rumble */
  playSfxShadow() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, t);
    osc.frequency.linearRampToValueAtTime(40, t + 0.4);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.4);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.45);

    // Eerie overtone
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(180, t);
    osc2.frequency.linearRampToValueAtTime(120, t + 0.35);
    gain2.gain.setValueAtTime(0.05, t);
    gain2.gain.linearRampToValueAtTime(0, t + 0.35);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(t);
    osc2.stop(t + 0.4);
  }

  /** Water wave — splashy sweep */
  playSfxWater() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    // Filtered noise for water
    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2000, t);
    filter.frequency.exponentialRampToValueAtTime(500, t + 0.2);
    filter.Q.value = 2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.25);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(t);
  }

  /** Light buff — warm sparkle */
  playSfxLight() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    // Ascending arpeggio
    const notes = [800, 1000, 1200, 1500];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t + i * 0.05);
      gain.gain.linearRampToValueAtTime(0.08, t + i * 0.05 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.12);
    });
  }

  /** Enemy death — pop */
  playSfxDeath() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.15);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  /** Tower placed — confirmation chime */
  playSfxPlace() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const notes = [523, 659]; // C5, E5
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.1, t + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.2);
    });
  }

  /** Wave start — horn/alarm */
  playSfxWaveStart() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.linearRampToValueAtTime(330, t + 0.3);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.setValueAtTime(0.08, t + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  /** Base hit — thud */
  playSfxBaseHit() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.3);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  // ─── Utility ──────────────────────────────────────────

  createNoise(volume, duration) {
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.5));
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    source.start();
    return gain;
  }
}
