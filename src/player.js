/**
 * Represents the player character in the substation with movement controls
 * and procedural walk/idle animations.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.walkSpeed = 200; // pixels per second
    this.sprintSpeed = 310;
    this.angle = 0; // facing direction in radians

    // Animation state
    this.isMoving = false;
    this.isSprinting = false;
    this.walkCycle = 0;
    this.idleTime = 0;
  }

  update(dt, input, bounds) {
    let dx = 0;
    let dy = 0;

    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) dy -= 1;
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) dy += 1;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) dx -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) dx += 1;

    this.isMoving = dx !== 0 || dy !== 0;
    this.isSprinting =
      this.isMoving &&
      (input.isKeyDown("ShiftLeft") || input.isKeyDown("ShiftRight"));

    if (this.isMoving) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;

      const speed = this.isSprinting ? this.sprintSpeed : this.walkSpeed;
      this.x += dx * speed * dt;
      this.y += dy * speed * dt;

      // Smoothly rotate toward movement direction
      const targetAngle = Math.atan2(dy, dx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 14);

      // Advance walk cycle
      const cycleSpeed = this.isSprinting ? 16 : 10;
      this.walkCycle += dt * cycleSpeed;
    } else {
      this.idleTime += dt;
      // Ease walk cycle back to neutral
      this.walkCycle = 0;
    }

    // Clamp player within the substation floor bounds
    const pad = this.radius + 8;
    this.x = Math.max(pad, Math.min(bounds.width - pad, this.x));
    this.y = Math.max(pad, Math.min(bounds.height - pad, this.y));
  }

  render(ctx) {
    const stride = this.isMoving ? Math.sin(this.walkCycle) : 0;
    const bob = this.isMoving
      ? Math.abs(Math.cos(this.walkCycle)) * 1.8
      : Math.sin(this.idleTime * 2.5) * 0.8;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 7, this.radius * 0.95, this.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.angle);

    // Animated feet/boots (visible during stride)
    const footOffset = stride * 7;
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;

    // Left foot
    ctx.beginPath();
    ctx.ellipse(footOffset, -8, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right foot
    ctx.beginPath();
    ctx.ellipse(-footOffset, 8, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Slight body bob
    ctx.translate(0, -bob * 0.4);

    // Animated shoulders / arms
    const armSwing = stride * 4;
    ctx.fillStyle = "#2b3a4a";
    ctx.strokeStyle = this.isSprinting ? "#7dd3fc" : "#58a6ff";
    ctx.lineWidth = 2;

    // Left arm
    ctx.beginPath();
    ctx.arc(armSwing, -this.radius * 0.78, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right arm
    ctx.beginPath();
    ctx.arc(-armSwing, this.radius * 0.78, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Torso
    ctx.fillStyle = "#2b3a4a";
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet
    ctx.fillStyle = "#e6edf3";
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.58, 0, Math.PI * 2);
    ctx.fill();

    // Glowing visor facing forward (+X in local space)
    ctx.fillStyle = this.isSprinting ? "#7dd3fc" : "#38bdf8";
    ctx.beginPath();
    ctx.arc(
      this.radius * 0.28,
      0,
      this.radius * 0.3,
      -Math.PI * 0.45,
      Math.PI * 0.45
    );
    ctx.fill();

    ctx.restore();
  }
}
