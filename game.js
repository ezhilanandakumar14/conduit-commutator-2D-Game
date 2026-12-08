/**
 * CONDUIT COMMUTATOR - Electrical Adventure Arcade Engine
 * Implements: InputManager, Player, LevelManager, UIManager, Game
 */

const STORAGE_KEY = "conduit_commutator_save_v2";

class InputManager {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.keys = new Set();
    this.justPressed = new Set();
    this.touchState = { left: false, right: false, slide: false, jumpOnce: false };

    window.addEventListener("keydown", (e) => this._onKeyDown(e));
    window.addEventListener("keyup", (e) => this._onKeyUp(e));
    this.canvas.addEventListener("pointerdown", (e) => this._onCanvasPointer(e));
    this._bindTouchButtons();
  }

  _onKeyDown(e) {
    const code = e.code;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
      if (this.game.state === "PLAYING") e.preventDefault();
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);

    if (code === "Escape") {
      if (this.game.state === "PLAYING") this.game.pauseGame();
      else if (this.game.state === "PAUSED") this.game.resumeGame();
    }
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  consumeJustPressed(code) {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }

  clearFramePresses() {
    this.justPressed.clear();
  }

  isLeft() {
    return this.keys.has("KeyA") || this.keys.has("ArrowLeft") || this.touchState.left;
  }

  isRight() {
    return this.keys.has("KeyD") || this.keys.has("ArrowRight") || this.touchState.right;
  }

  isJumpPressed() {
    return (
      this.consumeJustPressed("Space") ||
      this.consumeJustPressed("KeyW") ||
      this.consumeJustPressed("ArrowUp") ||
      this.touchState.jumpOnce
    );
  }

  isSlideHeld() {
    return this.keys.has("KeyS") || this.keys.has("ArrowDown") || this.touchState.slide;
  }

  isInteractPressed() {
    return this.consumeJustPressed("KeyE");
  }

  _onCanvasPointer(e) {
    if (this.game.state !== "PLAYING") return;
    this.game.audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * 1280 + this.game.cameraX;
    const vy = ((e.clientY - rect.top) / rect.height) * 720;
    this.game.handleCanvasClick(vx, vy);
  }

  _bindTouchButtons() {
    const hold = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const onDown = (e) => {
        e.preventDefault();
        this.game.audio.unlock();
        this.touchState[key] = true;
      };
      const onUp = (e) => {
        e.preventDefault();
        this.touchState[key] = false;
      };
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointerleave", onUp);
      el.addEventListener("pointercancel", onUp);
    };

    hold("touch-left", "left");
    hold("touch-right", "right");
    hold("touch-slide", "slide");

    const tap = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.game.audio.unlock();
        fn();
      });
    };

    tap("touch-jump", () => {
      this.touchState.jumpOnce = true;
    });
    tap("touch-activate", () => {
      this.justPressed.add("KeyE");
    });
  }
}

class Player {
  constructor(charSpec, x = 140, y = 562) {
    this.spec = charSpec;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = true;
    this.sliding = false;
    this.dropThroughTimer = 0;

    this.animState = "idle";
    this.animTime = 0;
    this.turnTimer = 0;
    this.interactTimer = 0;
    this.shockTimer = 0;
    this.damageTimer = 0;
    this.flashAlpha = 0;
  }

  triggerTurn(newFacing) {
    if (this.facing !== newFacing) {
      this.facing = newFacing;
      this.turnTimer = 0.14;
    }
  }

  triggerInteract() {
    this.interactTimer = 0.28;
  }

  triggerShock() {
    this.shockTimer = 0.44;
    this.flashAlpha = 0.72;
  }

  triggerDamage(knockDir = -1) {
    this.damageTimer = 0.34;
    this.flashAlpha = 0.75;
    this.vx = knockDir * 190;
    this.vy = -190;
    this.grounded = false;
  }

  update(dt, input, level, audio) {
    this.animTime += dt;
    if (this.turnTimer > 0) this.turnTimer = Math.max(0, this.turnTimer - dt);
    if (this.interactTimer > 0) this.interactTimer = Math.max(0, this.interactTimer - dt);
    if (this.shockTimer > 0) this.shockTimer = Math.max(0, this.shockTimer - dt);
    if (this.damageTimer > 0) this.damageTimer = Math.max(0, this.damageTimer - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);

    const lockedControl = this.shockTimer > 0.24;

    // Determine if near an unactivated switch or control panel to gently pause auto-run
    const nearSwitch = level.switches.some((s) => !s.activated && Math.abs(this.x - s.x) < 76);
    const nearPanel = Math.abs(this.x - level.controlPanel.x) < 92;

    let targetVx = 0;
    if (!lockedControl) {
      if (input.isLeft()) {
        this.triggerTurn(-1);
        targetVx = -this.spec.moveSpeed * 0.9;
      } else if (input.isRight()) {
        this.triggerTurn(1);
        targetVx = this.spec.moveSpeed;
      } else if (!nearSwitch && !nearPanel) {
        // Adventure automatic forward movement
        this.triggerTurn(1);
        targetVx = this.spec.moveSpeed * 0.58;
      }
    }

    // Slide (Down Arrow / S) on ground, or drop through catwalk if elevated
    const wantSlide = input.isSlideHeld();
    if (wantSlide && this.grounded && this.y < 555) {
      this.dropThroughTimer = 0.26;
      this.grounded = false;
      this.sliding = false;
    } else {
      this.sliding = wantSlide && this.grounded;
      if (this.sliding && targetVx >= 0) {
        targetVx = Math.max(targetVx, this.spec.moveSpeed * 0.78);
      }
    }

    this.vx += (targetVx - this.vx) * Math.min(1, dt * 13);
    if (Math.abs(this.vx) < 6 && targetVx === 0) this.vx = 0;

    if (this.grounded && !this.sliding && Math.abs(this.vx) > 45) {
      audio.playStep();
    }

    // Jump (Space)
    if (input.isJumpPressed() && this.grounded && !lockedControl) {
      this.vy = -this.spec.jumpPower;
      this.grounded = false;
      this.sliding = false;
      audio.playJump();
    }
    input.touchState.jumpOnce = false;

    // Gravity & Integration
    const prevY = this.y;
    this.vy += 1360 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < 60) {
      this.x = 60;
      this.vx = 0;
    }
    if (this.x > level.worldWidth - 60) {
      this.x = level.worldWidth - 60;
      this.vx = 0;
    }

