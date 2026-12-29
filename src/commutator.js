/**
 * A rotating electrical commutator with segmented copper rotor,
 * flippable brush contact alignment, and electrical connection state.
 */
export class Commutator {
  constructor({
    x,
    y,
    radius = 26,
    segments = 8,
    speed = 1.6,
    alignment = "horizontal",
    requiredAlignment = "horizontal",
    label = "CM",
  }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.segments = segments;
    this.speed = speed;
    this.label = label;

    // Brush alignment: "horizontal" (0 rad) or "vertical" (PI/2 rad)
    this.alignment = alignment;
    this.requiredAlignment = requiredAlignment;
    this.brushBaseAngle = alignment === "horizontal" ? 0 : Math.PI / 2;

    this.angle = 0;
    this.currentSpeed = speed;
    this.brushContact = true;
    this.interactRadius = radius + 34;
    this.isPlayerNear = false;
    this.sparkTimer = 0;
  }

  get isConnected() {
    return this.alignment === this.requiredAlignment && this.brushContact;
  }

  update(dt, player, input) {
    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    this.isPlayerNear = dist <= this.interactRadius;

    const clickedSelf =
      input.pointer.justClicked &&
      Math.hypot(input.pointer.x - this.x, input.pointer.y - this.y) <= this.radius + 10;

    if (
      (this.isPlayerNear && (input.wasKeyJustPressed("KeyE") || input.wasKeyJustPressed("Space"))) ||
      (this.isPlayerNear && clickedSelf)
    ) {
      this.flip();
    }

    // Smoothly interpolate rotor speed based on alignment
    const targetSpeed = this.alignment === this.requiredAlignment ? this.speed : this.speed * 0.35;
    this.currentSpeed += (targetSpeed - this.currentSpeed) * Math.min(1, dt * 6);
    this.angle += this.currentSpeed * dt;

    // Smoothly animate brush assembly toward target alignment angle
    const targetBrushAngle = this.alignment === "horizontal" ? 0 : Math.PI / 2;
    this.brushBaseAngle += (targetBrushAngle - this.brushBaseAngle) * Math.min(1, dt * 14);

    // Check if the rotating copper segments are currently under the brush contacts
    const step = (Math.PI * 2) / this.segments;
    const gap = 0.14;
    const localAngle =
      (((this.brushBaseAngle - this.angle) % (Math.PI * 2)) + Math.PI * 2) %
      (Math.PI * 2);
    const segAngle = localAngle % step;
    this.brushContact = segAngle >= gap && segAngle <= step - gap;

    if (this.sparkTimer > 0) {
      this.sparkTimer = Math.max(0, this.sparkTimer - dt);
    }
  }

  flip() {
    this.alignment = this.alignment === "horizontal" ? "vertical" : "horizontal";
    this.sparkTimer = 0.25;
  }

  render(ctx) {
    const connected = this.isConnected;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle mounting plate shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.arc(0, 4, this.radius + 8, 0, Math.PI * 2);
    ctx.fill();

    // Base housing ring
    ctx.fillStyle = "#111827";
    ctx.strokeStyle = this.isPlayerNear
      ? "#38bdf8"
      : connected
      ? "#22c55e"
      : "#f59e0b";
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

      ctx.fillStyle = connected
        ? i % 2 === 0
          ? "#d97706"
          : "#f59e0b"
        : i % 2 === 0
        ? "#334155"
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

    // Status core LED
    ctx.fillStyle = connected ? "#22c55e" : "#ef4444";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Flippable spring-loaded brush contacts (2 opposing brushes)
    for (const offset of [0, Math.PI]) {
      ctx.save();
      ctx.rotate(this.brushBaseAngle + offset);

      // Brush holder
      ctx.fillStyle = "#334155";
      ctx.fillRect(this.radius + 1, -6, 12, 12);
      ctx.strokeStyle = connected ? "#38bdf8" : "#64748b";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(this.radius + 1, -6, 12, 12);

      // Carbon brush tip
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(this.radius - 2, -4, 5, 8);

      // Contact spark glow when connected or flipping
      if (connected || this.sparkTimer > 0) {
        const sparkAlpha = this.sparkTimer > 0 ? 0.95 : 0.6;
        ctx.fillStyle = connected
          ? `rgba(56, 189, 248, ${sparkAlpha})`
          : `rgba(245, 158, 11, ${sparkAlpha})`;
        ctx.beginPath();
        ctx.arc(this.radius - 1, 0, this.sparkTimer > 0 ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // Interaction prompt when player is nearby
    if (this.isPlayerNear) {
      ctx.fillStyle = "rgba(13, 17, 23, 0.88)";
      ctx.fillRect(-34, -this.radius - 28, 68, 18);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1;
      ctx.strokeRect(-34, -this.radius - 28, 68, 18);

      ctx.fillStyle = "#e6edf3";
      ctx.font = "600 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("[E] FLIP", 0, -this.radius - 19);
    }

    ctx.restore();
  }
}
