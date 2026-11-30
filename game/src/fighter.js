// SILAT DUEL — petarung: fisika, serangan, jurus gaya hewan, dan gambar vektor.
// Digambar prosedural: ikat kepala, selempang, sarung, dan pose silat.

'use strict';

const GRAVITY = 0.9;
const JUMP_VEL = -15.5;

class Fighter {
  constructor(index, def, styleId) {
    this.index = index;
    this.def = def;
    this.style = STYLES[styleId];
    this.styleId = styleId;
    this.x = def.homeX;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = index === 0 ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.wins = 0;
    this.state = 'idle'; // idle | walk | jump | attack | block | hit | ko | special
    this.stateT = 0;
    this.attackKind = null;
    this.attackHasHit = false;
    this.specialPhase = null;
    this.specialHasHit = false;
    this.swipeCount = 0;
    this.onGround = true;
    this.hitFlash = 0;
    this.walkPhase = 0;
    this.dead = false;
  }

  reset(x) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attackKind = null;
    this.specialPhase = null;
    this.dead = false;
    this.hitFlash = 0;
  }

  setStyle(styleId) {
    this.styleId = styleId;
    this.style = STYLES[styleId];
  }

  get speed() {
    return this.style.speed;
  }

  get busy() {
    return (
      this.state === 'attack' ||
      this.state === 'hit' ||
      this.state === 'ko' ||
      this.state === 'special'
    );
  }

  startAttack(kind) {
    if (this.busy || !this.onGround) return false;
    this.state = 'attack';
    this.stateT = 0;
    this.attackKind = kind;
    this.attackHasHit = false;
    this.vx = 0;
    return true;
  }

  startSpecial() {
    if (this.busy || this.meter < 100) return false;
    this.meter = 0;
    this.state = 'special';
    this.stateT = 0;
    this.specialHasHit = false;
    this.swipeCount = 0;
    SilatAudio.whoosh();
    if (this.styleId === 'elang') {
      this.specialPhase = 'rise';
      this.vy = -15;
      this.vx = this.facing * 4;
      this.onGround = false;
    } else if (this.styleId === 'harimau') {
      this.specialPhase = 'dash';
      this.vx = this.facing * 11;
    } else {
      this.specialPhase = 'strike';
      this.vx = this.facing * 3;
    }
    return true;
  }

  takeHit(damage, knock, attacker) {
    if (this.dead) return 0;
    const blocking =
      this.state === 'block' && this.facing === -attacker.facing;
    let dealt = damage;
    if (blocking) {
      dealt = Math.max(1, Math.round(damage * 0.2));
      this.vx = attacker.facing * knock * 0.25;
      SilatAudio.tick();
    } else {
      this.hp -= dealt;
      this.vx = attacker.facing * knock;
      this.state = 'hit';
      this.stateT = 0;
      SilatAudio.thump(damage >= 14);
    }
    this.meter = clamp(this.meter + 8, 0, 100);
    this.hitFlash = 0.14;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.state = 'ko';
      this.stateT = 0;
      this.vx = attacker.facing * 4;
    }
    return dealt;
  }

  gainMeter(amount) {
    this.meter = clamp(this.meter + amount, 0, 100);
  }

  update(dt, keys, other) {
    this.stateT += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.dead) {
      this.vx *= 0.86;
      this.x += this.vx * dt * 60;
      this.x = clamp(this.x, ARENA.leftWall, ARENA.rightWall);
      return;
    }

    // Arah hadap selalu ke lawan.
    this.facing = other.x >= this.x ? 1 : -1;

    if (this.state === 'hit' && this.stateT > 0.28) {
      this.state = 'idle';
      this.stateT = 0;
    }

    if (this.state === 'special') {
      this.updateSpecial(dt, other);
    } else if (this.state === 'attack') {
      this.updateAttack(dt, other);
    } else if (!this.busy) {
      // Gerakan bebas.
      let move = 0;
      if (keys.left) move -= 1;
      if (keys.right) move += 1;
      if (move !== 0) {
        this.x += move * this.speed * dt * 60;
        this.state = 'walk';
        this.walkPhase += dt * 11;
      } else if (this.state !== 'block') {
        this.state = 'idle';
      }
      if (keys.block && this.onGround) {
        this.state = 'block';
        this.vx = 0;
      } else if (this.state === 'block') {
        this.state = 'idle';
      }
      if (keys.jump && this.onGround) {
        this.vy = JUMP_VEL;
        this.onGround = false;
        this.state = 'jump';
      }
      if (keys.light) this.startAttack('light');
      else if (keys.heavy) this.startAttack('heavy');
      else if (keys.special) this.startSpecial();
    }

    // Fisika vertikal.
    if (!this.onGround) {
      this.vy += GRAVITY * dt * 60;
      this.y += this.vy * dt * 60;
      if (this.y >= ARENA.groundY) {
        this.y = ARENA.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.state = 'idle';
        if (this.state === 'special' && this.styleId === 'elang') {
          this.state = 'idle';
          this.stateT = 0;
          this.specialPhase = null;
        }
      }
    }

    // Gesekan dan batas arena.
    this.vx *= 0.82;
    this.x += this.vx * dt * 60;
    this.x = clamp(this.x, ARENA.leftWall, ARENA.rightWall);

    // Jaga jarak minimal antar petarung.
    const gap = 46;
    if (Math.abs(this.x - other.x) < gap && this.y === other.y) {
      const push = (gap - Math.abs(this.x - other.x)) / 2;
      if (this.x < other.x) this.x -= push;
      else this.x += push;
      this.x = clamp(this.x, ARENA.leftWall, ARENA.rightWall);
    }
  }

  updateAttack(dt, other) {
    const move = MOVES[this.attackKind];
    const total = move.startup + move.active + move.recover;
    const inActive =
      this.stateT >= move.startup && this.stateT <= move.startup + move.active;
    if (inActive && !this.attackHasHit) {
      const reach = move.reach * this.style.range;
      const dist = Math.abs(other.x - this.x);
      const facingRight = (other.x - this.x) * this.facing > 0;
      if (dist <= reach + 30 && facingRight && Math.abs(other.y - this.y) < 120) {
        const dmg = Math.round(move.damage * this.style.power);
        const dealt = other.takeHit(dmg, move.knock, this);
        if (dealt > 0) {
          this.gainMeter(move.meter);
          this.attackHasHit = true;
        }
      }
    }
    if (this.stateT >= total) {
      this.state = 'idle';
      this.stateT = 0;
      this.attackKind = null;
    }
  }

  updateSpecial(dt, other) {
    const spec = this.style.special;
    if (this.styleId === 'harimau') {
      // Terjangan cakar: 3 sapuan saat melaju.
      const swipes = [0.08, 0.2, 0.32];
      if (this.swipeCount < swipes.length && this.stateT >= swipes[this.swipeCount]) {
        this.swipeCount++;
        const dist = Math.abs(other.x - this.x);
        if (dist <= spec.reach + 30 && !other.dead) {
          const dealt = other.takeHit(Math.round(8 * this.style.power), 6, this);
          if (dealt > 0) this.gainMeter(6);
        }
      }
      if (this.stateT > 0.45) {
        this.state = 'idle';
        this.stateT = 0;
        this.specialPhase = null;
        this.vx = 0;
      }
    } else if (this.styleId === 'elang') {
      if (this.specialPhase === 'rise' && this.vy > -2) {
        this.specialPhase = 'dive';
        this.vy = 9;
        this.vx = this.facing * 8;
        SilatAudio.whoosh();
      }
      if (this.specialPhase === 'dive' && !this.specialHasHit) {
        const dist = Math.abs(other.x - this.x);
        if (dist <= spec.reach && Math.abs(other.y - this.y) < 170) {
          const dealt = other.takeHit(Math.round(spec.damage * this.style.power), 10, this);
          if (dealt > 0) {
            this.specialHasHit = true;
            this.gainMeter(10);
          }
        }
      }
      if (this.onGround && this.specialPhase === 'dive') {
        this.state = 'idle';
        this.stateT = 0;
        this.specialPhase = null;
      }
      if (this.stateT > 1.6) {
        this.state = 'idle';
        this.stateT = 0;
        this.specialPhase = null;
      }
    } else {
      // Ular: sambaran lurus jarak jauh.
      if (!this.specialHasHit && this.stateT >= 0.14) {
        const dist = Math.abs(other.x - this.x);
        const facingRight = (other.x - this.x) * this.facing > 0;
        if (dist <= spec.reach + 30 && facingRight) {
          const dealt = other.takeHit(Math.round(spec.damage * this.style.power), 7, this);
          if (dealt > 0) this.gainMeter(8);
        }
        this.specialHasHit = true;
      }
      if (this.stateT > 0.5) {
        this.state = 'idle';
        this.stateT = 0;
        this.specialPhase = null;
        this.vx = 0;
      }
    }
  }

  // ---------- Gambar ----------

  draw(ctx, t) {
    ctx.save();
    // Bayangan.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(this.x, ARENA.groundY + 8, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aura gaya.
    const auraR = 86 + Math.sin(t * 3 + this.index * 2) * 5;
    const aura = ctx.createRadialGradient(this.x, this.y - 100, 10, this.x, this.y - 100, auraR);
    aura.addColorStop(0, this.style.auraSoft);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(this.x, this.y - 100, auraR, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    if (this.state === 'ko') {
      this.drawKO(ctx, t);
      ctx.restore();
      return;
    }

    const pose = this.computePose(t);
    this.drawBody(ctx, pose, t);
    ctx.restore();
  }

  computePose(t) {
    // Sudut dalam radian; 0 = lurus ke bawah untuk kaki, ke depan untuk lengan.
    const p = {
      lean: 0.08,
      bob: Math.sin(t * 2.2 + this.index * 1.7) * 2,
      hipY: -96,
      shoulderY: -150,
      headY: -172,
      legFrontHip: 0.12,
      legFrontKnee: 0.15,
      legBackHip: -0.14,
      legBackKnee: 0.2,
      armFrontSh: -1.1,
      armFrontEl: -1.5,
      armBackSh: -0.7,
      armBackEl: -1.9,
      armFrontReach: 0, // 0..1 pukulan ke depan
      legFrontKick: 0, // 0..1 tendangan ke depan
    };
    if (this.state === 'walk') {
      const s = Math.sin(this.walkPhase);
      p.legFrontHip = s * 0.55;
      p.legBackHip = -s * 0.55;
      p.legFrontKnee = Math.max(0.1, -s * 0.5);
      p.legBackKnee = Math.max(0.1, s * 0.5);
      p.bob = Math.abs(Math.cos(this.walkPhase)) * -3;
      p.lean = 0.16;
    } else if (this.state === 'jump' || !this.onGround) {
      p.legFrontHip = -0.7;
      p.legFrontKnee = 1.1;
      p.legBackHip = 0.5;
      p.legBackKnee = 1.3;
      p.armFrontSh = -2.4;
      p.armBackSh = -2.0;
    } else if (this.state === 'block') {
      p.armFrontSh = -0.4;
      p.armFrontEl = -2.4;
      p.armBackSh = -0.2;
      p.armBackEl = -2.5;
      p.lean = -0.06;
      p.hipY = -90;
      p.shoulderY = -144;
    } else if (this.state === 'hit') {
      p.lean = -0.35;
      p.armFrontSh = -2.6;
      p.armBackSh = -2.8;
      p.headY = -176;
    } else if (this.state === 'attack') {
      const move = MOVES[this.attackKind];
      const prog = clamp(this.stateT / (move.startup + move.active), 0, 1);
      if (this.attackKind === 'light') {
        p.armFrontReach = prog < 0.5 ? prog * 2 : 2 - prog * 2;
        p.armFrontSh = -1.5;
        p.armFrontEl = -0.15;
        p.lean = 0.22;
      } else {
        // Tendangan berat: kaki depan lurus ke depan.
        p.legFrontKick = prog < 0.4 ? prog / 0.4 : 1 - (prog - 0.4) / 0.6;
        p.lean = -0.12;
        p.armBackSh = -2.2;
      }
    } else if (this.state === 'special') {
      if (this.styleId === 'harimau') {
        p.lean = 0.3;
        p.armFrontSh = -1.9;
        p.armFrontEl = -0.4;
        p.armBackSh = -1.7;
        p.armBackEl = -0.5;
        p.legFrontHip = 0.5;
        p.legBackHip = -0.5;
      } else if (this.styleId === 'elang') {
        if (this.specialPhase === 'rise') {
          p.legFrontHip = -0.8;
          p.legFrontKnee = 1.2;
          p.legBackHip = 0.4;
          p.legBackKnee = 1.4;
          p.armFrontSh = -2.6;
          p.armBackSh = -2.4;
        } else {
          // Menyelam: badan miring, kaki tendang ke bawah-depan.
          p.lean = 0.55;
          p.legFrontKick = 1;
          p.legFrontHip = -0.4;
          p.armFrontSh = -2.8;
          p.armBackSh = 0.6;
        }
      } else {
        // Ular: sambaran — lengan depan lurus panjang, badan merunduk.
        p.armFrontReach = 1;
        p.armFrontSh = -1.57;
        p.armFrontEl = -0.05;
        p.lean = 0.3;
        p.hipY = -90;
      }
    }
    return p;
  }

  limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  drawBody(ctx, p, t) {
    const skin = this.hitFlash > 0 ? '#ffffff' : this.def.skin;
    const skinDark = this.def.skinDark;
    const sash = this.def.sash;
    const sashDark = this.def.sashDark;
    const pants = this.def.pants;
    const trim = this.style.trim;

    const hipX = 0;
    const hipY = p.hipY + p.bob;
    const shX = p.lean * 60;
    const shY = p.shoulderY + p.bob;

    // Kaki belakang.
    const bk1 = this.seg(hipX, hipY, p.legBackHip, 46);
    const bk2 = this.seg(bk1.x, bk1.y, p.legBackHip + p.legBackKnee, 44);
    this.limb(ctx, hipX, hipY, bk1.x, bk1.y, 13, pants);
    this.limb(ctx, bk1.x, bk1.y, bk2.x, bk2.y, 11, pants);
    // Kaki depan (tendang atau pijak).
    let fk1, fk2;
    if (p.legFrontKick > 0) {
      const ang = lerp(p.legFrontHip, -1.45, p.legFrontKick);
      fk1 = this.seg(hipX, hipY, ang, 48);
      fk2 = { x: fk1.x + Math.cos(ang) * 46, y: fk1.y + Math.sin(ang) * 46 };
    } else {
      fk1 = this.seg(hipX, hipY, p.legFrontHip, 46);
      fk2 = this.seg(fk1.x, fk1.y, p.legFrontHip + p.legFrontKnee, 44);
    }
    this.limb(ctx, hipX, hipY, fk1.x, fk1.y, 13, pants);
    this.limb(ctx, fk1.x, fk1.y, fk2.x, fk2.y, 11, skinDark);
    // Telapak kaki.
    ctx.fillStyle = skinDark;
    ctx.beginPath();
    ctx.ellipse(bk2.x + 4, bk2.y, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(fk2.x + 4, fk2.y, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sarung (kain pinggang sampai lutut).
    ctx.fillStyle = sashDark;
    ctx.beginPath();
    ctx.moveTo(hipX - 16, hipY - 8);
    ctx.lineTo(hipX + 16, hipY - 8);
    ctx.lineTo(hipX + 20, hipY + 42);
    ctx.lineTo(hipX - 20, hipY + 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hipX - 18, hipY + 34);
    ctx.lineTo(hipX + 18, hipY + 34);
    ctx.stroke();

    // Badan (torso) + selempang diagonal.
    this.limb(ctx, hipX, hipY, shX, shY, 30, sash);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hipX - 8, hipY - 6);
    ctx.lineTo(shX + 10, shY + 12);
    ctx.stroke();
    // Ikat pinggang emas.
    ctx.fillStyle = this.def.headband;
    ctx.fillRect(hipX - 17, hipY - 12, 34, 7);

    // Lengan belakang.
    const bb1 = this.seg(shX, shY, p.armBackSh, 34);
    const bb2 = this.seg(bb1.x, bb1.y, p.armBackSh + p.armBackEl, 30);
    this.limb(ctx, shX, shY, bb1.x, bb1.y, 11, skinDark);
    this.limb(ctx, bb1.x, bb1.y, bb2.x, bb2.y, 10, skinDark);

    // Lengan depan (pukulan bisa memanjang).
    let fb1, fb2;
    if (p.armFrontReach > 0) {
      const reach = lerp(34, 66, p.armFrontReach);
      fb1 = this.seg(shX, shY, p.armFrontSh, reach);
      fb2 = { x: fb1.x + Math.cos(p.armFrontSh) * 30, y: fb1.y + Math.sin(p.armFrontSh) * 30 };
    } else {
      fb1 = this.seg(shX, shY, p.armFrontSh, 34);
      fb2 = this.seg(fb1.x, fb1.y, p.armFrontSh + p.armFrontEl, 30);
    }
    this.limb(ctx, shX, shY, fb1.x, fb1.y, 11, skin);
    this.limb(ctx, fb1.x, fb1.y, fb2.x, fb2.y, 10, skin);
    // Kepalan.
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(fb2.x, fb2.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skinDark;
    ctx.beginPath();
    ctx.arc(bb2.x, bb2.y, 7, 0, Math.PI * 2);
    ctx.fill();

    // Cakar harimau saat jurus.
    if (this.state === 'special' && this.styleId === 'harimau') {
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.95)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const cx = fb2.x + 12 + i * 4;
        const cy = fb2.y - 14 + i * 12;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy - 10);
        ctx.quadraticCurveTo(cx + 6, cy, cx - 14, cy + 12);
        ctx.stroke();
      }
    }
    // Lidah ular saat jurus.
    if (this.state === 'special' && this.styleId === 'ular') {
      ctx.strokeStyle = this.style.aura;
      ctx.lineWidth = 4;
      const tx = fb2.x + 52;
      ctx.beginPath();
      ctx.moveTo(fb2.x, fb2.y);
      ctx.quadraticCurveTo(fb2.x + 26, fb2.y - 8, tx, fb2.y);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx, fb2.y);
      ctx.lineTo(tx + 16, fb2.y - 7);
      ctx.moveTo(tx, fb2.y);
      ctx.lineTo(tx + 16, fb2.y + 7);
      ctx.stroke();
    }

    // Kepala + ikat kepala.
    const hx = shX + p.lean * 26;
    const hy = p.headY + p.bob;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(hx, hy, 16, 0, Math.PI * 2);
    ctx.fill();
    // Ikat kepala: pita + simpul + ekor berkibar.
    ctx.fillStyle = this.def.headband;
    ctx.fillRect(hx - 16, hy - 8, 32, 7);
    ctx.beginPath();
    ctx.arc(hx - 14, hy - 5, 5, 0, Math.PI * 2);
    ctx.fill();
    const flutter = Math.sin(t * 6 + this.index) * 5;
    ctx.strokeStyle = this.def.headband;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy - 4);
    ctx.quadraticCurveTo(hx - 28, hy + 2 + flutter, hx - 38, hy + 10 + flutter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy - 2);
    ctx.quadraticCurveTo(hx - 26, hy + 8 - flutter, hx - 34, hy + 18 - flutter);
    ctx.stroke();
    // Mata.
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.arc(hx + 7, hy - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Alis tebal ala pendekar.
    ctx.strokeStyle = '#1c0f08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 7);
    ctx.lineTo(hx + 12, hy - 6);
    ctx.stroke();
  }

  // Segmen anggota badan dari sudut (0 = ke bawah, negatif = ke depan).
  seg(x, y, angle, len) {
    return {
      x: x + Math.sin(angle) * len,
      y: y + Math.cos(angle) * len,
    };
  }

  drawKO(ctx, t) {
    // Terbaring di lantai.
    ctx.rotate(-Math.PI / 2 + 0.06);
    const p = {
      lean: 0, bob: 0, hipY: -96, shoulderY: -150, headY: -172,
      legFrontHip: 0.15, legFrontKnee: 0.3, legBackHip: -0.2, legBackKnee: 0.5,
      armFrontSh: -2.2, armFrontEl: -0.6, armBackSh: -2.6, armBackEl: -0.4,
      armFrontReach: 0, legFrontKick: 0,
    };
    ctx.translate(0, -14);
    this.drawBody(ctx, p, t);
  }
}