    // Platform & Floor Collisions
    this.grounded = false;
    for (const p of level.platforms) {
      if (!p.isGround && this.dropThroughTimer > 0) continue;
      if (this.vy >= 0 && this.x >= p.x - 16 && this.x <= p.x + p.w + 16) {
        if (prevY <= p.y + 8 && this.y >= p.y) {
          this.y = p.y;
          this.vy = 0;
          this.grounded = true;
          break;
        }
      }
    }

    if (this.y >= 562) {
      this.y = 562;
      this.vy = 0;
      this.grounded = true;
    }

    // Resolve Animation State
    if (this.shockTimer > 0) {
      this.animState = "shock";
    } else if (this.damageTimer > 0) {
      this.animState = "damage";
    } else if (this.interactTimer > 0) {
      this.animState = "interact";
    } else if (!this.grounded) {
      this.animState = "jump";
    } else if (this.sliding) {
      this.animState = "slide";
    } else if (this.turnTimer > 0) {
      this.animState = "turn";
    } else if (Math.abs(this.vx) > 155) {
      this.animState = "run";
    } else if (Math.abs(this.vx) > 18) {
      this.animState = "walk";
    } else {
      this.animState = "idle";
    }
  }

  render(ctx) {
    CharacterRenderer.draw(ctx, this.spec.id, this.x, this.y, {
      state: this.animState,
      animTime: this.animTime,
      facing: this.facing,
      scale: 0.98,
      turnProgress: 1 - this.turnTimer / 0.14,
      flashAlpha: this.flashAlpha,
    });
  }
}

class LevelManager {
  static createLevel(num) {
    if (num === 1) {
      const panelX = 2960;
      return {
        num: 1,
        title: "LEVEL 1 // POWER STATION",
        worldWidth: 3200,
        requiredCells: 5,
        requiredSwitches: 3,
        hasTimer: false,
        timeLimit: 999,
        hasShadow: false,
        platforms: [
          { x: 0, y: 562, w: 3200, h: 158, isGround: true },
          { x: 1520, y: 432, w: 320, h: 18, isGround: false },
        ],
        cells: [
          new EnergyCell(420, 515),
          new EnergyCell(690, 435),
          new EnergyCell(1320, 522),
          new EnergyCell(1680, 385),
          new EnergyCell(2240, 435),
          new EnergyCell(2460, 515),
          new EnergyCell(2760, 515),
        ],
        switches: [
          new ElectricalSwitch(1, 980, 562, panelX),
          new ElectricalSwitch(2, 1960, 562, panelX),
          new ElectricalSwitch(3, 2580, 562, panelX),
        ],
        barriers: [
          new ElectricalBarrier("floor", 690, 562),
          new ElectricalBarrier("overhead", 1320, 562),
          new ElectricalBarrier("floor", 2240, 562),
        ],
        controlPanel: new MainControlPanel(panelX, 562),
      };
    }

    // Level 2: Shadow Substation (8 cells, 5 switches, electrical barriers, 3s trailing shadow, timer)
    const panelX = 4160;
    return {
      num: 2,
      title: "LEVEL 2 // SHADOW SUBSTATION",
      worldWidth: 4400,
      requiredCells: 8,
      requiredSwitches: 5,
      hasTimer: true,
      timeLimit: 120,
      hasShadow: true,
      platforms: [
        { x: 0, y: 562, w: 4400, h: 158, isGround: true },
        { x: 1080, y: 424, w: 280, h: 18, isGround: false },
        { x: 2480, y: 424, w: 300, h: 18, isGround: false },
        { x: 3420, y: 424, w: 260, h: 18, isGround: false },
      ],
      cells: [
        new EnergyCell(410, 515),
        new EnergyCell(620, 435),
        new EnergyCell(940, 522),
        new EnergyCell(1220, 378),
        new EnergyCell(1640, 435),
        new EnergyCell(2040, 522),
        new EnergyCell(2630, 378),
        new EnergyCell(2900, 435),
        new EnergyCell(3240, 522),
        new EnergyCell(3550, 378),
        new EnergyCell(3920, 515),
      ],
      switches: [
        new ElectricalSwitch(1, 760, 562, panelX),
        new ElectricalSwitch(2, 1480, 562, panelX),
        new ElectricalSwitch(3, 2240, 562, panelX),
        new ElectricalSwitch(4, 3040, 562, panelX),
        new ElectricalSwitch(5, 3760, 562, panelX),
      ],
      barriers: [
        new ElectricalBarrier("floor", 620, 562),
        new ElectricalBarrier("overhead", 940, 562),
        new ElectricalBarrier("floor", 1640, 562),
        new ElectricalBarrier("moving", 1850, 562, { minX: 1740, maxX: 1960, speed: 125 }),
        new ElectricalBarrier("overhead", 2040, 562),
        new ElectricalBarrier("floor", 2900, 562),
        new ElectricalBarrier("overhead", 3240, 562),
        new ElectricalBarrier("moving", 3370, 562, { minX: 3290, maxX: 3500, speed: 135 }),
      ],
      controlPanel: new MainControlPanel(panelX, 562),
    };
  }
}

