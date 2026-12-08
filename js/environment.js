/**
 * BackgroundManager: Renders scrolling 2.5D layered substation environments with
 * parallax depth, rotating turbines, animated conduits, flickering lamps,
 * volumetric light rays, steam vents, and metallic relay trenches.
 */
class BackgroundManager {
  constructor() {
    this.images = {
      menu: this._loadImg("assets/backgrounds/main-menu/substation_bg.png"),
      level1: this._loadImg("assets/backgrounds/relay-chamber/chamber_far.png"),
      level2: this._loadImg("assets/backgrounds/shadow-substation/substation_far.png"),
    };
    this.time = 0;
    this.quality = "high";
    this.steamTimer = 0;
    this.sparkTimer = 0;
  }

  _loadImg(src) {
    const img = new Image();
    img.src = src;
    return img;
  }

  setQuality(q) {
    this.quality = q || "high";
  }

  update(dt, particles, mode = "menu", cameraX = 0) {
    this.time += dt;
    this.steamTimer += dt;
    this.sparkTimer += dt;

    if (particles && this.steamTimer > 0.25) {
      this.steamTimer = 0;
      const vx = cameraX + 160 + Math.random() * 960;
      particles.emitSteam(vx, 558, 1);
    }

    if (particles && this.sparkTimer > (mode === "level2" ? 0.85 : 1.4)) {
      this.sparkTimer = 0;
      const sx = cameraX + 120 + Math.random() * 1040;
      const sy = 95 + Math.random() * 120;
      particles.emitSparks(sx, sy, 6, Math.random() < 0.5 ? "#FF8C32" : "#F5C451", 140);
    }
  }

