import { InputHandler } from "./input.js";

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
  }

  render() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = "#111622";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle reference grid
    ctx.strokeStyle = "#1c2436";
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x <= canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Initialization status text
    ctx.fillStyle = "#e6edf3";
    ctx.font = "600 24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Conduit Commutator", canvas.width / 2, canvas.height / 2 - 16);

    ctx.fillStyle = "#8b949e";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(
      `Canvas initialized (${canvas.width}x${canvas.height}) • t=${this.elapsedTime.toFixed(1)}s`,
      canvas.width / 2,
      canvas.height / 2 + 18
    );
  }
}
