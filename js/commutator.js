/**
 * Interactive Substation Entities:
 * EnergyCell, ElectricalSwitch, MainControlPanel, ElectricalBarrier, ShadowHazard
 */

class EnergyCell {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.collected = false;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.phase += dt * 4.2;
  }

  collidesPlayer(px, py, sliding) {
    if (this.collected) return false;
    const topY = sliding ? py - 56 : py - 114;
    const botY = py;
    const cy = this.y + Math.sin(this.phase) * 5;
    return Math.abs(px - this.x) < 42 && botY >= cy - 32 && topY <= cy + 32;
  }

  render(ctx) {
    if (this.collected) return;
    const cy = this.y + Math.sin(this.phase) * 5;
    ctx.save();
    ctx.translate(this.x, cy);

    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    aura.addColorStop(0, "rgba(245, 196, 81, 0.55)");
    aura.addColorStop(0.6, "rgba(255, 140, 50, 0.2)");
    aura.addColorStop(1, "rgba(255, 140, 50, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#262927";
    ctx.strokeStyle = "#F5C451";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-11, -18, 22, 36, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FF8C32";
    ctx.fillRect(-6, -11, 12, 22);
    ctx.fillStyle = "#F4F0E8";
    ctx.fillRect(-3, -8, 4, 16);

    ctx.fillStyle = "#985B36";
    ctx.fillRect(-8, -21, 16, 4);
    ctx.fillRect(-8, 17, 16, 4);

    ctx.restore();
  }
}

class ElectricalSwitch {
  constructor(id, x, y, cableEndX) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.cableEndX = cableEndX;
    this.activated = false;
    this.leverAnim = 0;
    this.pulsePhase = 0;
  }

  activate() {
    if (this.activated) return false;
    this.activated = true;
    return true;
  }

  isPlayerNear(px, py) {
    return Math.abs(px - this.x) <= 105 && Math.abs(py - this.y) <= 115;
  }

  update(dt) {
    this.pulsePhase += dt * 6;
    if (this.activated && this.leverAnim < 1) {
      this.leverAnim = Math.min(1, this.leverAnim + dt * 6.5);
    }
  }

  render(ctx, playerNear) {
    ctx.save();

    // Connected copper/plasma cable running from switch box up to busbar & onward
    ctx.strokeStyle = "#2E2B28";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y - 78);
    ctx.lineTo(this.x, 88);
    ctx.lineTo(this.cableEndX, 88);
    ctx.stroke();

    if (this.activated) {
      ctx.strokeStyle = "#F5C451";
      ctx.lineWidth = 3.5;
      ctx.setLineDash([18, 14]);
      ctx.lineDashOffset = -this.pulsePhase * 28;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y - 78);
      ctx.lineTo(this.x, 88);
      ctx.lineTo(this.cableEndX, 88);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.translate(this.x, this.y);
    ctx.fillStyle = "#242725";
    ctx.strokeStyle = this.activated ? "#3CD070" : "#985B36";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-24, -84, 48, 84, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#171918";
    ctx.fillRect(-16, -74, 32, 46);

    ctx.fillStyle = this.activated ? "#3CD070" : "#FF5232";
    ctx.shadowColor = this.activated ? "#3CD070" : "#FF5232";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, -64, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    const angle = -0.65 + this.leverAnim * 1.3;
    ctx.save();
    ctx.translate(0, -42);
    ctx.rotate(angle);
    ctx.strokeStyle = "#B8B5AC";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(26, 0);
    ctx.stroke();
    ctx.fillStyle = this.activated ? "#F5C451" : "#FF8C32";
    ctx.beginPath();
    ctx.arc(26, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = this.activated ? "#3CD070" : "#F5C451";
    ctx.font = "bold 10px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(this.activated ? "ONLINE" : "SWITCH", 0, -14);

    if (!this.activated && playerNear) {
      const bob = Math.sin(this.pulsePhase) * 3;
      ctx.fillStyle = "rgba(20, 23, 21, 0.92)";
      ctx.strokeStyle = "#F5C451";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-86, -124 + bob, 172, 28, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F5C451";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("PRESS E TO ACTIVATE", 0, -106 + bob);
    }

    ctx.restore();
  }
}

