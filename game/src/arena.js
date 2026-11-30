// SILAT DUEL — arena: pendopo saat senja emas di atas sawah berundak.
// Semua digambar prosedural di canvas; tanpa gambar luar.

'use strict';

const SilatArena = {
  fireflies: [],
  clouds: [],
  drums: [],

  init(seed) {
    const rng = makeRng(seed || 20261130);
    this.fireflies = [];
    for (let i = 0; i < 46; i++) {
      this.fireflies.push({
        x: rng() * ARENA.width,
        y: 300 + rng() * 280,
        r: 1 + rng() * 2.2,
        phase: rng() * Math.PI * 2,
        speed: 0.4 + rng() * 0.9,
      });
    }
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      this.clouds.push({
        x: rng() * ARENA.width,
        y: 40 + rng() * 130,
        w: 120 + rng() * 180,
        speed: 4 + rng() * 9,
      });
    }
    // Kendang di kiri-kanan panggung.
    this.drums = [
      { x: 96, y: ARENA.groundY, flip: 1 },
      { x: 1184, y: ARENA.groundY, flip: -1 },
    ];
  },

  draw(ctx, t, timeScale) {
    const W = ARENA.width;
    const H = ARENA.height;
    const g = ARENA.groundY;

    // Langit senja.
    const sky = ctx.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.45, PALETTE.skyMid);
    sky.addColorStop(0.8, PALETTE.skyLow);
    sky.addColorStop(1, '#f7c95c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 560);

    // Matahari rendah.
    const sunX = 640;
    const sunY = 330;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 243, 196, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 217, 122, 0.55)');
    glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = PALETTE.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Awan bergerak pelan.
    ctx.fillStyle = 'rgba(255, 214, 170, 0.5)';
    for (const c of this.clouds) {
      const cx = ((c.x + t * c.speed) % (W + 260)) - 130;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, c.w * 0.5, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + c.w * 0.22, c.y + 8, c.w * 0.32, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - c.w * 0.22, c.y + 9, c.w * 0.3, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gunung berlapis (paralaks statis).
    this.ridge(ctx, PALETTE.mountainFar, 430, [0, 150, 320, 480, 640, 820, 1000, 1150, 1280], [120, 70, 130, 80, 140, 75, 125, 85, 110]);
    this.ridge(ctx, PALETTE.mountainNear, 480, [0, 180, 380, 600, 780, 980, 1140, 1280], [90, 140, 80, 130, 85, 135, 80, 95]);

    // Sawah berundak.
    const terraces = [
      { y: 500, h: 34, c: PALETTE.terrace[0] },
      { y: 528, h: 34, c: PALETTE.terrace[1] },
      { y: 556, h: 30, c: PALETTE.terrace[2] },
      { y: 580, h: 26, c: PALETTE.terrace[3] },
    ];
    for (const tr of terraces) {
      ctx.fillStyle = tr.c;
      ctx.fillRect(0, tr.y, W, tr.h);
      ctx.fillStyle = 'rgba(255, 240, 190, 0.25)';
      ctx.fillRect(0, tr.y, W, 3);
      // Garis padi.
      ctx.strokeStyle = 'rgba(20, 60, 25, 0.35)';
      ctx.lineWidth = 1;
      for (let x = 20; x < W; x += 46) {
        ctx.beginPath();
        ctx.moveTo(x, tr.y + 8);
        ctx.lineTo(x + 6, tr.y + tr.h - 4);
        ctx.stroke();
      }
    }

    // Lantai kayu pendopo.
    ctx.fillStyle = PALETTE.floorDark;
    ctx.fillRect(0, g, W, H - g);
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, g, W, 10);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, g + 10);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    // Tikar tengah.
    ctx.fillStyle = PALETTE.mat;
    ctx.fillRect(330, g + 16, 620, 88);
    ctx.strokeStyle = PALETTE.matDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(330, g + 16, 620, 88);
    ctx.strokeStyle = 'rgba(120, 85, 40, 0.5)';
    ctx.lineWidth = 1;
    for (let y = g + 30; y < g + 100; y += 14) {
      ctx.beginPath();
      ctx.moveTo(334, y);
      ctx.lineTo(946, y);
      ctx.stroke();
    }

    // Tiang pendopo + atap joglo di tepi atas.
    this.pillar(ctx, 60, 0, 560);
    this.pillar(ctx, 1220, 0, 560);
    this.roof(ctx);

    // Kendang di sisi panggung.
    for (const d of this.drums) this.drum(ctx, d.x, d.y, d.flip, t);

    // Kunang-kunang.
    for (const f of this.fireflies) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * f.speed + f.phase));
      const fx = f.x + Math.sin(t * 0.5 + f.phase) * 14;
      const fy = f.y + Math.cos(t * 0.7 + f.phase * 2) * 8;
      ctx.fillStyle = `rgba(255, 240, 150, ${0.75 * tw})`;
      ctx.beginPath();
      ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
      ctx.fill();
      if (tw > 0.7) {
        ctx.fillStyle = `rgba(255, 240, 150, ${0.25 * tw})`;
        ctx.beginPath();
        ctx.arc(fx, fy, f.r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  ridge(ctx, color, baseY, xs, hs) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY + 40);
    for (let i = 0; i < xs.length; i++) {
      ctx.lineTo(xs[i], baseY - hs[i]);
    }
    ctx.lineTo(ARENA.width, baseY + 40);
    ctx.closePath();
    ctx.fill();
  },

  pillar(ctx, x, y0, y1) {
    ctx.fillStyle = PALETTE.pillar;
    ctx.fillRect(x - 14, y0, 28, y1 - y0);
    ctx.fillStyle = '#5d3617';
    ctx.fillRect(x - 20, y0, 40, 16);
    ctx.fillRect(x - 20, y1 - 14, 40, 14);
    ctx.fillStyle = PALETTE.roofTrim;
    ctx.fillRect(x - 14, y0 + 60, 28, 6);
    ctx.fillRect(x - 14, y0 + 180, 28, 6);
  },

  roof(ctx) {
    // Atap joglo: dua tingkat di atas layar.
    ctx.fillStyle = PALETTE.roof;
    ctx.beginPath();
    ctx.moveTo(360, 0);
    ctx.lineTo(920, 0);
    ctx.lineTo(860, 44);
    ctx.lineTo(420, 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a83a28';
    ctx.beginPath();
    ctx.moveTo(480, 44);
    ctx.lineTo(800, 44);
    ctx.lineTo(760, 78);
    ctx.lineTo(520, 78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.roofTrim;
    ctx.fillRect(420, 40, 440, 5);
    ctx.fillRect(520, 74, 240, 4);
    // Hiasan ujung atap.
    ctx.fillStyle = PALETTE.roofTrim;
    ctx.beginPath();
    ctx.moveTo(360, 0);
    ctx.lineTo(330, 26);
    ctx.lineTo(360, 30);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(920, 0);
    ctx.lineTo(950, 26);
    ctx.lineTo(920, 30);
    ctx.closePath();
    ctx.fill();
  },

  drum(ctx, x, y, flip, t) {
    // Kendang miring di atas penyangga kayu.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip, 1);
    ctx.strokeStyle = '#4a2d16';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-22, -52);
    ctx.moveTo(34, 0);
    ctx.lineTo(22, -52);
    ctx.stroke();
    ctx.rotate(-0.22);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -62, 40, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d5a8';
    ctx.beginPath();
    ctx.ellipse(-38, -54, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(38, -70, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d3617';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 14, -78);
      ctx.lineTo(i * 14, -46);
      ctx.stroke();
    }
    ctx.restore();
  },
};
