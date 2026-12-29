import { InputHandler } from "./input.js";
import { Player } from "./player.js";
import { SubstationEnvironment } from "./environment.js";
import { Commutator } from "./commutator.js";
import { Hud } from "./hud.js";
import { ShadowEnemy } from "./shadowEnemy.js";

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
    this.shadowEnemy = new ShadowEnemy(this.player.x, this.player.y, 3.0);
    this.shadowHitTimer = 0;
    this.hud = new Hud();

    this.level = 1;
    this.levelCompleteTimer = 0;
    this.commutators = [];
    this.surge = {};
    this.loadLevel(1);
  }

  loadLevel(level) {
    this.level = level;
    this.hud.level = level;
    this.levelCompleteTimer = 0;
    this.environment.setLevel(level);

    // Reset player & shadow enemy
    this.player.x = this.canvas.width / 2;
    this.player.y = this.canvas.height / 2 + 110;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.moveTarget = null;

    const shadowDelay = level >= 2 ? 2.2 : 3.0;
    this.shadowEnemy = new ShadowEnemy(this.player.x, this.player.y, shadowDelay);
    this.shadowHitTimer = 0;

    if (level === 1) {
      // Level 1 (Tutorial): Single commutator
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
      this.surge = {
        phase: "CALM",
        timer: 7.0,
        calmDuration: 7.0,
        warningDuration: 2.5,
        activeDuration: 2.0,
      };
    } else {
      // Level 2: Two commutator targets on split lanes + increased difficulty
      this.commutators = [
        new Commutator({
          x: 244,
          y: 125,
          label: "CM-1",
          speed: 2.4,
          alignment: "vertical",
          requiredAlignment: "horizontal",
        }),
        new Commutator({
          x: 716,
          y: 421,
          label: "CM-2",
          speed: 2.4,
          alignment: "vertical",
          requiredAlignment: "horizontal",
        }),
      ];
      this.surge = {
        phase: "CALM",
        timer: 5.0,
        calmDuration: 5.0,
        warningDuration: 2.0,
        activeDuration: 2.2,
      };
    }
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

    this.updateSurge(dt);

    if (this.shadowHitTimer > 0) {
      this.shadowHitTimer = Math.max(0, this.shadowHitTimer - dt);
    }
    if (this.shadowEnemy.update(dt, this.player)) {
      this.shadowHitTimer = 1.2;
    }

    // Advance from Level 1 to Level 2 once all commutators are aligned
    const allAligned = this.commutators.every(
      (c) => c.alignment === c.requiredAlignment
    );
    if (allAligned && this.level === 1) {
      this.levelCompleteTimer += dt;
      if (this.levelCompleteTimer >= 1.5) {
        this.loadLevel(2);
      }
    } else if (allAligned && this.level === 2) {
      this.levelCompleteTimer = Math.min(3.0, this.levelCompleteTimer + dt);
    } else {
      this.levelCompleteTimer = 0;
    }

    this.input.endFrame();
  }

  updateSurge(dt) {
    this.surge.timer -= dt;
    if (this.surge.timer <= 0) {
      if (this.surge.phase === "CALM") {
        this.surge.phase = "WARNING";
        this.surge.timer = this.surge.warningDuration;
      } else if (this.surge.phase === "WARNING") {
        this.surge.phase = "ACTIVE";
        this.surge.timer = this.surge.activeDuration;
      } else {
        this.surge.phase = "CALM";
        this.surge.timer = this.surge.calmDuration;
      }
    }
  }

  render() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.environment.render(ctx, this.elapsedTime, this.commutators);
    for (const c of this.commutators) {
      c.render(ctx);
    }
    this.renderSurgeEffects(ctx, canvas);
    this.shadowEnemy.render(ctx);
    this.player.render(ctx);
    if (this.shadowHitTimer > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    this.renderTutorialPrompt(ctx, canvas);
    this.hud.render(ctx, canvas.width, {
      player: this.player,
      commutators: this.commutators,
    });
  }

  renderSurgeEffects(ctx, canvas) {
    const { phase, timer } = this.surge;
    if (phase === "CALM") return;

    ctx.save();
    if (phase === "WARNING") {
      const pulse = 0.35 + 0.35 * Math.sin(this.elapsedTime * 12);
      // Pulsing amber warning border
      ctx.strokeStyle = `rgba(245, 158, 11, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

      // Warning banner
      ctx.fillStyle = "rgba(120, 53, 15, 0.85)";
      ctx.fillRect(canvas.width / 2 - 190, 64, 380, 26);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(canvas.width / 2 - 190, 64, 380, 26);

      ctx.fillStyle = "#fef3c7";
      ctx.font = "700 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        `! VOLTAGE SURGE IN ${timer.toFixed(1)}s — CLEAR CONDUITS !`,
        canvas.width / 2,
        77
      );
    } else if (phase === "ACTIVE") {
      const flash = 0.25 + 0.2 * Math.sin(this.elapsedTime * 28);
      // Red/cyan high-voltage perimeter flash
      ctx.strokeStyle = `rgba(239, 68, 68, ${flash + 0.45})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

      // Subtle screen tint
      ctx.fillStyle = `rgba(56, 189, 248, ${(flash * 0.25).toFixed(2)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Jagged electric arc along top conduit
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(244, 125);
      for (let x = 264; x <= 700; x += 24) {
        const jitterY = 125 + (Math.sin(x * 0.7 + this.elapsedTime * 40) * 10);
        ctx.lineTo(x, jitterY);
      }
      ctx.lineTo(716, 125);
      ctx.stroke();

      // Active surge banner
      ctx.fillStyle = "rgba(127, 29, 29, 0.9)";
      ctx.fillRect(canvas.width / 2 - 150, 64, 300, 26);
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(canvas.width / 2 - 150, 64, 300, 26);

      ctx.fillStyle = "#fee2e2";
      ctx.font = "700 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        `⚡ VOLTAGE SURGE ACTIVE (${timer.toFixed(1)}s)`,
        canvas.width / 2,
        77
      );
    }
    ctx.restore();
  }

  renderTutorialPrompt(ctx, canvas) {
    const allAligned = this.commutators.every(
      (c) => c.alignment === c.requiredAlignment
    );

    let text;
    if (this.level === 1) {
      text = allAligned
        ? "CIRCUIT COMPLETE! Advancing to Level 2..."
        : "TUTORIAL: Move to CM-1 (WASD / Click) and press [E] or Click it to align the brushes.";
    } else {
      if (!allAligned) {
        text =
          "LEVEL 2: Align BOTH CM-1 (upper lane) and CM-2 (lower lane) to power both lanes.";
      } else if (this.levelCompleteTimer < 3.0) {
        text = `BOTH LANES ENERGIZED! Maintain DC flow (${this.levelCompleteTimer.toFixed(1)}s / 3.0s)`;
      } else {
        text = "LEVEL 2 COMPLETE! Both split-lane circuits stabilized.";
      }
    }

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
