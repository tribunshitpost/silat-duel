// SILAT DUEL — mesin game: menu, pilih gaya, ronde, KO, kemenangan, HUD, partikel.
// Satu layar, dua petarung, best-of-3, timer 60 detik.

'use strict';

const SilatGame = {
  canvas: null,
  ctx: null,
  state: 'menu', // menu | select | intro | fight | ko | victory | paused
  prevState: 'fight',
  fighters: [],
  round: 1,
  timer: ARENA.roundTime,
  time: 0,
  timeScale: 1,
  slowTimer: 0,
  shake: 0,
  shakeMag: 0,
  particles: [],
  damageTexts: [],
  banner: null, // { text, sub, t, dur }
  selectP1: 0,
  selectP2: 1,
  lockedP1: false,
  lockedP2: false,
  winner: null,
  shotMode: null,
  shotSeed: 1,
  koAnnounced: false,

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    SilatArena.init(20261130);
    this.fighters = [
      new Fighter(0, FIGHTERS[0], 'harimau'),
      new Fighter(1, FIGHTERS[1], 'elang'),
    ];
    this.fighters[0].x = FIGHTERS[0].homeX;
    this.fighters[1].x = FIGHTERS[1].homeX;
    this.applyShotMode();
  },

  // Mode tangkapan layar deterministik: ?shot=menu|select|fight|special|ko|victory&seed=1
  applyShotMode() {
    const q = new URLSearchParams(window.location.search);
    const shot = q.get('shot');
    if (!shot) return;
    this.shotMode = shot;
    this.shotSeed = parseInt(q.get('seed') || '1', 10);
    SilatArena.init(this.shotSeed);
    const p1 = this.fighters[0];
    const p2 = this.fighters[1];
    if (shot === 'menu') {
      this.state = 'menu';
      this.time = 1.4;
    } else if (shot === 'select') {
      this.state = 'select';
      this.selectP1 = 0;
      this.selectP2 = 1;
      this.lockedP1 = true;
      this.lockedP2 = false;
      this.time = 1.0;
    } else if (shot === 'fight') {
      this.startFight(true);
      this.state = 'fight';
      this.banner = null;
      p1.hp = 62;
      p2.hp = 48;
      p1.meter = 55;
      p2.meter = 70;
      p1.x = 520;
      p2.x = 760;
      p1.startAttack('light');
      p1.stateT = 0.09;
      p2.state = 'block';
      this.spawnSparks(640, 480, 10, '#ffd97a');
      this.timer = 41;
      this.time = 2.2;
    } else if (shot === 'special') {
      this.startFight(true);
      this.state = 'fight';
      this.banner = null;
      p1.setStyle('elang');
      p2.setStyle('harimau');
      p1.hp = 74;
      p2.hp = 55;
      p1.meter = 0;
      p2.meter = 100;
      p1.x = 700;
      p1.y = 380;
      p1.onGround = false;
      p1.vy = 9;
      p1.state = 'special';
      p1.specialPhase = 'dive';
      p1.stateT = 0.5;
      p2.x = 830;
      p2.state = 'block';
      this.spawnSparks(790, 420, 16, '#ffc93c');
      this.shake = 0.25;
      this.shakeMag = 7;
      this.timer = 33;
      this.time = 2.6;
    } else if (shot === 'ko') {
      this.startFight(true);
      p1.setStyle('harimau');
      p2.hp = 0;
      p2.dead = true;
      p2.state = 'ko';
      p2.stateT = 0.6;
      p2.x = 820;
      p1.x = 640;
      p1.wins = 1;
      this.state = 'ko';
      this.banner = { text: 'K.O.!', sub: 'RANGGA menang ronde 1 — Cakaran Harimau', t: 0.6, dur: 99 };
      this.winner = p1;
      this.timer = 41;
      this.time = 3.0;
    } else if (shot === 'victory') {
      this.startFight(true);
      p1.setStyle('harimau');
      p1.wins = 2;
      p2.hp = 0;
      p2.dead = true;
      p2.state = 'ko';
      p2.x = 830;
      p1.x = 620;
      this.state = 'victory';
      this.winner = p1;
      this.time = 3.4;
    }
  },

  startFight(fromShot) {
    this.state = 'intro';
    this.round = 1;
    this.timer = ARENA.roundTime;
    this.fighters[0].reset(FIGHTERS[0].homeX);
    this.fighters[1].reset(FIGHTERS[1].homeX);
    this.fighters[0].wins = 0;
    this.fighters[1].wins = 0;
    this.banner = { text: 'RONDE 1', sub: 'Siap... Bertarung!', t: 0, dur: 1.6 };
    this.koAnnounced = false;
    SilatAudio.gong();
    if (!fromShot) {
      this.introTimer = 0;
    }
  },

  startRound(n) {
    this.round = n;
    this.timer = ARENA.roundTime;
    this.fighters[0].reset(FIGHTERS[0].homeX);
    this.fighters[1].reset(FIGHTERS[1].homeX);
    this.fighters[0].facing = 1;
    this.fighters[1].facing = -1;
    this.state = 'intro';
    this.banner = { text: 'RONDE ' + n, sub: 'Siap... Bertarung!', t: 0, dur: 1.6 };
    this.koAnnounced = false;
    SilatAudio.gong();
  },

  backToSelect() {
    this.state = 'select';
    this.selectP1 = 0;
    this.selectP2 = 1;
    this.lockedP1 = false;
    this.lockedP2 = false;
    this.fighters[0].reset(FIGHTERS[0].homeX);
    this.fighters[1].reset(FIGHTERS[1].homeX);
  },

  spawnSparks(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2,
        life: 0.35 + Math.random() * 0.3,
        t: 0,
        color: color || '#ffd97a',
        size: 2 + Math.random() * 3,
      });
    }
  },

  spawnDamageText(x, y, amount, color) {
    this.damageTexts.push({ x, y, amount, color: color || '#ffe08a', t: 0, life: 0.9 });
  },

  // Dipanggil fighter saat kena hit — game menambah efek. Dipakai lewat hook.
  onHit(victim, damage, big) {
    this.spawnSparks(victim.x + victim.facing * -20, victim.y - 130, big ? 16 : 9, big ? '#ff9a3c' : '#ffd97a');
    this.spawnDamageText(victim.x, victim.y - 210, '-' + damage, big ? '#ff8c42' : '#ffe08a');
    this.shake = big ? 0.3 : 0.14;
    this.shakeMag = big ? 9 : 4;
  },

  update(dt) {
    // Waktu beku di mode shot (deterministik).
    if (this.shotMode) {
      this.updateParticles(dt);
      return;
    }
    this.time += dt;

    if (this.banner) {
      this.banner.t += dt;
      // Banner intro jangan dihapus generik — transisi intro yang menghapusnya.
      if (this.state !== 'intro' && this.banner.t > this.banner.dur) this.banner = null;
    }
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) this.timeScale = 1;
    }
    if (this.shake > 0) this.shake -= dt;
    this.updateParticles(dt);

    // Jeda global.
    if (SilatInput.hit('p') || SilatInput.hit('Escape')) {
      if (this.state === 'fight' || this.state === 'intro') {
        this.prevState = this.state;
        this.state = 'paused';
      } else if (this.state === 'paused') {
        this.state = this.prevState;
      }
    }

    if (this.state === 'menu') {
      if (SilatInput.hit('Enter') || SilatInput.clickedIn(490, 560, 300, 64)) {
        SilatAudio.unlock();
        SilatAudio.click();
        this.backToSelect();
      }
      return;
    }

    if (this.state === 'select') {
      this.updateSelect();
      return;
    }

    if (this.state === 'paused') {
      if (SilatInput.hit('Enter') || SilatInput.clickedIn(490, 430, 300, 56)) {
        this.state = this.prevState;
      }
      return;
    }

    if (this.state === 'intro') {
      if (this.banner && this.banner.t >= this.banner.dur) {
        this.state = 'fight';
        this.banner = null;
      }
      return;
    }

    if (this.state === 'ko') {
      this.fighters[0].update(dt * this.timeScale, {}, this.fighters[1]);
      this.fighters[1].update(dt * this.timeScale, {}, this.fighters[0]);
      if (this.banner && this.banner.t > 1.8 && !this.koAnnounced) {
        this.koAnnounced = true;
        const w = this.winner;
        const l = w === this.fighters[0] ? this.fighters[1] : this.fighters[0];
        if (w.wins >= 2) {
          this.state = 'victory';
        } else {
          this.startRound(this.round + 1);
        }
        void l;
      }
      return;
    }

    if (this.state === 'victory') {
      if (
        SilatInput.hit('r') ||
        SilatInput.hit('Enter') ||
        SilatInput.clickedIn(490, 560, 300, 60)
      ) {
        SilatAudio.click();
        this.backToSelect();
      }
      return;
    }

    if (this.state !== 'fight') return;

    // Timer ronde.
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      this.endRoundByTime();
      return;
    }

    const p1 = this.fighters[0];
    const p2 = this.fighters[1];
    const hp1Before = p1.hp;
    const hp2Before = p2.hp;

    p1.update(dt * this.timeScale, this.readKeys(0), p2);
    p2.update(dt * this.timeScale, this.readKeys(1), p1);

    // Efek saat HP berkurang.
    if (p1.hp < hp1Before) this.onHit(p1, hp1Before - p1.hp, hp1Before - p1.hp >= 14);
    if (p2.hp < hp2Before) this.onHit(p2, hp2Before - p2.hp, hp2Before - p2.hp >= 14);

    if (p1.dead || p2.dead) {
      const w = p1.dead ? p2 : p1;
      w.wins += 1;
      this.winner = w;
      this.state = 'ko';
      this.timeScale = 0.3;
      this.slowTimer = 1.1;
      this.banner = {
        text: 'K.O.!',
        sub: w.def.name + ' menang ronde ' + this.round + ' — ' + w.style.special.name,
        t: 0,
        dur: 99,
      };
      this.koAnnounced = false;
      SilatAudio.gong();
    }
  },

  readKeys(index) {
    const map = index === 0 ? P1_KEYS : P2_KEYS;
    const hitKey = (k) => SilatInput.hit(k);
    return {
      left: SilatInput.down(map.left),
      right: SilatInput.down(map.right),
      jump: hitKey(map.jump),
      block: SilatInput.down(map.block),
      light: hitKey(map.light),
      heavy: hitKey(map.heavy),
      special: hitKey(map.special),
    };
  },

  updateSelect() {
    // P1: A/D ganti gaya, F kunci. P2: panah kiri/kanan, K kunci.
    if (!this.lockedP1) {
      if (SilatInput.hit('a')) {
        this.selectP1 = (this.selectP1 + 2) % 3;
        SilatAudio.click();
      }
      if (SilatInput.hit('d')) {
        this.selectP1 = (this.selectP1 + 1) % 3;
        SilatAudio.click();
      }
      if (SilatInput.hit('f')) {
        this.lockedP1 = true;
        SilatAudio.click();
      }
    }
    if (!this.lockedP2) {
      if (SilatInput.hit('ArrowLeft')) {
        this.selectP2 = (this.selectP2 + 2) % 3;
        SilatAudio.click();
      }
      if (SilatInput.hit('ArrowRight')) {
        this.selectP2 = (this.selectP2 + 1) % 3;
        SilatAudio.click();
      }
      if (SilatInput.hit('k')) {
        this.lockedP2 = true;
        SilatAudio.click();
      }
    }
    // Klik kartu gaya.
    for (let i = 0; i < 3; i++) {
      const x1 = 120 + i * 190;
      const x2 = 700 + i * 190;
      if (SilatInput.clickedIn(x1, 300, 170, 210)) {
        this.selectP1 = i;
        this.lockedP1 = true;
        SilatAudio.click();
      }
      if (SilatInput.clickedIn(x2, 300, 170, 210)) {
        this.selectP2 = i;
        this.lockedP2 = true;
        SilatAudio.click();
      }
    }
    // Tombol mulai.
    if (this.lockedP1 && this.lockedP2) {
      if (
        SilatInput.hit('Enter') ||
        SilatInput.clickedIn(490, 590, 300, 60)
      ) {
        this.fighters[0].setStyle(STYLE_ORDER[this.selectP1]);
        this.fighters[1].setStyle(STYLE_ORDER[this.selectP2]);
        SilatAudio.click();
        this.startFight(false);
      }
    }
  },

  endRoundByTime() {
    const p1 = this.fighters[0];
    const p2 = this.fighters[1];
    let w = null;
    if (p1.hp > p2.hp) w = p1;
    else if (p2.hp > p1.hp) w = p2;
    if (!w) {
      // Seri: ronde ulang.
      this.startRound(this.round);
      return;
    }
    w.wins += 1;
    this.winner = w;
    this.state = 'ko';
    this.banner = {
      text: 'WAKTU HABIS',
      sub: w.def.name + ' menang ronde ' + this.round + ' (HP lebih banyak)',
      t: 0,
      dur: 99,
    };
    this.koAnnounced = false;
    SilatAudio.gong();
  },

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.t += dt;
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.25;
    }
    this.particles = this.particles.filter((pt) => pt.t < pt.life);
    for (const d of this.damageTexts) d.t += dt;
    this.damageTexts = this.damageTexts.filter((d) => d.t < d.life);
  },

  // ---------- Gambar ----------

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * this.shakeMag,
        (Math.random() - 0.5) * this.shakeMag
      );
    }
    SilatArena.draw(ctx, this.time, this.timeScale);

    if (this.state === 'menu') {
      this.drawMenu(ctx);
    } else if (this.state === 'select') {
      this.drawSelect(ctx);
    } else {
      // Arena pertarungan + HUD.
      this.fighters[0].draw(ctx, this.time);
      this.fighters[1].draw(ctx, this.time);
      this.drawParticles(ctx);
      this.drawHUD(ctx);
      if (this.state === 'intro' || this.state === 'ko') this.drawBanner(ctx);
      if (this.state === 'victory') this.drawVictory(ctx);
      if (this.state === 'paused') this.drawPaused(ctx);
    }
    ctx.restore();
  },

  drawParticles(ctx) {
    for (const pt of this.particles) {
      const a = 1 - pt.t / pt.life;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const d of this.damageTexts) {
      const a = 1 - d.t / d.life;
      ctx.globalAlpha = a;
      ctx.fillStyle = d.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 4;
      const y = d.y - d.t * 60;
      ctx.strokeText(d.amount, d.x, y);
      ctx.fillText(d.amount, d.x, y);
    }
    ctx.globalAlpha = 1;
  },

  drawHUD(ctx) {
    const p1 = this.fighters[0];
    const p2 = this.fighters[1];
    this.healthBar(ctx, 40, 26, 480, 26, p1, false);
    this.healthBar(ctx, 760, 26, 480, 26, p2, true);
    // Timer tengah.
    ctx.fillStyle = 'rgba(20, 8, 4, 0.85)';
    ctx.beginPath();
    ctx.arc(640, 44, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8b23a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(this.timer)), 640, 46);
    ctx.textBaseline = 'alphabetic';
    // Nama + ikon gaya di sampingnya.
    ctx.font = 'bold 17px system-ui, sans-serif';
    const name1 = p1.def.name + '  •  ' + p1.style.name;
    const name2 = p2.def.name + '  •  ' + p2.style.name;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(name1, 44, 100);
    this.styleBadge(ctx, 44 + ctx.measureText(name1).width + 26, 93, p1.style);
    ctx.textAlign = 'right';
    ctx.fillText(name2, 1236, 100);
    this.styleBadge(ctx, 1236 - ctx.measureText(name2).width - 26, 93, p2.style);
  },

  healthBar(ctx, x, y, w, h, f, flip) {
    // Bingkai.
    ctx.fillStyle = 'rgba(20, 8, 4, 0.85)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    // Latar.
    ctx.fillStyle = '#3d0f0f';
    ctx.fillRect(x, y, w, h);
    // Isi (P2 mengecil dari kanan).
    const frac = clamp(f.hp / 100, 0, 1);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (frac > 0.5) {
      grad.addColorStop(0, '#7ee081');
      grad.addColorStop(1, '#2f9e44');
    } else if (frac > 0.25) {
      grad.addColorStop(0, '#ffd97a');
      grad.addColorStop(1, '#e8a020');
    } else {
      grad.addColorStop(0, '#ff7a5c');
      grad.addColorStop(1, '#c0392b');
    }
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
    else ctx.fillRect(x, y, w * frac, h);
    // Meter Tenaga Dalam di bawahnya.
    const my = y + h + 6;
    ctx.fillStyle = 'rgba(20, 8, 4, 0.85)';
    ctx.fillRect(x - 2, my - 2, w + 4, 12);
    ctx.fillStyle = '#1d2b4a';
    ctx.fillRect(x, my, w, 8);
    const mfrac = clamp(f.meter / 100, 0, 1);
    ctx.fillStyle = mfrac >= 1 ? '#ffd94d' : '#4d8dff';
    if (flip) ctx.fillRect(x + w * (1 - mfrac), my, w * mfrac, 8);
    else ctx.fillRect(x, my, w * mfrac, 8);
    if (mfrac >= 1) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JURUS SIAP — tekan ' + (f.index === 0 ? 'H' : ';'), x + w / 2, my + 20);
    }
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('TENAGA DALAM', flip ? x + w : x, my + 20);
    // Pip ronde.
    for (let i = 0; i < 2; i++) {
      const px = flip ? x + w - 14 - i * 26 : x + 14 + i * 26;
      ctx.beginPath();
      ctx.arc(px, y + h + 78, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < f.wins ? '#e8b23a' : 'rgba(255,255,255,0.25)';
      ctx.fill();
      ctx.strokeStyle = '#e8b23a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  },

  // Ikon gaya: lingkaran warna aura + huruf pertama nama gaya.
  styleBadge(ctx, cx, cy, style) {
    ctx.fillStyle = style.aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#1c0f08';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.name[0], cx, cy + 1);
    ctx.textBaseline = 'alphabetic';
  },

  drawBanner(ctx) {
    if (!this.banner) return;
    const b = this.banner;
    const pop = b.t < 0.25 ? b.t / 0.25 : 1;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(60, 10, 0, 0.9)';
    ctx.strokeText(b.text, 0, 0);
    const grad = ctx.createLinearGradient(0, -70, 0, 10);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.5, '#f2a541');
    grad.addColorStop(1, '#c0392b');
    ctx.fillStyle = grad;
    ctx.fillText(b.text, 0, 0);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.lineWidth = 5;
    ctx.strokeText(b.sub, 0, 52);
    ctx.fillText(b.sub, 0, 52);
    ctx.restore();
  },

  drawMenu(ctx) {
    // Judul besar di atas pendopo.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 8, 4, 0.55)';
    ctx.fillRect(0, 96, 1280, 220);
    ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#3d0f0f';
    ctx.strokeText('SILAT DUEL', 640, 200);
    const grad = ctx.createLinearGradient(0, 120, 0, 205);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.55, '#f2a541');
    grad.addColorStop(1, '#e05e2b');
    ctx.fillStyle = grad;
    ctx.fillText('SILAT DUEL', 640, 200);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('PENCAK SILAT  •  DUA PENDEKAR  •  SATU PENDOPO', 640, 246);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Pilih gaya hewanmu — Harimau, Elang, atau Ular — lalu bertarung best-of-3.', 640, 282);

    // Dua petarung berpose di lantai (idle).
    const p1 = this.fighters[0];
    const p2 = this.fighters[1];
    p1.x = 420;
    p2.x = 860;
    p1.y = ARENA.groundY;
    p2.y = ARENA.groundY;
    p1.draw(ctx, this.time);
    p2.draw(ctx, this.time);

    // Tombol mulai.
    const hover = SilatInput.hoverIn(490, 560, 300, 64);
    ctx.fillStyle = hover ? '#f2a541' : '#c0392b';
    ctx.beginPath();
    ctx.roundRect(490, 560, 300, 64, 12);
    ctx.fill();
    ctx.strokeStyle = '#e8b23a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('MULAI  ▶', 640, 603);

    // Bar kontrol.
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 233, 176, 0.9)';
    ctx.fillText('P1: A/D gerak  •  W lompat  •  S tahan  •  F pukul  •  G tendang  •  H jurus', 640, 660);
    ctx.fillText('P2: ←/→ gerak  •  ↑ lompat  •  ↓ tahan  •  K pukul  •  L tendang  •  ; jurus', 640, 686);
  },

  drawSelect(ctx) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 8, 4, 0.6)';
    ctx.fillRect(0, 84, 1280, 90);
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('PILIH GAYA HEWANMU', 640, 140);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Gaya mengubah kecepatan, kekuatan, jangkauan, dan jurus spesialmu.', 640, 168);

    this.drawFighterPanel(ctx, 0, 120, 'RANGGA  (P1)', this.selectP1, this.lockedP1, 'A/D + F');
    this.drawFighterPanel(ctx, 1, 700, 'KIRANA  (P2)', this.selectP2, this.lockedP2, '←/→ + K');

    if (this.lockedP1 && this.lockedP2) {
      const hover = SilatInput.hoverIn(490, 590, 300, 60);
      ctx.fillStyle = hover ? '#f2a541' : '#2f9e44';
      ctx.beginPath();
      ctx.roundRect(490, 590, 300, 60, 12);
      ctx.fill();
      ctx.strokeStyle = '#e8b23a';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText('BERTARUNG!', 640, 630);
    } else {
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText('Kunci pilihanmu, lalu tekan ENTER untuk bertarung.', 640, 624);
    }
  },

  drawFighterPanel(ctx, index, x0, label, selected, locked, keysHint) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x0 + 275, 220);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(keysHint, x0 + 275, 244);
    for (let i = 0; i < 3; i++) {
      const s = STYLES[STYLE_ORDER[i]];
      const x = x0 + i * 190;
      const y = 300;
      const isSel = i === selected;
      const isLock = locked && isSel;
      ctx.fillStyle = isSel ? 'rgba(20, 8, 4, 0.88)' : 'rgba(20, 8, 4, 0.6)';
      ctx.beginPath();
      ctx.roundRect(x, y, 170, 210, 12);
      ctx.fill();
      ctx.strokeStyle = isLock ? '#2f9e44' : isSel ? s.aura : 'rgba(232, 178, 58, 0.5)';
      ctx.lineWidth = isSel ? 4 : 2;
      ctx.stroke();
      // Lambang gaya.
      ctx.fillStyle = s.aura;
      ctx.beginPath();
      ctx.arc(x + 85, y + 52, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c0f08';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText(s.name[0], x + 85, y + 63);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(s.name, x + 85, y + 122);
      ctx.font = 'italic 14px system-ui, sans-serif';
      ctx.fillStyle = s.trim;
      ctx.fillText(s.epithet, x + 85, y + 140);
      // Bar stat.
      this.statBar(ctx, x + 20, y + 156, 130, 'CEPAT', s.speed / 6.0);
      this.statBar(ctx, x + 20, y + 172, 130, 'KUAT', s.power / 1.45);
      this.statBar(ctx, x + 20, y + 188, 130, 'JANGKAU', s.range / 1.6);
      if (isLock) {
        ctx.fillStyle = '#7ee081';
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.fillText('✓ TERKUNCI', x + 85, y + 206);
      }
    }
    // Jurus spesial gaya terpilih (dua baris, rata ke sisi panel).
    // Pita gelap di belakang teks supaya terbaca di atas kendang & sawah.
    ctx.fillStyle = 'rgba(20, 8, 4, 0.6)';
    ctx.fillRect(x0, 526, 550, 48);
    const s = STYLES[STYLE_ORDER[selected]];
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = index === 0 ? 'left' : 'right';
    const tx = index === 0 ? x0 + 8 : x0 + 542;
    ctx.fillText('Jurus: ' + s.special.name, tx, 544);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(s.special.desc, tx, 566);
    ctx.textAlign = 'center';
  },

  statBar(ctx, x, y, w, label, frac) {
    ctx.fillStyle = '#3d2b1f';
    ctx.fillRect(x, y, w, 7);
    ctx.fillStyle = '#f2a541';
    ctx.fillRect(x, y, w * clamp(frac, 0, 1), 7);
    ctx.fillStyle = 'rgba(255,233,176,0.8)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 3);
    ctx.textAlign = 'center';
  },

  drawVictory(ctx) {
    const w = this.winner;
    ctx.fillStyle = 'rgba(20, 8, 4, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillStyle = '#e8b23a';
    ctx.fillText('—  PEMENANG  —', 640, 190);
    ctx.font = 'bold 88px system-ui, sans-serif';
    const grad = ctx.createLinearGradient(0, 220, 0, 300);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(1, '#f2a541');
    ctx.fillStyle = grad;
    ctx.fillText(w.def.name, 640, 300);
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Gaya ' + w.style.name + '  •  ' + w.style.special.name, 640, 352);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(w.def.title + '  •  Skor ronde ' + w.wins + ' – ' + (w === this.fighters[0] ? this.fighters[1].wins : this.fighters[0].wins), 640, 392);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('Dua pendekar, satu pendopo — silat tetap hidup di setiap jurus.', 640, 436);
    const hover = SilatInput.hoverIn(490, 560, 300, 60);
    ctx.fillStyle = hover ? '#f2a541' : '#c0392b';
    ctx.beginPath();
    ctx.roundRect(490, 560, 300, 60, 12);
    ctx.fill();
    ctx.strokeStyle = '#e8b23a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('MAIN LAGI  (R)', 640, 600);
  },

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(20, 8, 4, 0.7)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('JEDA', 640, 330);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Tekan P untuk lanjut.', 640, 380);
    const hover = SilatInput.hoverIn(490, 430, 300, 56);
    ctx.fillStyle = hover ? '#f2a541' : '#c0392b';
    ctx.beginPath();
    ctx.roundRect(490, 430, 300, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('LANJUT', 640, 468);
  },
};
