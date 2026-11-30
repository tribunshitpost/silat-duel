// SILAT DUEL — efek suara sintesis WebAudio. Tanpa file audio, tanpa network.

'use strict';

const SilatAudio = {
  ctx: null,
  enabled: true,

  // Dipanggil sekali dari gestur pengguna pertama (klik / tombol).
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
    }
  },

  // Nada sederhana dengan envelope.
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  // Bunyi benturan: noise + dentum rendah.
  thump(big) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const dur = big ? 0.22 : 0.12;
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = big ? 500 : 900;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.5 : 0.3, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t0);
    this.tone(big ? 90 : 140, dur, 'sine', big ? 0.4 : 0.22, 45);
  },

  tick() {
    this.tone(1200, 0.05, 'square', 0.06);
  },

  // Gong: beberapa nada rendah berdecay panjang.
  gong() {
    if (!this.ctx || !this.enabled) return;
    this.tone(98, 1.6, 'sine', 0.35, 92);
    this.tone(147, 1.2, 'sine', 0.2, 140);
    this.tone(196, 0.9, 'triangle', 0.12, 190);
    this.tone(294, 0.6, 'sine', 0.06);
  },

  whoosh() {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const dur = 0.3;
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, t0);
    filter.frequency.exponentialRampToValueAtTime(2400, t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t0);
  },

  click() {
    this.tone(660, 0.06, 'triangle', 0.1, 880);
  },
};