class MainControlPanel {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.rotorAngle = 0;
    this.activated = false;
    this.pulse = 0;
  }

  isPlayerNear(px, py) {
    return Math.abs(px - this.x) <= 130 && Math.abs(py - this.y) <= 140;
  }

  update(dt, ready) {
    this.pulse += dt * 4.5;
    const speed = this.activated ? 4.2 : ready ? 2.2 : 0.35;
    this.rotorAngle = (this.rotorAngle + speed * dt) % (Math.PI * 2);
  }

  render(ctx, ready, missingText, playerNear) {
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = "#202321";
    ctx.strokeStyle = this.activated || ready ? "#3CD070" : "#985B36";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-64, -158, 128, 158, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#985B36";
    ctx.fillRect(-72, -134, 8, 110);
    ctx.fillRect(64, -134, 8, 110);

    ctx.save();
    ctx.translate(0, -102);
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fillStyle = "#151716";
    ctx.fill();
    ctx.strokeStyle = ready ? "#F5C451" : "#985B36";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.rotate(this.rotorAngle);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = i % 2 === 0 ? (ready ? "#3CD070" : "#FF8C32") : "#A56BDB";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 30, -0.32, 0.32);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#B8B5AC";
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#121514";
    ctx.fillRect(-46, -50, 92, 34);
    ctx.strokeStyle = "#B8B5AC";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-46, -50, 92, 34);

    ctx.fillStyle = ready ? "#3CD070" : "#F5C451";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(this.activated ? "POWER ONLINE" : ready ? "READY TO ENGAGE" : "MAIN PANEL", 0, -29);

    if (!this.activated && (playerNear || ready)) {
      const bob = Math.sin(this.pulse) * 3;
      const msg = ready ? "PRESS E TO RESTORE POWER!" : missingText;
      const bw = Math.max(196, msg.length * 7.6 + 24);
      ctx.fillStyle = "rgba(20, 23, 21, 0.94)";
      ctx.strokeStyle = ready ? "#3CD070" : "#FF8C32";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-bw / 2, -198 + bob, bw, 30, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ready ? "#3CD070" : "#F5C451";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText(msg, 0, -179 + bob);
    }

    ctx.restore();
  }
}

class ElectricalBarrier {
  constructor(type, x, floorY = 562, opts = {}) {
    this.type = type; // "floor" | "overhead" | "moving"
    this.x = x;
    this.baseX = x;
    this.y = floorY;
    this.width = opts.width || (type === "overhead" ? 86 : 52);
    this.minX = opts.minX || x - 110;
    this.maxX = opts.maxX || x + 110;
    this.speed = opts.speed || 115;
    this.dir = 1;
    this.phase = Math.random() * Math.PI * 2;
    this.hitCooldown = 0;
  }

  update(dt) {
    this.phase += dt * 10;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    if (this.type === "moving") {
      this.x += this.speed * this.dir * dt;
      if (this.x >= this.maxX) {
        this.x = this.maxX;
        this.dir = -1;
      } else if (this.x <= this.minX) {
        this.x = this.minX;
        this.dir = 1;
      }
    }
  }

  collidesPlayer(px, py, sliding) {
    if (this.hitCooldown > 0) return false;
    const pLeft = px - 15;
    const pRight = px + 15;
    const pTop = sliding ? py - 46 : py - 106;
    const pBot = py - 2;

    if (this.type === "floor") {
      const bLeft = this.x - this.width * 0.42;
      const bRight = this.x + this.width * 0.42;
      const bTop = this.y - 44;
      const bBot = this.y;
      return pRight > bLeft && pLeft < bRight && pBot > bTop && pTop < bBot;
    }

    if (this.type === "overhead") {
      const bLeft = this.x - this.width * 0.44;
      const bRight = this.x + this.width * 0.44;
      const bTop = this.y - 220;
      const bBot = this.y - 68;
      return pRight > bLeft && pLeft < bRight && pBot > bTop && pTop < bBot;
    }

    const d = Math.hypot(px - this.x, (pTop + pBot) * 0.5 - (this.y - 54));
    return d < 28;
  }