class UIManager {
  constructor(game) {
    this.game = game;
    this.screens = {
      MENU: document.getElementById("screen-menu"),
      CHARACTER_SELECT: document.getElementById("screen-character"),
      LEVEL_SELECT: document.getElementById("screen-level"),
      TUTORIAL: document.getElementById("screen-tutorial"),
      SETTINGS: document.getElementById("screen-settings"),
      HELP: document.getElementById("screen-help"),
      PAUSED: document.getElementById("screen-pause"),
      LEVEL_COMPLETE: document.getElementById("screen-victory"),
      GAME_OVER: document.getElementById("screen-gameover"),
    };
    this.hud = document.getElementById("hud");
    this.previewIdx = 0;
    this.previewCanvas = document.getElementById("char-anim-preview");
    this.previewCtx = this.previewCanvas ? this.previewCanvas.getContext("2d") : null;
    this.previewTime = 0;
    this.tutStep = 0;
    this._bindButtons();
  }

  _bindButtons() {
    const click = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("click", () => {
          this.game.audio.playClick();
          fn();
        });
      }
    };

    // Main Menu (4 options: PLAY GAME, CHARACTER SELECTION, SETTINGS, HELP / HOW TO PLAY)
    click("btn-menu-play", () => this.game.launchLevel1WithTutorial());
    click("btn-menu-characters", () => this.game.setState("CHARACTER_SELECT"));
    click("btn-menu-settings", () => {
      this.game.settingsReturnState = "MENU";
      this.game.setState("SETTINGS");
    });
    click("btn-menu-help", () => this.game.setState("HELP"));

    // Character Select
    click("btn-char-main-menu", () => this.game.setState("MENU"));
    click("btn-char-prev", () => this.cycleCharacter(-1));
    click("btn-char-next", () => this.cycleCharacter(1));
    click("btn-char-select", () => {
      const ch = this.game.charMgr.characters[this.previewIdx];
      if (this.game.charMgr.select(ch.id)) {
        this.game.audio.playSelect();
        this.updateMenuHeroPortrait();
        this.game.saveProgress();
        this.game.setState("LEVEL_SELECT");
      } else {
        this.game.audio.playDamage();
      }
    });

    // Level Select
    click("btn-level-back-char", () => this.game.setState("CHARACTER_SELECT"));
    click("btn-level-main-menu", () => this.game.setState("MENU"));
    click("btn-play-level-1", () => this.game.launchLevel1WithTutorial());
    click("btn-play-level-2", () => {
      if (this.game.progress.level2Unlocked) {
        this.game.startLevel(2);
      } else {
        this.game.audio.playDamage();
      }
    });

    // Interactive Pre-Level Tutorial
    click("btn-tut-skip", () => this.game.startLevel(1));
    click("btn-tut-start", () => this.game.startLevel(1));
    click("btn-tut-test-jump", () => {
      this.tutStep = (this.tutStep + 1) % 4;
      document.querySelectorAll(".tut-step-card").forEach((c, idx) => {
        c.classList.toggle("active-tut", idx === this.tutStep);
      });
    });

    // Settings
    click("btn-settings-close", () => {
      this.game.setState(this.game.settingsReturnState || "MENU");
    });
    this._bindSettingsControls();

    // Help
    click("btn-help-main-menu", () => this.game.setState("MENU"));

    // Pause
    click("btn-hud-pause", () => this.game.pauseGame());
    click("btn-pause-resume", () => this.game.resumeGame());
    click("btn-pause-restart", () => this.game.startLevel(this.game.currentLevelNum));
    click("btn-pause-settings", () => {
      this.game.settingsReturnState = "PAUSED";
      this.game.setState("SETTINGS");
    });
    click("btn-pause-menu", () => this.game.setState("MENU"));

    // Victory
    click("btn-vic-next", () => {
      if (this.game.currentLevelNum === 1) this.game.startLevel(2);
      else this.game.setState("LEVEL_SELECT");
    });
    click("btn-vic-replay", () => this.game.startLevel(this.game.currentLevelNum));
    click("btn-vic-menu", () => this.game.setState("MENU"));

    // Game Over
    click("btn-go-retry", () => this.game.startLevel(this.game.currentLevelNum));
    click("btn-go-menu", () => this.game.setState("MENU"));
  }

  _bindSettingsControls() {
    const toggle = (id, prop) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener("click", () => {
        this.game.audio.playClick();
        const next = !this.game.settings[prop];
        this.game.settings[prop] = next;
        btn.dataset.on = String(next);
        btn.textContent = next ? "ON" : "OFF";
        this.game.applySettings();
      });
    };
    toggle("opt-sound", "soundEnabled");
    toggle("opt-music", "musicEnabled");
    toggle("opt-sfx", "sfxEnabled");

    const bindRange = (id, valId, prop) => {
      const el = document.getElementById(id);
      const valEl = document.getElementById(valId);
      if (!el) return;
      el.addEventListener("input", () => {
        const v = Number(el.value);
        this.game.settings[prop] = v / 100;
        if (valEl) valEl.textContent = `${v}%`;
        this.game.applySettings();
      });
    };
    bindRange("opt-music-vol", "val-music-vol", "musicVolume");
    bindRange("opt-sfx-vol", "val-sfx-vol", "sfxVolume");

    const qual = document.getElementById("opt-quality");
    if (qual) {
      qual.addEventListener("change", () => {
        this.game.settings.quality = qual.value;
        this.game.applySettings();
      });
    }

    const fsBtn = document.getElementById("btn-fullscreen");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => {
        this.game.audio.playClick();
        const shell = document.getElementById("game-shell");
        if (!document.fullscreenElement) {
          shell.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
    }
  }

  syncSettingsUI() {
    const s = this.game.settings;
    const setToggle = (id, val) => {
      const b = document.getElementById(id);
      if (b) {
        b.dataset.on = String(val);
        b.textContent = val ? "ON" : "OFF";
      }
    };
    setToggle("opt-sound", s.soundEnabled);
    setToggle("opt-music", s.musicEnabled);
    setToggle("opt-sfx", s.sfxEnabled);

    const mv = document.getElementById("opt-music-vol");
    const sv = document.getElementById("opt-sfx-vol");
    if (mv) {
      mv.value = Math.round(s.musicVolume * 100);
      document.getElementById("val-music-vol").textContent = `${mv.value}%`;
    }
    if (sv) {
      sv.value = Math.round(s.sfxVolume * 100);
      document.getElementById("val-sfx-vol").textContent = `${sv.value}%`;
    }
    const q = document.getElementById("opt-quality");
    if (q) q.value = s.quality;

    const closeBtn = document.getElementById("btn-settings-close");
    if (closeBtn) {
      closeBtn.textContent = this.game.settingsReturnState === "PAUSED" ? "BACK TO PAUSE" : "MAIN MENU";
    }
  }

  showState(state) {
    Object.values(this.screens).forEach((el) => el && el.classList.remove("active"));
    if (this.screens[state]) {
      this.screens[state].classList.add("active");
    }

    const showHud = state === "PLAYING" || state === "PAUSED";
    this.hud.classList.toggle("hidden", !showHud);

    if (state === "CHARACTER_SELECT") {
      const selIdx = this.game.charMgr.characters.findIndex((c) => c.id === this.game.charMgr.selectedId);
      this.previewIdx = selIdx >= 0 ? selIdx : 0;
      this.renderCharacterCard();
    } else if (state === "LEVEL_SELECT") {
      this.renderLevelSelect();
    } else if (state === "SETTINGS") {
      this.syncSettingsUI();
    } else if (state === "MENU") {
      this.updateMenuHeroPortrait();
    }
  }

  updateMenuHeroPortrait() {
    const img = document.getElementById("menu-hero-portrait");
    if (img) {
      const sel = this.game.charMgr.getSelected();
      img.src = sel.portrait;
      img.alt = sel.name;
    }
  }

  cycleCharacter(delta) {
    const len = this.game.charMgr.characters.length;
    this.previewIdx = (this.previewIdx + delta + len) % len;
    this.renderCharacterCard();
  }

  renderCharacterCard() {
    const chars = this.game.charMgr.characters;
    const ch = chars[this.previewIdx];
    const unlocked = this.game.charMgr.isUnlocked(ch.id);

    const img = document.getElementById("char-portrait-img");
    img.src = ch.portrait;
    img.classList.toggle("locked-dim", !unlocked);

    document.getElementById("char-name").textContent = ch.name;
    document.getElementById("char-role").textContent = ch.role;
    document.getElementById("char-desc").textContent = ch.description;
    document.getElementById("char-ability-name").textContent = ch.abilityName;
    document.getElementById("char-ability-desc").textContent = ch.abilityDesc;
    document.getElementById("stat-speed").style.width = `${ch.stats.speed}%`;
    document.getElementById("stat-resist").style.width = `${ch.stats.resist}%`;
    document.getElementById("stat-sync").style.width = `${ch.stats.sync}%`;

    const lockBadge = document.getElementById("char-lock-badge");
    lockBadge.classList.toggle("hidden", unlocked);
    document.getElementById("char-unlock-req").textContent = ch.unlockText;

    const selBtn = document.getElementById("btn-char-select");
    selBtn.disabled = !unlocked;
    selBtn.textContent = unlocked ? "SELECT CHARACTER" : "LOCKED";

    const dots = document.getElementById("char-dots");
    dots.innerHTML = "";
    chars.forEach((c, idx) => {
      const d = document.createElement("span");
      d.className = "char-dot" + (idx === this.previewIdx ? " active" : "");
      d.addEventListener("click", () => {
        this.game.audio.playClick();
        this.previewIdx = idx;
        this.renderCharacterCard();
      });
      dots.appendChild(d);
    });
  }

  updateCharacterPreview(dt) {
    if (this.game.state !== "CHARACTER_SELECT" || !this.previewCtx) return;
    this.previewTime += dt;
    const ctx = this.previewCtx;
    ctx.clearRect(0, 0, 220, 240);
    const ch = this.game.charMgr.characters[this.previewIdx];
    const states = ["idle", "run", "slide", "victory"];
    const st = states[Math.floor(this.previewTime / 2.2) % states.length];
    CharacterRenderer.draw(ctx, ch.id, 110, 208, {
      state: st,
      animTime: this.previewTime,
      facing: 1,
      scale: 1.08,
    });
  }

  renderLevelSelect() {
    const p = this.game.progress;
    document.getElementById("lvl1-best").textContent = `BEST: ${p.lvl1Best} | STARS: ${p.lvl1Stars}/3`;
    document.getElementById("lvl2-best").textContent = `BEST: ${p.lvl2Best} | STARS: ${p.lvl2Stars}/3`;

    const l2Lock = document.getElementById("lvl2-lock-overlay");
    const l2Btn = document.getElementById("btn-play-level-2");
    l2Lock.classList.toggle("hidden", p.level2Unlocked);
    l2Btn.disabled = !p.level2Unlocked;
    l2Btn.textContent = p.level2Unlocked ? "ENTER SHADOW SUBSTATION" : "LOCKED";
  }

  updateHUD(g) {
    document.getElementById("hud-level-name").textContent = g.level.title;
    document.getElementById("hud-char-badge").textContent = g.player.spec.name;

    document.getElementById("hud-cells-val").textContent = `${g.cellsCollected} / ${g.level.requiredCells}`;
    document.getElementById("hud-switches-val").textContent = `${g.switchesActivated} / ${g.level.requiredSwitches}`;

    const cellPart = Math.min(1, g.cellsCollected / g.level.requiredCells);
    const swPart = Math.min(1, g.switchesActivated / g.level.requiredSwitches);
    const panelPart = g.level.controlPanel.activated ? 1 : 0;
    const missionPct = Math.round(((cellPart * 0.4) + (swPart * 0.5) + (panelPart * 0.1)) * 100);
    document.getElementById("hud-progress-val").textContent = `${missionPct}%`;
    document.getElementById("hud-progress-fill").style.width = `${missionPct}%`;

    const ePct = Math.max(0, Math.min(100, Math.round(g.energy)));
    document.getElementById("hud-energy-val").textContent = `${ePct}%`;
    document.getElementById("hud-energy-fill").style.width = `${ePct}%`;

    document.getElementById("hud-score").textContent = String(Math.floor(g.score));

    // Remaining time shown in Level 2 (Level 1 shows SAFE/EXPLORE status)
    const timerBox = document.getElementById("hud-timer-box");
    if (g.level.hasTimer) {
      timerBox.style.display = "block";
      const rem = Math.max(0, Math.ceil(g.timeRemaining));
      const mm = String(Math.floor(rem / 60)).padStart(2, "0");
      const ss = String(rem % 60).padStart(2, "0");
      document.getElementById("hud-timer").textContent = `${mm}:${ss}`;
    } else {
      timerBox.style.display = "none";
    }

    // Shadow Distance Warning (Level 2)
    const sw = document.getElementById("hud-shadow-warning");
    if (g.level.hasShadow) {
      sw.classList.remove("hidden");
      if (!g.shadow.active) {
        sw.classList.remove("danger");
        document.getElementById("hud-shadow-dist").textContent = `ACTIVE IN ${Math.max(0, 3 - g.levelElapsed).toFixed(1)}s`;
      } else {
        const dist = Math.round(g.shadow.distanceTo(g.player.x, g.player.y));
        const near = dist < 260;
        sw.classList.toggle("danger", near);
        document.getElementById("hud-shadow-dist").textContent = near
          ? `APPROACHING! ${dist}m`
          : `${dist}m (SAFE)`;
      }
    } else {
      sw.classList.add("hidden");
    }

    // Contextual single instruction banner
    const banner = document.getElementById("hud-prompt-banner");
    const msg = g.getActiveInstruction();
    if (msg) {
      banner.classList.remove("hidden");
      banner.textContent = msg;
    } else {
      banner.classList.add("hidden");
    }
  }

  showVictory(g, stars, unlockNotes) {
    document.getElementById("vic-score").textContent = String(Math.floor(g.score));
    document.getElementById("vic-cells").textContent = `${g.cellsCollected} / ${g.level.requiredCells}`;
    document.getElementById("vic-switches").textContent = `${g.switchesActivated} / ${g.level.requiredSwitches}`;

    const starRow = document.getElementById("victory-stars");
    starRow.innerHTML = "";
    for (let i = 1; i <= 3; i++) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 36 36");
      svg.setAttribute("width", "38");
      svg.setAttribute("height", "38");
      const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      poly.setAttribute("points", "18,3 22,13 33,14 25,21 27,32 18,26 9,32 11,21 3,14 14,13");
      poly.setAttribute("fill", i <= stars ? "#F5C451" : "#2b2e2c");
      poly.setAttribute("stroke", "#985B36");
      poly.setAttribute("stroke-width", "2");
      svg.appendChild(poly);
      starRow.appendChild(svg);
    }

    const ub = document.getElementById("vic-unlock-banner");
    if (unlockNotes.length > 0) {
      ub.classList.remove("hidden");
      ub.textContent = unlockNotes.join(" • ");
    } else {
      ub.classList.add("hidden");
    }

    const nextBtn = document.getElementById("btn-vic-next");
    nextBtn.style.display = g.currentLevelNum === 1 ? "inline-flex" : "none";
  }

  showGameOver(g, reason) {
    document.getElementById("go-score").textContent = String(Math.floor(g.score));
    document.getElementById("go-reason").textContent = reason;
  }
}

