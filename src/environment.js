/**
 * Manages the substation environment: floor, platforms, relay trenches,
 * plasma conduits, electrical wires, and solid obstacles.
 */
export class SubstationEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    // Elevated steel/concrete platforms
    this.platforms = [
      { x: 64, y: 72, w: 180, h: 110, label: "SEC-A" },
      { x: 716, y: 72, w: 180, h: 110, label: "SEC-B" },
      { x: 370, y: 205, w: 220, h: 130, label: "CORE" },
      { x: 64, y: 368, w: 180, h: 108, label: "SEC-C" },
      { x: 716, y: 368, w: 180, h: 108, label: "SEC-D" },
    ];

    // Recessed relay trenches
    this.trenches = [
      { x: 244, y: 110, w: 472, h: 30, orientation: "horizontal", active: true },
      { x: 244, y: 406, w: 472, h: 30, orientation: "horizontal", active: true },
      { x: 138, y: 182, w: 30, h: 186, orientation: "vertical", active: false },
      { x: 792, y: 182, w: 30, h: 186, orientation: "vertical", active: true },
    ];

    // Glowing plasma conduits
    this.plasmaConduits = [
      { x1: 244, y1: 125, x2: 716, y2: 125, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)" },
      { x1: 244, y1: 421, x2: 716, y2: 421, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)" },
      { x1: 807, y1: 182, x2: 807, y2: 368, color: "#e879f9", glow: "rgba(232, 121, 249, 0.35)" },
      { x1: 153, y1: 182, x2: 153, y2: 368, color: "#f59e0b", glow: "rgba(245, 158, 11, 0.3)" },
    ];

    // Curved electrical wire bundles
    this.wires = [
      { x1: 110, y1: 182, cx: 190, cy: 230, x2: 370, y2: 240, color: "#f59e0b" },
      { x1: 122, y1: 182, cx: 200, cy: 242, x2: 370, y2: 252, color: "#ef4444" },
      { x1: 850, y1: 182, cx: 760, cy: 230, x2: 590, y2: 240, color: "#38bdf8" },
      { x1: 838, y1: 182, cx: 750, cy: 244, x2: 590, y2: 254, color: "#64748b" },
      { x1: 120, y1: 368, cx: 210, cy: 320, x2: 370, y2: 300, color: "#22c55e" },
      { x1: 840, y1: 368, cx: 750, cy: 320, x2: 590, y2: 300, color: "#f59e0b" },
    ];

    // Solid obstacles (AABB) that block player movement
    this.baseObstacles = [
      { x: 96, y: 94, w: 68, h: 48, type: "transformer" },
      { x: 796, y: 94, w: 68, h: 48, type: "transformer" },
      { x: 96, y: 396, w: 68, h: 48, type: "breaker" },
      { x: 796, y: 396, w: 68, h: 48, type: "breaker" },
      { x: 452, y: 244, w: 56, h: 52, type: "core_pylon" },
      { x: 300, y: 248, w: 32, h: 44, type: "capacitor" },
      { x: 628, y: 248, w: 32, h: 44, type: "capacitor" },
    ];

    // Additional obstacles for Level 2 split lanes
    this.level2Obstacles = [
      { x: 390, y: 150, w: 34, h: 44, type: "capacitor" },
      { x: 536, y: 346, w: 34, h: 44, type: "capacitor" },
      { x: 185, y: 248, w: 48, h: 44, type: "breaker" },
      { x: 727, y: 248, w: 48, h: 44, type: "breaker" },
    ];

    this.obstacles = [...this.baseObstacles];
  }

  setLevel(level) {
    this.obstacles =
      level >= 2
        ? [...this.baseObstacles, ...this.level2Obstacles]
        : [...this.baseObstacles];
  }

  render(ctx, elapsedTime, commutators = []) {
    const cm1 = commutators[0]?.isConnected ?? false;
    const cm2 = commutators[1]?.isConnected ?? cm1;
    const cm3 = commutators[2]?.isConnected ?? cm1;
    const allConnected =
      commutators.length > 0 && commutators.every((c) => c.isConnected);

    // Map each commutator to its lane's plasma conduits:
    // [0]: top horizontal, [1]: bottom horizontal, [2]: right vertical, [3]: left vertical
    const conduitStates =
      commutators.length === 2
        ? [cm1, cm2, cm2, cm1]
        : [cm1 && cm2, cm3, cm2, cm1];

    this.renderFloor(ctx);
    this.renderPlatforms(ctx);
    this.renderTrenches(ctx);
    this.renderWires(ctx, elapsedTime, allConnected);
    this.renderPlasmaConduits(ctx, elapsedTime, conduitStates);
    this.renderObstacles(ctx, elapsedTime, allConnected);
  }

  renderFloor(ctx) {
    ctx.fillStyle = "#0b0f17";
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle concrete tile grid
    ctx.strokeStyle = "#141b28";
    ctx.lineWidth = 1;
    const tileSize = 48;
    for (let x = 0; x <= this.width; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y <= this.height; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // Perimeter safety border
    ctx.strokeStyle = "#263044";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
  }

  renderPlatforms(ctx) {
    for (const p of this.platforms) {
      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(p.x + 4, p.y + 6, p.w, p.h);

      // Platform deck
      ctx.fillStyle = "#18202f";
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Steel grate pattern
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      for (let gx = p.x + 12; gx < p.x + p.w; gx += 12) {
        ctx.beginPath();
        ctx.moveTo(gx, p.y + 4);
        ctx.lineTo(gx, p.y + p.h - 4);
        ctx.stroke();
      }

      // Beveled border
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      // Sector label
      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      ctx.font = "600 11px monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(p.label, p.x + p.w - 8, p.y + p.h - 6);
    }
  }

  renderTrenches(ctx) {
    for (const t of this.trenches) {
      ctx.fillStyle = "#06080d";
      ctx.fillRect(t.x, t.y, t.w, t.h);

      ctx.strokeStyle = "#263044";
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x, t.y, t.w, t.h);

      // Grate cross-bars
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 2;
      const step = 22;
      if (t.orientation === "horizontal") {
        for (let gx = t.x + step; gx < t.x + t.w; gx += step) {
          ctx.beginPath();
          ctx.moveTo(gx, t.y + 2);
          ctx.lineTo(gx, t.y + t.h - 2);
          ctx.stroke();
        }
      } else {
        for (let gy = t.y + step; gy < t.y + t.h; gy += step) {
          ctx.beginPath();
          ctx.moveTo(t.x + 2, gy);
          ctx.lineTo(t.x + t.w - 2, gy);
          ctx.stroke();
        }
      }
    }
  }

  renderWires(ctx, elapsedTime, allConnected = false) {
    for (const w of this.wires) {
      // Wire shadow
      ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1 + 3);
      ctx.quadraticCurveTo(w.cx, w.cy + 3, w.x2, w.y2 + 3);
      ctx.stroke();

      // Insulated wire
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.quadraticCurveTo(w.cx, w.cy, w.x2, w.y2);
      ctx.stroke();

      // Traveling DC current glint when energized
      if (allConnected) {
        const t = (elapsedTime * 0.65) % 1;
        const inv = 1 - t;
        const px = inv * inv * w.x1 + 2 * inv * t * w.cx + t * t * w.x2;
        const py = inv * inv * w.y1 + 2 * inv * t * w.cy + t * t * w.y2;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  renderPlasmaConduits(ctx, elapsedTime, conduitStates = []) {
    const pulse = 0.7 + 0.3 * Math.sin(elapsedTime * 4);

    this.plasmaConduits.forEach((c, idx) => {
      const isPowered = conduitStates[idx] ?? true;

      ctx.save();
      if (isPowered) {
        // Outer plasma glow
        ctx.strokeStyle = c.glow;
        ctx.lineWidth = 12 * pulse;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.lineTo(c.x2, c.y2);
        ctx.stroke();

        // Core plasma stream
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.lineTo(c.x2, c.y2);
        ctx.stroke();

        // Direct Current (DC) directional flow particles
        const dx = c.x2 - c.x1;
        const dy = c.y2 - c.y1;
        const len = Math.hypot(dx, dy);
        const spacing = 36;
        const count = Math.floor(len / spacing);
        const offset = (elapsedTime * 90) % spacing;

        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < count; i++) {
          const d = (i * spacing + offset) % len;
          const t = d / len;
          const px = c.x1 + dx * t;
          const py = c.y1 + dy * t;
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Unpowered / disconnected conduit
        ctx.strokeStyle = "rgba(71, 85, 105, 0.45)";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.lineTo(c.x2, c.y2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // End-cap couplings
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = isPowered ? "#94a3b8" : "#475569";
      ctx.lineWidth = 1.5;
      for (const [ex, ey] of [
        [c.x1, c.y1],
        [c.x2, c.y2],
      ]) {
        ctx.beginPath();
        ctx.arc(ex, ey, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  renderObstacles(ctx, elapsedTime, allConnected = false) {
    const blink = Math.sin(elapsedTime * 3.5) > 0;

    for (const o of this.obstacles) {
      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(o.x + 4, o.y + 5, o.w, o.h);

      // Main housing
      ctx.fillStyle = o.type === "core_pylon" ? "#1e293b" : "#151c28";
      ctx.fillRect(o.x, o.y, o.w, o.h);

      // Border
      ctx.strokeStyle = o.type === "core_pylon" ? "#38bdf8" : "#475569";
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x, o.y, o.w, o.h);

      // Cooling fins / detail
      ctx.strokeStyle = "#293548";
      ctx.lineWidth = 2;
      for (let fx = o.x + 8; fx < o.x + o.w - 6; fx += 8) {
        ctx.beginPath();
        ctx.moveTo(fx, o.y + 6);
        ctx.lineTo(fx, o.y + o.h - 12);
        ctx.stroke();
      }

      // Hazard stripe along bottom
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(o.x + 2, o.y + o.h - 6, o.w - 4, 4);

      // Status LED
      ctx.fillStyle = blink ? "#22c55e" : "#15803d";
      ctx.beginPath();
      ctx.arc(o.x + o.w - 8, o.y + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
