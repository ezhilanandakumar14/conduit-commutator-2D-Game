import { InputHandler } from "./input.js";
import { Player } from "./player.js";
import { SubstationEnvironment } from "./environment.js";
import { Commutator } from "./commutator.js";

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

    // Interactive rotating commutators with flippable brush contacts
    this.commutators = [
      new Commutator({
        x: 244,
        y: 125,
        label: "CM-1",
        speed: 1.8,
        alignment: "vertical",
        requiredAlignment: "horizontal",
      }),
      new Commutator({
        x: 716,
        y: 125,
        label: "CM-2",
        speed: 1.8,
        alignment: "horizontal",
        requiredAlignment: "horizontal",
      }),
      new Commutator({
        x: 480,
        y: 421,
        label: "CM-3",
        speed: 2.2,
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
    this.renderHud(ctx, canvas);
  }

  renderHud(ctx, canvas) {
    const connectedCount = this.commutators.filter((c) => c.isConnected).length;
    const totalCount = this.commutators.length;

    ctx.fillStyle = "rgba(13, 17, 23, 0.8)";
    ctx.fillRect(16, 16, 470, 32);
    ctx.strokeStyle = connectedCount === totalCount ? "#22c55e" : "#263044";
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 16, 470, 32);

    ctx.fillStyle = "#8b949e";
    ctx.font = "500 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `GRID: ${connectedCount}/${totalCount} CONNECTED  •  E/Space/Click: Flip Brushes`,
      26,
      32
    );
  }
}
