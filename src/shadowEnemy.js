/**
 * A shadow enemy that replays the player's previous path with a 3-second delay
 * and detects collisions with the player.
 */
export class ShadowEnemy {
  constructor(startX, startY, delaySeconds = 3.0) {
    this.x = startX;
    this.y = startY;
    this.angle = 0;
    this.radius = 15;
    this.delaySeconds = delaySeconds;

    this.pathHistory = [];
    this.elapsed = 0;
    this.isActive = false;
    this.hitCooldown = 0;
  }

  update(dt, player) {
    this.elapsed += dt;
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }

    // Record player's current position and timestamp
    this.pathHistory.push({
      x: player.x,
      y: player.y,
      angle: player.angle,
      time: this.elapsed,
    });

    const targetTime = this.elapsed - this.delaySeconds;
    if (targetTime < 0) {
      this.isActive = false;
      return false;
    }

    this.isActive = true;

    // Prune old samples beyond what we need
    while (this.pathHistory.length > 2 && this.pathHistory[1].time <= targetTime) {
      this.pathHistory.shift();
    }

    // Interpolate between the two samples bracketing targetTime
    const a = this.pathHistory[0];
    const b = this.pathHistory[1] ?? a;
    const span = b.time - a.time;
    const t = span > 0 ? Math.max(0, Math.min(1, (targetTime - a.time) / span)) : 0;

    this.x = a.x + (b.x - a.x) * t;
    this.y = a.y + (b.y - a.y) * t;
    this.angle = a.angle;

    // Circle-vs-circle collision detection with player
    if (this.hitCooldown <= 0) {
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist < player.radius + this.radius - 4) {
        this.hitCooldown = 1.5;
        return true; // Collision occurred
      }
    }

    return false;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    const alpha = this.isActive ? 0.85 : Math.min(0.4, this.elapsed / this.delaySeconds);

    // Outer shadow aura
    ctx.fillStyle = `rgba(127, 29, 29, ${(alpha * 0.35).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.angle);

    // Shadow body
    ctx.fillStyle = `rgba(15, 15, 24, ${alpha.toFixed(2)})`;
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing crimson visor
    ctx.fillStyle = `rgba(248, 113, 113, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(this.radius * 0.3, 0, this.radius * 0.28, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();

    ctx.restore();
  }
}
