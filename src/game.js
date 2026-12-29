import { InputHandler } from "./input.js";
import { Player } from "./player.js";

export const GAME_STATES = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
};

/**
 * Core game controller managing the main loop, state, update, and render.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = new InputHandler(canvas);

    this.state = GAME_STATES.PLAYING;
    this.lastTimestamp = 0;
    this.rafId = null;
    this.elapsedTime = 0;

    this.player = new Player(canvas.width / 2, canvas.height / 2);

    // Substation relay trenches (recessed cable channels)
    this.trenches = [
      { x: 160, y: 120, w: 640, h: 34, orientation: "horizontal", active: true },
      { x: 160, y: 386, w: 640, h: 34, orientation: "horizontal", active: true },
      { x: 220, y: 120, w: 34, h: 300, orientation: "vertical", active: false },
      { x: 706, y: 120, w: 34, h: 300, orientation: "vertical", active: true },
    ];
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const loop = (timestamp) => {
      const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.1);
      this.lastTimestamp = timestamp;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  update(dt) {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.elapsedTime += dt;
    this.player.update(dt, this.input, {
      width: this.canvas.width,
      height: this.canvas.height,
    });
  }

  render() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.renderSubstationFloor(ctx, canvas);
    this.renderRelayTrenches(ctx);
    this.player.render(ctx);
    this.renderHud(ctx, canvas);
  }

  renderSubstationFloor(ctx, canvas) {
    // Dark concrete substation floor
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle floor tile grid
    ctx.strokeStyle = "#161d29";
    ctx.lineWidth = 1;
    const tileSize = 48;
    for (let x = 0; x <= canvas.width; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Perimeter safety border
    ctx.strokeStyle = "#263044";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  }

  renderRelayTrenches(ctx) {
    const pulse = 0.65 + 0.35 * Math.sin(this.elapsedTime * 3);

    for (const t of this.trenches) {
      // Recessed trench bed
      ctx.fillStyle = "#070a0f";
      ctx.fillRect(t.x, t.y, t.w, t.h);

      // Metallic trench rim
      ctx.strokeStyle = "#2d3748";
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x, t.y, t.w, t.h);

      // Inner power conduit line
      ctx.strokeStyle = t.active
        ? `rgba(56, 189, 248, ${pulse.toFixed(2)})`
        : "rgba(245, 158, 11, 0.45)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (t.orientation === "horizontal") {
        const midY = t.y + t.h / 2;
        ctx.moveTo(t.x + 6, midY);
        ctx.lineTo(t.x + t.w - 6, midY);
      } else {
        const midX = t.x + t.w / 2;
        ctx.moveTo(midX, t.y + 6);
        ctx.lineTo(midX, t.y + t.h - 6);
      }
      ctx.stroke();

      // Grate cross-bars
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 2;
      const step = 24;
      if (t.orientation === "horizontal") {
        for (let gx = t.x + step; gx < t.x + t.w; gx += step) {
          ctx.beginPath();
          ctx.moveTo(gx, t.y + 3);
          ctx.lineTo(gx, t.y + t.h - 3);
          ctx.stroke();
        }
      } else {
        for (let gy = t.y + step; gy < t.y + t.h; gy += step) {
          ctx.beginPath();
          ctx.moveTo(t.x + 3, gy);
          ctx.lineTo(t.x + t.w - 3, gy);
          ctx.stroke();
        }
      }
    }
  }

  renderHud(ctx, canvas) {
    ctx.fillStyle = "rgba(13, 17, 23, 0.75)";
    ctx.fillRect(16, 16, 410, 32);
    ctx.strokeStyle = "#263044";
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 16, 410, 32);

    ctx.fillStyle = "#8b949e";
    ctx.font = "500 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "SUBSTATION 01  •  WASD/Arrows or Click/Drag: Move  •  Shift: Sprint",
      26,
      32
    );
  }
}