class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");

    this.settings = {
      soundEnabled: true,
      musicEnabled: true,
      sfxEnabled: true,
      musicVolume: 0.7,
      sfxVolume: 0.85,
      quality: "high",
    };

    this.progress = {
      unlockedCharacters: ["alex", "maya"],
      selectedCharacter: "alex",
      level2Unlocked: false,
      lvl1Best: 0,
      lvl1Stars: 0,
      lvl2Best: 0,
      lvl2Stars: 0,
    };

    this._loadStorage();

    this.audio = new AudioManager();
    this.particles = new ParticleSystem();
    this.bg = new BackgroundManager();
    this.charMgr = new CharacterManager(this.progress.unlockedCharacters);
    this.charMgr.select(this.progress.selectedCharacter);
    this.input = new InputManager(this.canvas, this);
    this.ui = new UIManager(this);

    this.state = "MENU";
    this.settingsReturnState = "MENU";
    this.currentLevelNum = 1;
    this.level = null;
    this.player = null;
    this.shadow = new ShadowHazard(3.0);
    this.cameraX = 0;

    this.energy = 100;
    this.score = 0;
    this.cellsCollected = 0;
    this.switchesActivated = 0;
    this.timeRemaining = 120;
    this.levelElapsed = 0;
    this.flashBanner = "";
    this.flashBannerTimer = 0;
    this.screenShake = 0;

    this.applySettings();
    this.setState("MENU");

    this.lastFrameTime = performance.now();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _loadStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.settings) Object.assign(this.settings, parsed.settings);
      if (parsed.progress) Object.assign(this.progress, parsed.progress);
    } catch (_) {}
  }

  saveProgress() {
    this.progress.unlockedCharacters = Array.from(this.charMgr.unlocked);
    this.progress.selectedCharacter = this.charMgr.selectedId;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ settings: this.settings, progress: this.progress })
      );
    } catch (_) {}
  }

  applySettings() {
    this.audio.applySettings(this.settings);
    this.particles.setQuality(this.settings.quality);
    this.bg.setQuality(this.settings.quality);
    this.saveProgress();
  }

  setState(newState) {
    this.state = newState;
    this.ui.showState(newState);
  }

  launchLevel1WithTutorial() {
    this.audio.unlock();
    this.setState("TUTORIAL");
  }

  startLevel(levelNum) {
    this.audio.unlock();
    this.currentLevelNum = levelNum;
    this.level = LevelManager.createLevel(levelNum);
    const charSpec = this.charMgr.getSelected();
    this.player = new Player(charSpec, 140, 562);
    this.shadow.reset();
    this.particles.clearDynamic();
    this.cameraX = 0;

    this.energy = 100;
    this.score = 0;
    this.cellsCollected = 0;
    this.switchesActivated = 0;
    this.timeRemaining = this.level.timeLimit;
    this.levelElapsed = 0;
    this.flashBanner = "";
    this.flashBannerTimer = 0;
    this.screenShake = 0;

    this.setState("PLAYING");
    this.ui.updateHUD(this);
  }

  pauseGame() {
    if (this.state !== "PLAYING") return;
    this.setState("PAUSED");
  }

  resumeGame() {
    if (this.state !== "PAUSED") return;
    this.setState("PLAYING");
  }

  _showFlashBanner(text, dur = 2.2) {
    this.flashBanner = text;
    this.flashBannerTimer = dur;
  }

  getActiveInstruction() {
    if (this.flashBannerTimer > 0 && this.flashBanner) return this.flashBanner;
    if (!this.level || !this.player) return "";

    if (this.level.num === 1) {
      const px = this.player.x;
      const ready =
        this.cellsCollected >= this.level.requiredCells &&
        this.switchesActivated >= this.level.requiredSwitches;

      if (ready) {
        return "ALL OBJECTIVES READY! Reach the Main Power Control Panel and press [E]!";
      }
      if (px < 540) {
        return "STEP 1: Auto-run moves forward (A/D adjusts speed). Walk through Energy Cells to collect them!";
      }
      if (px < 840) {
        return "STEP 2: Press [SPACE] to JUMP over the sparking floor coil!";
      }
      if (px < 1140) {
        return "STEP 3: Approach the Electrical Switch and press [E] to activate it!";
      }
      if (px < 1520) {
        return "STEP 4: Hold [S] or [DOWN ARROW] to SLIDE underneath the overhead arc barrier!";
      }
      return `Collect ${this.level.requiredCells} Energy Cells & activate ${this.level.requiredSwitches} Switches, then reach the Control Panel!`;
    }

    // Level 2 concise instruction
    if (this.level.hasShadow && this.shadow.active && this.shadow.distanceTo(this.player.x, this.player.y) < 260) {
      return "WARNING: Trailing Shadow approaching! Keep running forward!";
    }
    return "";
  }

  handleCanvasClick(worldX, worldY) {
    if (!this.level || !this.player) return;
    // Allow clicking nearby switches or main control panel
    for (const sw of this.level.switches) {
      if (!sw.activated && Math.hypot(worldX - sw.x, worldY - (sw.y - 45)) < 65 && sw.isPlayerNear(this.player.x, this.player.y)) {
        this._activateSwitch(sw);
        return;
      }
    }
    const cp = this.level.controlPanel;
    if (Math.hypot(worldX - cp.x, worldY - (cp.y - 85)) < 95 && cp.isPlayerNear(this.player.x, this.player.y)) {
      this._tryActivateControlPanel();
    }
  }

  _tryInteract() {
    for (const sw of this.level.switches) {
      if (!sw.activated && sw.isPlayerNear(this.player.x, this.player.y)) {
        this._activateSwitch(sw);
        return;
      }
    }
    if (this.level.controlPanel.isPlayerNear(this.player.x, this.player.y)) {
      this._tryActivateControlPanel();
    }
  }

  _activateSwitch(sw) {
    if (!sw.activate()) return;
    this.switchesActivated++;
    this.player.triggerInteract();
    this.audio.playSwitch();
    const pts = Math.round(250 * this.player.spec.scoreMult);
    this.score += pts;
    this.particles.emitSparks(sw.x, sw.y - 50, 20, "#3CD070", 240);
    this.particles.emitPlasma(sw.x, sw.y - 75, 12, "#F5C451");
    this.particles.emitFloatingText(sw.x, sw.y - 105, `SWITCH ON! +${pts}`, "#3CD070");
    this._showFlashBanner(`SWITCH ${this.switchesActivated} / ${this.level.requiredSwitches} ACTIVATED! Electricity flowing!`, 2.2);
  }

  _tryActivateControlPanel() {
    const needCells = Math.max(0, this.level.requiredCells - this.cellsCollected);
    const needSwitches = Math.max(0, this.level.requiredSwitches - this.switchesActivated);

    if (needCells === 0 && needSwitches === 0) {
      this.level.controlPanel.activated = true;
      this.player.triggerInteract();
      this.particles.emitPlasma(this.level.controlPanel.x, this.level.controlPanel.y - 90, 32, "#F5C451");
      this.particles.emitRing(this.level.controlPanel.x, this.level.controlPanel.y - 90, "#3CD070", 160);
      this._completeLevel();
    } else {
      this.audio.playDamage();
      this._showFlashBanner(`Need ${needCells} more Cells & ${needSwitches} more Switches! Hold [A] to go back.`, 2.8);
    }
  }

  _completeLevel() {
    this.audio.playVictory();
    this.player.animState = "victory";

    const timeBonus = this.level.hasTimer ? Math.round(this.timeRemaining * 10) : 300;
    const energyBonus = Math.round(this.energy * 5);
    this.score += timeBonus + energyBonus;

    let stars = 1;
    if (this.energy >= 50) stars = 2;
    if (this.energy >= 75) stars = 3;

    const unlockNotes = [];
    if (this.currentLevelNum === 1) {
      if (!this.progress.level2Unlocked) {
        this.progress.level2Unlocked = true;
        unlockNotes.push("SECTOR 02: SHADOW SUBSTATION UNLOCKED!");
      }
      if (this.charMgr.unlock("ryan")) {
        unlockNotes.push("NEW SPECIALIST UNLOCKED: RYAN!");
      }
      if (stars === 3 && this.charMgr.unlock("nova")) {
        unlockNotes.push("3-STAR BONUS UNLOCKED: NOVA!");
      }
      this.progress.lvl1Best = Math.max(this.progress.lvl1Best, Math.floor(this.score));
      this.progress.lvl1Stars = Math.max(this.progress.lvl1Stars, stars);
    } else {
      if (this.charMgr.unlock("nova")) {
        unlockNotes.push("NEW SPECIALIST UNLOCKED: NOVA!");
      }
      this.progress.lvl2Best = Math.max(this.progress.lvl2Best, Math.floor(this.score));
      this.progress.lvl2Stars = Math.max(this.progress.lvl2Stars, stars);
    }

    this.saveProgress();
    this.ui.showVictory(this, stars, unlockNotes);
    this.setState("LEVEL_COMPLETE");
  }

  _failLevel(reason) {
    this.audio.playGameOver();
    this.player.animState = "defeat";
    this.ui.showGameOver(this, reason);
    this.setState("GAME_OVER");
  }

  _loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTime) / 1000));
    this.lastFrameTime = ts;

    this.update(dt);
    this.render();
    this.input.clearFramePresses();

    requestAnimationFrame((next) => this._loop(next));
  }

  update(dt) {
    if (["MENU", "CHARACTER_SELECT", "LEVEL_SELECT", "TUTORIAL", "SETTINGS", "HELP"].includes(this.state)) {
      this.bg.update(dt, this.particles, "menu", 0);
      this.particles.update(dt);
      this.ui.updateCharacterPreview(dt);
      return;
    }

    if (this.state === "PAUSED") {
      return;
    }

    if (this.state === "LEVEL_COMPLETE" || this.state === "GAME_OVER") {
      this.player.animTime += dt;
      this.bg.update(dt, this.particles, this.currentLevelNum === 2 ? "level2" : "level1", this.cameraX);
      if (this.state === "LEVEL_COMPLETE" && Math.random() < dt * 8) {
        this.particles.emitPlasma(this.cameraX + 200 + Math.random() * 880, 140 + Math.random() * 260, 4, "#F5C451");
      }
      this.particles.update(dt);
      return;
    }

    // PLAYING
    this.levelElapsed += dt;
    if (this.level.hasTimer) {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this._failLevel("Countdown timer expired before power was restored.");
        return;
      }
    }

    if (this.flashBannerTimer > 0) this.flashBannerTimer = Math.max(0, this.flashBannerTimer - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);

    this.player.update(dt, this.input, this.level, this.audio);

    // Smooth horizontal camera follow keeping player ~34% from left edge
    const targetCam = Math.max(0, Math.min(this.level.worldWidth - 1280, this.player.x - 420));
    this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 8);

    this.bg.update(dt, this.particles, this.currentLevelNum === 2 ? "level2" : "level1", this.cameraX);

    // Press E to activate nearby switch or main control panel
    if (this.input.isInteractPressed()) {
      this._tryInteract();
    }

    // Collect Energy Cells (+1 floating effect, chime, score)
    for (const cell of this.level.cells) {
      cell.update(dt);
      if (cell.collidesPlayer(this.player.x, this.player.y, this.player.sliding)) {
        cell.collected = true;
        this.cellsCollected++;
        const pts = Math.round(100 * this.player.spec.scoreMult);
        this.score += pts;
        this.energy = Math.min(100, this.energy + this.player.spec.energyGain);
        this.audio.playCollect();
        this.particles.emitSparks(cell.x, cell.y, 12, "#F5C451", 170);
        this.particles.emitFloatingText(cell.x, cell.y - 18, "+1", "#F5C451");
      }
    }

    // Update switches & control panel
    for (const sw of this.level.switches) sw.update(dt);
    const ready =
      this.cellsCollected >= this.level.requiredCells &&
      this.switchesActivated >= this.level.requiredSwitches;
    this.level.controlPanel.update(dt, ready);

    // Electrical Barriers collision
    for (const b of this.level.barriers) {
      b.update(dt);
      if (b.collidesPlayer(this.player.x, this.player.y, this.player.sliding)) {
        b.hitCooldown = 1.05;
        this.player.triggerDamage(this.player.x < b.x ? -1 : 1);
        this.audio.playDamage();
        this.screenShake = 0.25;
        this.energy = Math.max(0, this.energy - Math.round(18 * this.player.spec.damageMult));
        this.particles.emitSparks(this.player.x, this.player.y - 50, 18, "#FF5232", 220);
      }
    }

    // 3-Second Trailing Shadow Hazard (Level 2)
    if (this.level.hasShadow) {
      this.shadow.record(
        this.levelElapsed,
        this.player.x,
        this.player.y,
        this.player.facing,
        this.player.animState,
        this.player.sliding
      );
      this.shadow.update(dt, this.levelElapsed, this.particles);

      const sDist = this.shadow.distanceTo(this.player.x, this.player.y);
      if (this.shadow.active && sDist < 240) {
        this.audio.playShadowWarning();
      }
      if (this.shadow.collidesPlayer(this.player.x, this.player.y, this.levelElapsed)) {
        this.shadow.hitCooldown = 1.6;
        this.player.triggerShock();
        this.audio.playDamage();
        this.screenShake = 0.35;
        this.energy = Math.max(0, this.energy - Math.round(28 * this.player.spec.damageMult));
        this.particles.emitShadowSmoke(this.player.x, this.player.y, 10);
        this._showFlashBanner("CAUGHT BY THE SHADOW! Sprint forward with [D]!", 2.2);
      }
    }

    this.particles.update(dt);

    if (this.energy <= 0) {
      this._failLevel(
        this.level.hasShadow && this.shadow.distanceTo(this.player.x, this.player.y) < 120
          ? "Overwhelmed by the Trailing Shadow."
          : "Suit shield depleted by electrical barriers."
      );
      return;
    }

    this.ui.updateHUD(this);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.screenShake > 0) {
      const mag = this.screenShake * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    if (["MENU", "CHARACTER_SELECT", "LEVEL_SELECT", "TUTORIAL", "SETTINGS", "HELP"].includes(this.state)) {
      this.bg.renderMenuBackground(ctx);
      this.particles.render(ctx, 0);
      ctx.restore();
      return;
    }

    if (this.level && this.player) {
      const swRatio = Math.min(1, this.switchesActivated / this.level.requiredSwitches);

      // 1. Far & Mid parallax background (screen space)
      this.bg.renderLevelFarAndMid(ctx, this.currentLevelNum, this.cameraX, this.level.worldWidth, swRatio);

      // 2. World-space entities translated by -cameraX
      ctx.save();
      ctx.translate(-this.cameraX, 0);

      this.bg.renderWorldForeground(
        ctx,
        this.currentLevelNum,
        this.cameraX,
        this.level.worldWidth,
        this.level.platforms,
        swRatio
      );

      for (const sw of this.level.switches) {
        sw.render(ctx, sw.isPlayerNear(this.player.x, this.player.y));
      }

      const ready =
        this.cellsCollected >= this.level.requiredCells &&
        this.switchesActivated >= this.level.requiredSwitches;
      const missingText = `NEED ${Math.max(0, this.level.requiredCells - this.cellsCollected)} CELLS & ${Math.max(0, this.level.requiredSwitches - this.switchesActivated)} SWITCHES`;
      this.level.controlPanel.render(
        ctx,
        ready,
        missingText,
        this.level.controlPanel.isPlayerNear(this.player.x, this.player.y)
      );

      for (const cell of this.level.cells) cell.render(ctx);
      for (const b of this.level.barriers) b.render(ctx);

      if (this.level.hasShadow) {
        this.shadow.render(ctx, this.player.spec.id, this.levelElapsed);
      }

      this.player.render(ctx);
      this.particles.render(ctx, this.cameraX);

      ctx.restore();
    }

    ctx.restore();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.conduitGame = new Game();
});
