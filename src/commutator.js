/**
 * A rotating electrical commutator with segmented copper rotor,
 * spring-loaded brush contacts, and player interaction.
 */
export class Commutator {
  constructor({ x, y, radius = 26, segments = 8, speed = 1.6, active = true, label = "CM" }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.segments = segments;
    this.baseSpeed = speed;
    this.direction = 1; // 1 = CW, -1 = CCW
    this.active = active;
    this.label = label;

    this.angle = 0;
    this.interactRadius = radius + 34;
    this.isPlayerNear = false;
    this.sparkTimer = 0;

    // Brush contact angles (left & right)
    this.brushAngles = [0, Math.PI];
  }

  update(dt, player, input) {
    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    this.isPlayerNear = dist <= this.interactRadius;

    // Check interaction: E / Space when near, or clicking directly on the commutator
    const clickedSelf =
      input.pointer.justClicked &&
      Math.hypot(input.pointer.x - this.x, input.pointer.y - this.y) <= this.radius + 10;

    if (
      (this.isPlayerNear && (input.wasKeyJustPressed("KeyE") || input.wasKeyJustPressed("Space"))) ||
      (this.isPlayerNear && clickedSelf)
    ) {
      this.toggle();
    }

    if (this.active) {
      this.angle += this.baseSpeed * this.direction * dt;
    }

    if (this.sparkTimer > 0) {
      this.sparkTimer = Math.max(0, this.sparkTimer - dt);
    }
  }

  toggle() {
    if (!this.active) {
      this.active = true;
    } else {
      this.direction *= -1;
    }
    this.sparkTimer = 0.25;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle mounting plate shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.arc(0, 4, this.radius + 8, 0, Math.PI * 2);
    ctx.fill();

    // Base housing ring
    ctx.fillStyle = "#111827";
    ctx.strokeStyle = this.isPlayerNear ? "#38bdf8" : "#334155";
    ctx.lineWidth = this.isPlayerNear ? 2.5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating segmented commutator ring
    ctx.save();
    ctx.rotate(this.angle);

    const step = (Math.PI * 2) / this.segments;
    const gap = 0.08;
    for (let i = 0; i < this.segments; i++) {
      const start = i * step + gap;
      const end = (i + 1) * step - gap;

      ctx.beginPath();
      ctx.arc(0, 0, this.radius, start, end);
      ctx.arc(0, 0, this.radius * 0.48, end, start, true);
      ctx.closePath();

      // Alternate copper/energized segment shading
      ctx.fillStyle = this.active
        ? i % 2 === 0
          ? "#d97706"
          : "#f59e0b"
        : "#475569";
      ctx.fill();

      ctx.strokeStyle = "#0b0f17";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Center shaft
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Direction indicator notch on shaft
    ctx.fillStyle = this.active ? (this.direction > 0 ? "#38bdf8" : "#e879f9") : "#64748b";
    ctx.beginPath();
    ctx.arc(this.radius * 0.18, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Spring-loaded brush contacts
    for (const bAngle of this.brushAngles) {
      ctx.save();
      ctx.rotate(bAngle);

      // Brush holder
      ctx.fillStyle = "#334155";
      ctx.fillRect(this.radius + 1, -6, 12, 12);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(this.radius + 1, -6, 12, 12);

      // Carbon brush tip touching the commutator
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(this.radius - 2, -4, 5, 8);

      // Contact spark glow
      if (this.active) {
        const sparkAlpha = this.sparkTimer > 0 ? 0.95 : 0.45;
        ctx.fillStyle =
          this.direction > 0
            ? `rgba(56, 189, 248, ${sparkAlpha})`
            : `rgba(232, 121, 249, ${sparkAlpha})`;
        ctx.beginPath();
        ctx.arc(this.radius - 1, 0, this.sparkTimer > 0 ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // Interaction prompt when player is nearby
    if (this.isPlayerNear) {
      ctx.fillStyle = "rgba(13, 17, 23, 0.85)";
      ctx.fillRect(-38, -this.radius - 28, 76, 18);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1;
      ctx.strokeRect(-38, -this.radius - 28, 76, 18);

      ctx.fillStyle = "#e6edf3";
      ctx.font = "600 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("[E] REVERSE", 0, -this.radius - 19);
    }

    ctx.restore();
  }
}
