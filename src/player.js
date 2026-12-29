/**
 * Represents the player character in the substation.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.speed = 220; // pixels per second
    this.angle = 0; // facing direction in radians
  }

  update(dt, input, bounds) {
    let dx = 0;
    let dy = 0;

    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) dy -= 1;
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) dy += 1;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) dx -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
      this.x += dx * this.speed * dt;
      this.y += dy * this.speed * dt;
      this.angle = Math.atan2(dy, dx);
    }

    // Clamp player within the substation floor bounds
    const pad = this.radius + 8;
    this.x = Math.max(pad, Math.min(bounds.width - pad, this.x));
    this.y = Math.max(pad, Math.min(bounds.height - pad, this.y));
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 6, this.radius * 0.95, this.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.angle);

    // Outer suit / shoulders
    ctx.fillStyle = "#2b3a4a";
    ctx.strokeStyle = "#58a6ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet
    ctx.fillStyle = "#e6edf3";
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Glowing visor facing forward (+X in local space)
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(this.radius * 0.32, 0, this.radius * 0.32, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();

    ctx.restore();
  }
}
