// SILAT DUEL — keyboard + mouse. P1 pakai huruf, P2 pakai panah.

'use strict';

const SilatInput = {
  keys: Object.create(null),
  pressed: Object.create(null), // tombol yang baru ditekan frame ini
  mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!this.keys[k]) this.pressed[k] = true;
      this.keys[k] = true;
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys[k] = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * ARENA.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * ARENA.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.clickX = ((e.clientX - r.left) / r.width) * ARENA.width;
      this.mouse.clickY = ((e.clientY - r.top) / r.height) * ARENA.height;
      this.mouse.clicked = true;
      SilatAudio.unlock();
    });
    canvas.addEventListener('click', () => SilatAudio.unlock());
  },

  // Dipanggil tiap frame setelah game membaca input.
  endFrame() {
    this.pressed = Object.create(null);
    this.mouse.clicked = false;
  },

  down(key) {
    return !!this.keys[key];
  },

  hit(key) {
    return !!this.pressed[key];
  },

  // Apakah klik jatuh di dalam kotak (x, y, w, h) dalam koordinat kanvas.
  clickedIn(x, y, w, h) {
    return (
      this.mouse.clicked &&
      this.mouse.clickX >= x &&
      this.mouse.clickX <= x + w &&
      this.mouse.clickY >= y &&
      this.mouse.clickY <= y + h
    );
  },

  hoverIn(x, y, w, h) {
    return (
      this.mouse.x >= x &&
      this.mouse.x <= x + w &&
      this.mouse.y >= y &&
      this.mouse.y <= y + h
    );
  },
};

// Pemetaan tombol tiap pemain.
const P1_KEYS = {
  left: 'a',
  right: 'd',
  jump: 'w',
  block: 's',
  light: 'f',
  heavy: 'g',
  special: 'h',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  light: 'k',
  heavy: 'l',
  special: ';',
};