  render(ctx) {
    ctx.save();
    if (this.type === "floor") {
      ctx.fillStyle = "#542D32";
      ctx.strokeStyle = "#FF8C32";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(this.x - this.width / 2, this.y - 22, this.width, 22, 4);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#F5C451";
      ctx.lineWidth = 2.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        const ax = this.x + i * 14;
        ctx.moveTo(ax, this.y - 22);
        ctx.lineTo(ax + Math.sin(this.phase + i) * 7, this.y - 34);
        ctx.lineTo(ax - Math.cos(this.phase + i) * 6, this.y - 46);
        ctx.stroke();
      }

      ctx.fillStyle = "#F5C451";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("JUMP", this.x, this.y - 52);
    } else if (this.type === "overhead") {
      ctx.fillStyle = "#2b242a";
      ctx.fillRect(this.x - 8, 88, 16, this.y - 68 - 88);

      ctx.fillStyle = "#542D32";
      ctx.strokeStyle = "#A56BDB";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(this.x - this.width / 2, this.y - 122, this.width, 54, 6);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#A56BDB";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.x - this.width / 2 + 8, this.y - 95);
      ctx.lineTo(this.x + this.width / 2 - 8, this.y - 95 + Math.sin(this.phase) * 4);
      ctx.stroke();

      ctx.fillStyle = "#E2C6FF";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SLIDE", this.x, this.y - 130);
    } else {
      ctx.strokeStyle = "rgba(152, 91, 54, 0.45)";
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(this.minX, this.y - 54);
      ctx.lineTo(this.maxX, this.y - 54);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(this.x, this.y - 54);
      ctx.shadowColor = "#A56BDB";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#542D32";
      ctx.strokeStyle = "#A56BDB";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(this.phase);
      ctx.strokeStyle = "#FF8C32";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.moveTo(0, -13);
      ctx.lineTo(0, 13);
      ctx.stroke();
    }
    ctx.restore();
  }
}

class ShadowHazard {
  constructor(delaySeconds = 3.0) {
    this.delay = delaySeconds;
    this.history = [];
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.facing = 1;
    this.state = "run";
    this.sliding = false;
    this.animTime = 0;
    this.smokeTimer = 0;
    this.hitCooldown = 0;
  }

  reset() {
    this.history = [];
    this.active = false;
    this.hitCooldown = 0;
  }

  record(t, x, y, facing, state, sliding) {
    this.history.push({ t, x, y, facing, state, sliding });
    const cutoff = t - (this.delay + 2.5);
    while (this.history.length > 2 && this.history[1].t < cutoff) {
      this.history.shift();
    }
  }

  update(dt, currentTime, particles) {
    this.animTime += dt;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);

    const targetT = currentTime - this.delay;
    if (targetT < 0 || this.history.length < 2) {
      this.active = false;
      return;
    }

    let prev = this.history[0];
    let next = this.history[this.history.length - 1];
    for (let i = 0; i < this.history.length - 1; i++) {
      if (this.history[i].t <= targetT && this.history[i + 1].t >= targetT) {
        prev = this.history[i];
        next = this.history[i + 1];
        break;
      }
    }

    const span = Math.max(0.0001, next.t - prev.t);
    const alpha = Math.max(0, Math.min(1, (targetT - prev.t) / span));
    this.x = prev.x + (next.x - prev.x) * alpha;
    this.y = prev.y + (next.y - prev.y) * alpha;
    this.facing = next.facing;
    this.state = next.state;
    this.sliding = next.sliding;
    this.active = true;

    this.smokeTimer += dt;
    if (particles && this.smokeTimer > 0.06) {
      this.smokeTimer = 0;
      particles.emitShadowSmoke(this.x, this.y, 1);
    }
  }

  distanceTo(px, py) {
    if (!this.active) return 9999;
    return Math.hypot(px - this.x, py - this.y);
  }

  collidesPlayer(px, py, currentTime) {
    if (!this.active || currentTime < 4.0 || this.hitCooldown > 0) return false;
    return Math.abs(px - this.x) < 28 && Math.abs(py - this.y) < 62;
  }

  render(ctx, charId, currentTime) {
    if (!this.active) return;

    const trailTarget = currentTime - this.delay;
    ctx.save();
    ctx.strokeStyle = "rgba(165, 107, 219, 0.36)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    let started = false;
    for (const s of this.history) {
      if (s.t >= trailTarget - 0.9 && s.t <= trailTarget) {
        if (!started) {
          ctx.moveTo(s.x, s.y - 44);
          started = true;
        } else {
          ctx.lineTo(s.x, s.y - 44);
        }
      }
    }
    ctx.stroke();

    const aura = ctx.createRadialGradient(this.x, this.y - 68, 6, this.x, this.y - 68, 56);
    aura.addColorStop(0, "rgba(84, 45, 50, 0.58)");
    aura.addColorStop(0.6, "rgba(20, 12, 22, 0.45)");
    aura.addColorStop(1, "rgba(20, 12, 22, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(this.x, this.y - 68, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    CharacterRenderer.draw(ctx, charId, this.x, this.y, {
      state: this.state,
      animTime: this.animTime,
      facing: this.facing,
      scale: 0.98,
      ghostMode: true,
    });
  }
}
