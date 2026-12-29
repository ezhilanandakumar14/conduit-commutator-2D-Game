/**
 * Represents the player character in the substation with smooth keyboard
 * and mouse movement controls, plus procedural animations.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    this.radius = 16;
    this.walkSpeed = 215; // pixels per second
    this.sprintSpeed = 325;
    this.acceleration = 15; // responsiveness
    this.angle = 0; // facing direction in radians

    // Mouse click/drag movement target
    this.moveTarget = null;

    // Animation state
    this.isMoving = false;
    this.isSprinting = false;
    this.walkCycle = 0;
    this.idleTime = 0;
  }

  update(dt, input, bounds, obstacles = []) {
    const pad = this.radius + 10;
    const minX = pad;
    const maxX = bounds.width - pad;
    const minY = pad;
    const maxY = bounds.height - pad;

    // 1. Read keyboard input
    let kx = 0;
    let ky = 0;
    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) ky -= 1;
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) ky += 1;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) kx -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) kx += 1;

    const hasKeyboardInput = kx !== 0 || ky !== 0;

    // 2. Read mouse/pointer input
    if (hasKeyboardInput) {
      // Keyboard overrides any active mouse target
      this.moveTarget = null;
    } else if (input.pointer.isDown) {
      this.moveTarget = {
        x: Math.max(minX, Math.min(maxX, input.pointer.x)),
        y: Math.max(minY, Math.min(maxY, input.pointer.y)),
      };
    }

    // 3. Determine desired direction
    let dirX = 0;
    let dirY = 0;

    if (hasKeyboardInput) {
      const len = Math.hypot(kx, ky);
      dirX = kx / len;
      dirY = ky / len;
    } else if (this.moveTarget) {
      const tx = this.moveTarget.x - this.x;
      const ty = this.moveTarget.y - this.y;
      const dist = Math.hypot(tx, ty);
      if (dist > 6) {
        dirX = tx / dist;
        dirY = ty / dist;
      } else {
        this.moveTarget = null;
      }
    }

    const wantsToMove = dirX !== 0 || dirY !== 0;
    this.isSprinting =
      wantsToMove &&
      (input.isKeyDown("ShiftLeft") || input.isKeyDown("ShiftRight"));

    const maxSpeed = this.isSprinting ? this.sprintSpeed : this.walkSpeed;
    const targetVx = dirX * maxSpeed;
    const targetVy = dirY * maxSpeed;

    // Smooth velocity interpolation
    const blend = Math.min(1, dt * this.acceleration);
    this.vx += (targetVx - this.vx) * blend;
    this.vy += (targetVy - this.vy) * blend;

    // Snap tiny residual velocity to zero
    if (!wantsToMove && Math.hypot(this.vx, this.vy) < 4) {
      this.vx = 0;
      this.vy = 0;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 4. Resolve obstacle collisions (circle vs AABB)
    for (const obs of obstacles) {
      const closestX = Math.max(obs.x, Math.min(this.x, obs.x + obs.w));
      const closestY = Math.max(obs.y, Math.min(this.y, obs.y + obs.h));
      const distX = this.x - closestX;
      const distY = this.y - closestY;
      const distSq = distX * distX + distY * distY;

      if (distSq < this.radius * this.radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = this.radius - dist;
        const nx = distX / dist;
        const ny = distY / dist;
        this.x += nx * overlap;
        this.y += ny * overlap;
      }
    }

    // 5. Keep player inside game boundaries
    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    if (this.y < minY) {
      this.y = minY;
      this.vy = 0;
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = 0;
    }

    // 5. Update facing angle & animation state
    const speed = Math.hypot(this.vx, this.vy);
    this.isMoving = speed > 15;

    if (this.isMoving) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      this.rotateToward(targetAngle, dt, 14);
      const cycleSpeed = this.isSprinting ? 16 : 10;
      this.walkCycle += dt * cycleSpeed * Math.min(1, speed / this.walkSpeed);
    } else {
      this.idleTime += dt;
      this.walkCycle = 0;
      // Gently face mouse cursor when idle
      const aimX = input.pointer.x - this.x;
      const aimY = input.pointer.y - this.y;
      if (Math.hypot(aimX, aimY) > 4) {
        this.rotateToward(Math.atan2(aimY, aimX), dt, 8);
      }
    }
  }

  rotateToward(targetAngle, dt, rate) {
    let diff = targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, dt * rate);
  }

  render(ctx) {
    // Draw subtle mouse move-target ring if active
    if (this.moveTarget) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.moveTarget.x, this.moveTarget.y, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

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

    // Animated feet/boots
    const footOffset = stride * 7;
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.ellipse(footOffset, -8, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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

    ctx.beginPath();
    ctx.arc(armSwing, -this.radius * 0.78, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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