  renderMenuBackground(ctx) {
    const camX = Math.sin(this.time * 0.35) * 14;
    const camY = Math.cos(this.time * 0.25) * 6;
    ctx.fillStyle = "#202321";
    ctx.fillRect(0, 0, 1280, 720);

    const img = this.images.menu;
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, camX - 24, camY - 14, 1328, 748);
    }

    if (this.quality !== "low") {
      ctx.save();
      const pulse = 0.14 + 0.06 * Math.sin(this.time * 2.2);
      const beam = ctx.createLinearGradient(760, 0, 920, 680);
      beam.addColorStop(0, `rgba(245, 196, 81, ${pulse})`);
      beam.addColorStop(1, "rgba(245, 196, 81, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(730 + camX * 0.6, 0);
      ctx.lineTo(860 + camX * 0.6, 0);
      ctx.lineTo(1080 + camX * 0.4, 720);
      ctx.lineTo(660 + camX * 0.4, 720);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    this._drawConduitPulse(ctx, 180 + camX * 0.8, 220, 560 + camX * 0.8, 250, "#A56BDB", 3);
  }

  renderLevelFarAndMid(ctx, levelNum, cameraX, worldWidth, switchesActivatedRatio) {
    const isL2 = levelNum === 2;

    ctx.fillStyle = isL2 ? "#161418" : "#202321";
    ctx.fillRect(0, 0, 1280, 720);

    const bgImg = isL2 ? this.images.level2 : this.images.level1;
    if (bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = isL2 ? 0.5 : 0.58;
      const tileW = 1352;
      const shift = (cameraX * 0.28) % tileW;
      ctx.drawImage(bgImg, -shift, -18, tileW, 620);
      ctx.drawImage(bgImg, tileW - shift, -18, tileW, 620);
      ctx.restore();
    }

    ctx.fillStyle = isL2 ? "rgba(20, 14, 24, 0.56)" : "rgba(24, 23, 20, 0.46)";
    ctx.fillRect(0, 0, 1280, 580);

    const midScroll = cameraX * 0.55;
    const span = 640;
    const firstBlock = Math.floor((midScroll - 200) / span);
    const lastBlock = Math.ceil((midScroll + 1480) / span);

    for (let b = firstBlock; b <= lastBlock; b++) {
      const bx = b * span - midScroll;
      this._drawGear(ctx, bx + 150, 230, 56, 12, this.time * 0.45, isL2 ? "#352932" : "#3a3129", "#985B36");
      this._drawGear(ctx, bx + 225, 276, 34, 9, -this.time * 0.72, isL2 ? "#352932" : "#3a3129", "#985B36");
      this._drawTransformerTower(ctx, bx + 420, 180, 110, 382, isL2, switchesActivatedRatio);

      const flicker = Math.sin(this.time * (6.5 + (b % 3))) > -0.82 ? 1 : 0.3;
      this._drawOverheadLamp(ctx, bx + 300, 84, isL2 ? "#A56BDB" : "#F5C451", flicker);
    }
  }

  renderWorldForeground(ctx, levelNum, cameraX, worldWidth, platforms, switchesActivatedRatio) {
    const isL2 = levelNum === 2;

    ctx.save();
    ctx.strokeStyle = "#985B36";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.lineTo(worldWidth, 88);
    ctx.stroke();

    if (switchesActivatedRatio > 0) {
      ctx.strokeStyle = switchesActivatedRatio >= 1 ? "#3CD070" : "#F5C451";
      ctx.lineWidth = 4;
      ctx.setLineDash([22, 16]);
      ctx.lineDashOffset = -this.time * 140;
      ctx.beginPath();
      ctx.moveTo(0, 88);
      ctx.lineTo(worldWidth, 88);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    this._drawRelayFloor(ctx, isL2, cameraX, worldWidth, switchesActivatedRatio);

    for (const p of platforms) {
      if (p.isGround) continue;
      this._drawCatwalk(ctx, p.x, p.y, p.w, p.h, isL2);
    }
  }

  _drawGear(ctx, cx, cy, radius, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const innerR = radius * 0.82;
    for (let i = 0; i < teeth; i++) {
      const a1 = (i / teeth) * Math.PI * 2;
      const a2 = a1 + (Math.PI / teeth) * 0.45;
      const a3 = a1 + (Math.PI / teeth);
      const a4 = a1 + (Math.PI / teeth) * 1.45;
      if (i === 0) ctx.moveTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      else ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
      ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = "#1a1c1b";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawTransformerTower(ctx, x, y, w, h, isL2, powerRatio) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, "#1c1e1d");
    grad.addColorStop(0.5, isL2 ? "#2f2832" : "#322b26");
    grad.addColorStop(1, "#161817");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#985B36";
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    for (let cy = y + 36; cy < y + h - 40; cy += 22) {
      ctx.fillStyle = "#985B36";
      ctx.fillRect(x + 12, cy, w - 24, 9);
      ctx.fillStyle = powerRatio >= 1 ? "#3CD070" : isL2 ? "#A56BDB" : "#FF8C32";
      ctx.globalAlpha = 0.25 + powerRatio * 0.5 + 0.18 * Math.sin(this.time * 3 + cy * 0.1);
      ctx.fillRect(x + 18, cy + 2, w - 36, 4);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _drawOverheadLamp(ctx, x, y, color, intensity) {
    ctx.save();
    ctx.fillStyle = "#985B36";
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 18);
    ctx.lineTo(x + 24, y + 18);
    ctx.lineTo(x + 14, y);
    ctx.lineTo(x - 14, y);
    ctx.closePath();
    ctx.fill();

    if (this.quality !== "low") {
      const cone = ctx.createLinearGradient(x, y + 18, x, 560);
      cone.addColorStop(0, `rgba(245, 196, 81, ${0.18 * intensity})`);
      cone.addColorStop(1, "rgba(245, 196, 81, 0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(x - 22, y + 18);
      ctx.lineTo(x + 22, y + 18);
      ctx.lineTo(x + 155, 560);
      ctx.lineTo(x - 155, 560);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = color;
    ctx.globalAlpha = intensity;
    ctx.beginPath();
    ctx.ellipse(x, y + 19, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawConduitPulse(ctx, x1, y1, x2, y2, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = 0.65;
    ctx.setLineDash([20, 26]);
    ctx.lineDashOffset = -this.time * 120;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  _drawRelayFloor(ctx, isL2, cameraX, worldWidth, powerRatio) {
    const floorY = 562;
    ctx.save();

    const deckGrad = ctx.createLinearGradient(0, floorY, 0, 720);
    deckGrad.addColorStop(0, isL2 ? "#2d2830" : "#34322e");
    deckGrad.addColorStop(0.22, "#202321");
    deckGrad.addColorStop(1, "#111312");
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, floorY, worldWidth, 720 - floorY);

    ctx.strokeStyle = "rgba(184, 181, 172, 0.16)";
    ctx.lineWidth = 1.5;
    const startX = Math.max(0, Math.floor(cameraX / 64) * 64);
    const endX = Math.min(worldWidth, cameraX + 1344);
    for (let x = startX; x <= endX; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, floorY);
      ctx.lineTo(x - 18, 720);
      ctx.stroke();
    }

    const trenchY = floorY + 26;
    ctx.fillStyle = "#121413";
    ctx.fillRect(0, trenchY, worldWidth, 18);
    ctx.strokeStyle = "#985B36";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, trenchY, worldWidth, 18);

    ctx.strokeStyle = powerRatio >= 1 ? "#3CD070" : isL2 ? "#A56BDB" : "#FF8C32";
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 18]);
    ctx.lineDashOffset = -this.time * (90 + powerRatio * 100);
    ctx.beginPath();
    ctx.moveTo(0, trenchY + 9);
    ctx.lineTo(worldWidth, trenchY + 9);
    ctx.stroke();

    ctx.fillStyle = "#985B36";
    ctx.fillRect(0, floorY, worldWidth, 7);
    ctx.fillStyle = "#F5C451";
    ctx.globalAlpha = 0.7;
    ctx.fillRect(0, floorY + 1, worldWidth, 2);
    ctx.restore();
  }

  _drawCatwalk(ctx, x, y, w, h, isL2) {
    ctx.save();
    ctx.fillStyle = "#262827";
    ctx.fillRect(x + 14, y + h, 10, 562 - (y + h));
    ctx.fillRect(x + w - 24, y + h, 10, 562 - (y + h));

    ctx.strokeStyle = "#985B36";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 28);
    ctx.lineTo(x + w - 4, y - 28);
    for (let rx = x + 8; rx < x + w; rx += 56) {
      ctx.moveTo(rx, y);
      ctx.lineTo(rx, y - 28);
    }
    ctx.stroke();

    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, isL2 ? "#463d4a" : "#4b4741");
    g.addColorStop(1, "#1e2120");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#B8B5AC";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = "#FF8C32";
    ctx.fillRect(x, y, w, 3);
    ctx.restore();
  }
}
