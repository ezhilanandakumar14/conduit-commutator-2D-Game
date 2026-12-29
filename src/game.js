import { InputHandler } from "./input.js";
import { Player } from "./player.js";
import { SubstationEnvironment } from "./environment.js";
import { Commutator } from "./commutator.js";
import { Hud } from "./hud.js";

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

    this.environment = new SubstationEnvironment(canvas.width, canvas.height);
    this.player = new Player(canvas.width / 2, canvas.height / 2 + 110);
    this.hud = new Hud();

    // Level 1 (Tutorial): Single commutator with basic alignment challenge
    this.commutators = [
      new Commutator({
        x: 480,
        y: 125,
        label: "CM-1",
        speed: 1.5,
        alignment: "vertical",
        requiredAlignment: "horizontal",
      }),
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
    this.player.update(
      dt,
      this.input,
      { width: this.canvas.width, height: this.canvas.height },
      this.environment.obstacles
    );

    for (const c of this.commutators) {
      c.update(dt, this.player, this.input);
    }

    this.input.endFrame();
  }

  render() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.environment.render(ctx, this.elapsedTime, this.commutators);
    for (const c of this.commutators) {
      c.render(ctx);
    }
    this.player.render(ctx);
    this.renderTutorialPrompt(ctx, canvas);
    this.hud.render(ctx, canvas.width, {
      player: this.player,
      commutators: this.commutators,
    });
  }

  renderTutorialPrompt(ctx, canvas) {
    const allAligned = this.commutators.every(
      (c) => c.alignment === c.requiredAlignment
    );

    const text = allAligned
      ? "CIRCUIT COMPLETE! Direct Current is flowing through CM-1."
      : "TUTORIAL: Move to CM-1 (WASD / Click) and press [E] or Click it to align the brushes.";

    ctx.save();
    ctx.fillStyle = "rgba(11, 15, 23, 0.85)";
    ctx.fillRect(140, canvas.height - 48, canvas.width - 280, 32);
    ctx.strokeStyle = allAligned ? "#22c55e" : "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(140, canvas.height - 48, canvas.width - 280, 32);

    ctx.fillStyle = allAligned ? "#22c55e" : "#e6edf3";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height - 32);
    ctx.restore();
  }
}
