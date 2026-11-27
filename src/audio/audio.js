// audio.js - Мягкий процедурный синтезатор с компрессором и ASMR-фильтрацией
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.enabled = true;
    this._g = {};
  }

  // Антиспам: не чаще одного звука данного типа раз в ms
  gate(n, ms) {
    const t = performance.now();
    if (t - (this._g[n] || 0) < ms) return false;
    this._g[n] = t;
    return true;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) { this.enabled = false; return false; }
      try { this.ctx = new AudioCtx(); } catch (e) { this.enabled = false; return false; }

      // Мягкий лимитер-компрессор, исключающий резкие удары по ушам
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-24, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(30, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(12, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

      this.master = this.ctx.createGain();
      this.master.gain.setValueAtTime(0.18, this.ctx.currentTime); // Комфортная общая громкость

      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  // Мягкое глухое шипение пара и реакций
  hiss() {
    if (!this.enabled || !this.gate('hiss', 70)) return;
    if (!this.init()) return;

    const bufferSize = this.ctx.sampleRate * 0.08;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.08);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    noise.start();
  }

  // Мягкий бархатный взрыв с глубоким басом
  explosion() {
    if (!this.enabled || !this.gate('explosion', 110)) return;
    if (!this.init()) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(28, this.ctx.currentTime + 0.35);

    gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);

    this.hiss();
  }

  // Мягкий щелчок искры
  spark() {
    if (!this.enabled || !this.gate('spark', 45)) return;
    if (!this.init()) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(450, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, this.ctx.currentTime + 0.03);

    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.03);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.03);
  }

  // Лазерный фокус
  laser() {
    if (!this.enabled || !this.gate('laser', 80)) return;
    if (!this.init()) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(320, this.ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);
  }

  // Монета / сдача в шлюз
  coin() {
    if (!this.enabled || !this.gate('coin', 70)) return;
    if (!this.init()) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, this.ctx.currentTime); // G5
    osc.frequency.setValueAtTime(1046.5, this.ctx.currentTime + 0.05); // C6

    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.18);
  }

  // Мелодичный кристальный аккорд при открытии нового вещества
  discoveryFanfare() {
    if (!this.enabled || !this.gate('discoveryFanfare', 350)) return;
    if (!this.init()) return;

    const chord = [392.00, 493.88, 587.33, 783.99, 987.77]; // Sol-major pentatonic
    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = this.ctx.currentTime + idx * 0.06;

      osc.type = 'sine';
      osc.frequency.value = freq;

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.06, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.4);

      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(startTime);
      osc.stop(startTime + 0.4);
    });
  }
}

export const sfx = new SoundFX();
document.addEventListener('pointerdown', () => sfx.init(), { once: true });
