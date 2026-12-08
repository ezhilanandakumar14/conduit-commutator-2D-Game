/**
 * ParticleSystem: Manages sparks, violet plasma pulses, steam, dust motes,
 * trailing shadow smoke, and shockwave rings with quality scaling.
 */
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.ambientMotes = [];
    this.quality = "high";
    this._initMotes();
  }

  setQuality(quality) {
    this.quality = quality || "high";
  }

  _densityFactor() {
    if (this.quality === "low") return 0.35;
    if (this.quality === "medium") return 0.68;
    return 1.0;
  }

  _initMotes() {
    this.ambientMotes = [];
    for (let i = 0; i < 42; i++) {
      this.ambientMotes.push({
        x: Math.random() * 1280,
        y: 60 + Math.random() * 540,
        vx: (Math.random() - 0.5) * 14,
        vy: -4 - Math.random() * 10,
        r: 1 + Math.random() * 2.2,
        alpha: 0.2 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  clearDynamic() {
    this.particles = [];
    this.rings = [];
  }

  emitSparks(x, y, count = 16, color = "#FF8C32", speed = 220) {
    const n = Math.max(2, Math.round(count * this._densityFactor()));
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        kind: "spark",
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0.28 + Math.random() * 0.34,
        maxLife: 0.62,
        size: 2 + Math.random() * 2.8,
        color,
        gravity: 480,
      });
    }
  }

  emitPlasma(x, y, count = 12, color = "#A56BDB") {
    const n = Math.max(2, Math.round(count * this._densityFactor()));
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.particles.push({
        kind: "plasma",
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 3 + Math.random() * 4,
        color,
        gravity: -40,
      });
    }
  }

  emitSteam(x, y, count = 3) {
    const n = Math.max(1, Math.round(count * this._densityFactor()));
    for (let i = 0; i < n; i++) {
      this.particles.push({
        kind: "smoke",
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: (Math.random() - 0.5) * 26,
        vy: -38 - Math.random() * 34,
        life: 0.9 + Math.random() * 0.6,
        maxLife: 1.5,
        size: 10 + Math.random() * 12,
        color: "rgba(184, 181, 172, 0.24)",
        gravity: -10,
      });
    }
  }

  emitShadowSmoke(x, y, count = 2) {
    const n = Math.max(1, Math.round(count * this._densityFactor()));
    for (let i = 0; i < n; i++) {
      this.particles.push({
        kind: "shadow",
        x: x + (Math.random() - 0.5) * 24,
        y: y - Math.random() * 70,
        vx: (Math.random() - 0.5) * 28,
        vy: -22 - Math.random() * 25,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 11 + Math.random() * 14,
        color: "rgba(22, 12, 20, 0.62)",
        rim: "rgba(165, 107, 219, 0.35)",
        gravity: -15,
      });
    }
  }

  emitRing(x, y, color = "#F5C451", maxRadius = 110) {
    this.rings.push({
      x,
      y,
      r: 14,
      maxRadius,
      life: 0.45,
      maxLife: 0.45,
      color,
    });
  }

  emitFloatingText(x, y, text, color = "#F5C451") {
    this.particles.push({
      kind: "text",
      x,
      y,
      vx: 0,
      vy: -56,
      life: 0.85,
      maxLife: 0.85,
      size: 18,
      text,
      color,
      gravity: 0,
    });
  }

  update(dt) {
    for (const m of this.ambientMotes) {
      m.phase += dt * 1.4;
      m.x += (m.vx + Math.sin(m.phase) * 8) * dt;
      m.y += m.vy * dt;
      if (m.y < 30) {
        m.y = 610;
        m.x = Math.random() * 1280;
      }
      if (m.x < 0) m.x = 1280;
      if (m.x > 1280) m.x = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "spark" && p.y > 562) {
        p.y = 562;
        p.vy *= -0.42;
        p.vx *= 0.72;
      }
      if (p.kind === "smoke" || p.kind === "shadow") {
        p.size += 12 * dt;
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.life -= dt;
      if (ring.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - ring.life / ring.maxLife;
      ring.r = 14 + (ring.maxRadius - 14) * prog;
    }
  }

  render(ctx, cameraX = 0) {
    // Floating dust motes (screen-wrapped so they span the whole scrolling level)
    const moteLimit = this.quality === "low" ? 12 : this.quality === "medium" ? 24 : this.ambientMotes.length;
    ctx.save();
    for (let i = 0; i < moteLimit; i++) {
      const m = this.ambientMotes[i];
      ctx.globalAlpha = m.alpha * (0.7 + 0.3 * Math.sin(m.phase));
      ctx.fillStyle = "#F5C451";
      ctx.beginPath();
      ctx.arc(cameraX + m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Shockwave rings
    for (const r of this.rings) {
      const a = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3.5 * a;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Active particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === "spark") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
        ctx.stroke();
        ctx.fillStyle = "#F4F0E8";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "plasma") {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = this.quality === "high" ? 12 : 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "shadow") {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.rim;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "text") {
        ctx.font = `900 ${p.size}px Segoe UI, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = "#141615";
        ctx.fillText(p.text, p.x + 1.5, p.y + 1.5);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
