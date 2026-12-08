/**
 * Character definitions, unlock progression, and articulated realistic
 * 2D human character renderer supporting 10 distinct animation states.
 */
const CHARACTERS = [
  {
    id: "alex",
    name: "ALEX",
    role: "INDUSTRIAL EXPLORER",
    portrait: "assets/characters/alex/portrait.svg",
    description:
      "Veteran substation field explorer wearing a reinforced charcoal utility jacket with copper-orange safety harness, insulated gloves, and diagnostic pack.",
    abilityName: "Balanced Dynamics",
    abilityDesc: "Well-rounded speed, +12% wider commutator lock window, and steady +6 energy recovery per connection.",
    stats: { speed: 74, resist: 70, sync: 78 },
    moveSpeed: 300,
    jumpPower: 575,
    damageMult: 1.0,
    lockWindowBonus: 0.12,
    flipCooldown: 0.14,
    scoreMult: 1.0,
    energyGain: 6,
    defaultUnlocked: true,
    unlockText: "Unlocked by default",
  },
  {
    id: "maya",
    name: "MAYA",
    role: "ELECTRICAL ENGINEER",
    portrait: "assets/characters/maya/portrait.svg",
    description:
      "Agile substation systems engineer in a high-visibility molten-orange safety jacket, dark utility trousers, tool harness, and lightweight field satchel.",
    abilityName: "Overdrive Agility",
    abilityDesc: "Highest sprint speed (+20%), higher jump arc, and rapid dodge recovery to outpace Level 2's trailing shadow.",
    stats: { speed: 95, resist: 60, sync: 80 },
    moveSpeed: 360,
    jumpPower: 620,
    damageMult: 1.05,
    lockWindowBonus: 0.08,
    flipCooldown: 0.12,
    scoreMult: 1.05,
    energyGain: 5,
    defaultUnlocked: true,
    unlockText: "Unlocked by default",
  },
  {
    id: "ryan",
    name: "RYAN",
    role: "TECHNICAL SPECIALIST",
    portrait: "assets/characters/ryan/portrait.png",
    description:
      "Heavy-duty substation specialist equipped with an insulated grey-and-copper armored suit, forehead goggles, thick gauntlets, and high-capacity power pack.",
    abilityName: "Arc Shielding",
    abilityDesc: "Reduces all electrical surge, obstacle, and shadow damage by 40% while maintaining steady ground stability.",
    stats: { speed: 62, resist: 98, sync: 72 },
    moveSpeed: 268,
    jumpPower: 550,
    damageMult: 0.6,
    lockWindowBonus: 0.1,
    flipCooldown: 0.15,
    scoreMult: 1.0,
    energyGain: 7,
    defaultUnlocked: false,
    unlockText: "Complete Level 1 or reach 1,200 pts",
  },
  {
    id: "nova",
    name: "NOVA",
    role: "FUTURISTIC TECHNICIAN",
    portrait: "assets/characters/nova/portrait.svg",
    description:
      "High-tech plasma specialist wearing a streamlined charcoal tech-suit threaded with electric-violet conduit seams and twin capacitor cells.",
    abilityName: "Phase Conduit Sync",
    abilityDesc: "+28% wider commutation lock window, ultra-fast brush flipping, and +15% score multiplier on every connection.",
    stats: { speed: 84, resist: 74, sync: 98 },
    moveSpeed: 325,
    jumpPower: 590,
    damageMult: 0.9,
    lockWindowBonus: 0.28,
    flipCooldown: 0.08,
    scoreMult: 1.15,
    energyGain: 6,
    defaultUnlocked: false,
    unlockText: "Complete Level 2 or earn 3 Stars on Level 1",
  },
];

class CharacterManager {
  constructor(unlockedList) {
    this.characters = CHARACTERS;
    this.unlocked = new Set(unlockedList || ["alex", "maya"]);
    this.selectedId = "alex";
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  unlock(id) {
    const added = !this.unlocked.has(id);
    this.unlocked.add(id);
    return added;
  }

  getById(id) {
    return this.characters.find((c) => c.id === id) || this.characters[0];
  }

  getSelected() {
    return this.getById(this.selectedId);
  }

  select(id) {
    if (this.isUnlocked(id)) {
      this.selectedId = id;
      return true;
    }
    return false;
  }
}

/**
 * CharacterRenderer: Draws realistic human proportions, detailed faces,
 * hair, utility jackets, harnesses, backpacks, gloves, trousers, and boots
 * across all 10 animation states with smooth dt interpolation.
 */
class CharacterRenderer {
  static draw(ctx, charId, x, footY, opts = {}) {
    const {
      state = "idle",
      animTime = 0,
      facing = 1,
      scale = 1,
      turnProgress = 0,
      crouching = false,
      flashAlpha = 0,
      ghostMode = false,
    } = opts;

    const specs = CharacterRenderer._getStyle(charId);
    const t = animTime;

    // Compute pose angles & offsets for the 10 animation states
    let bobY = 0;
    let torsoLean = 0;
    let crouchScale = crouching ? 0.72 : 1.0;
    let legL = 0.08;
    let legR = -0.08;
    let kneeL = 0.05;
    let kneeR = 0.05;
    let armL = 0.14;
    let armR = -0.14;
    let elbowL = -0.22;
    let elbowR = -0.25;
    let headTilt = 0;
    let shakeX = 0;
    let flipScaleX = facing;
    let expression = "focus"; // focus | smile | shock | pain | tired

    if (state === "idle") {
      bobY = Math.sin(t * 2.6) * 2.2;
      armL = 0.12 + Math.sin(t * 2.6) * 0.04;
      armR = -0.1 + Math.cos(t * 2.6) * 0.04;
      headTilt = Math.sin(t * 1.3) * 0.04;
    } else if (state === "walk") {
      const cyc = t * 7.5;
      bobY = -Math.abs(Math.sin(cyc)) * 4.5;
      torsoLean = 0.08;
      legL = Math.sin(cyc) * 0.45;
      legR = -Math.sin(cyc) * 0.45;
      kneeL = Math.max(0, -Math.cos(cyc) * 0.42);
      kneeR = Math.max(0, Math.cos(cyc) * 0.42);
      armL = -Math.sin(cyc) * 0.48;
      armR = Math.sin(cyc) * 0.48;
      elbowL = -0.35;
      elbowR = -0.35;
    } else if (state === "run") {
      const cyc = t * 12.2;
      bobY = -Math.abs(Math.sin(cyc)) * 8.5;
      torsoLean = 0.24;
      legL = Math.sin(cyc) * 0.82;
      legR = -Math.sin(cyc) * 0.82;
      kneeL = Math.max(0.1, -Math.cos(cyc) * 0.72);
      kneeR = Math.max(0.1, Math.cos(cyc) * 0.72);
      armL = -Math.sin(cyc) * 0.85;
      armR = Math.sin(cyc) * 0.85;
      elbowL = -0.85;
      elbowR = -0.85;
      headTilt = -0.08;
    } else if (state === "jump") {
      bobY = -4;
      torsoLean = 0.14;
      legL = -0.45;
      legR = 0.52;
      kneeL = 0.75;
      kneeR = 0.48;
      armL = -0.75;
      armR = 0.55;
      elbowL = -0.55;
      elbowR = -0.65;
    } else if (state === "slide") {
      bobY = 46;
      torsoLean = -0.68;
      legL = -1.25;
      kneeL = 0.2;
      legR = 0.55;
      kneeR = 1.45;
      armL = 0.65;
      elbowL = -0.3;
      armR = -0.45;
      elbowR = -0.6;
      headTilt = 0.25;
    } else if (state === "turn") {
      // Smooth 3D-like horizontal turn squash
      flipScaleX = facing * Math.cos(turnProgress * Math.PI);
      if (Math.abs(flipScaleX) < 0.2) flipScaleX = Math.sign(flipScaleX || 1) * 0.2;
      torsoLean = 0.1;
      legL = 0.22;
      legR = -0.22;
    } else if (state === "interact") {
      torsoLean = 0.26;
      bobY = 2;
      armR = -1.25 + Math.sin(t * 16) * 0.22;
      elbowR = -0.25;
      armL = 0.3;
      headTilt = 0.08;
    } else if (state === "shock") {
      shakeX = Math.sin(t * 58) * 4.5;
      bobY = Math.cos(t * 45) * 3;
      torsoLean = -0.22;
      legL = 0.28;
      legR = -0.32;
      armL = -1.05 + Math.sin(t * 32) * 0.2;
      armR = -0.95 - Math.sin(t * 32) * 0.2;
      elbowL = -0.4;
      elbowR = -0.4;
      headTilt = -0.24;
      expression = "shock";
    } else if (state === "damage") {
      torsoLean = -0.28;
      bobY = 4;
      legL = 0.35;
      legR = -0.2;
      armL = -0.55;
      armR = 0.45;
      expression = "pain";
    } else if (state === "victory") {
      bobY = -Math.abs(Math.sin(t * 5)) * 6;
      torsoLean = -0.05;
      legL = 0.16;
      legR = -0.16;
      armR = -2.35 + Math.sin(t * 6) * 0.12;
      elbowR = -0.15;
      armL = 0.25;
      expression = "smile";
    } else if (state === "defeat") {
      bobY = 34;
      torsoLean = 0.42;
      legL = 0.95;
      kneeL = 1.25;
      legR = -0.75;
      kneeR = 1.1;
      armL = 0.45;
      armR = 0.55;
      headTilt = 0.36;
      expression = "tired";
    }

    ctx.save();
    ctx.translate(x + shakeX, footY);

    // Ground contact shadow
    if (!ghostMode) {
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.46)";
      ctx.beginPath();
      ctx.ellipse(0, 2, 26 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.globalAlpha = 0.72;
    }

    ctx.scale(flipScaleX * scale, scale * crouchScale);
    ctx.translate(0, bobY);

    const hipY = -66;
    const shoulderY = hipY - 46;
    const shoulderX = Math.sin(torsoLean) * 44;

    // 1. Back Arm
    CharacterRenderer._drawArm(ctx, shoulderX, shoulderY + 4, armL, elbowL, specs, false, ghostMode);

    // 2. Back Leg
    CharacterRenderer._drawLeg(ctx, -4, hipY, legL, kneeL, specs, false, ghostMode);

    // 3. Backpack (distinct silhouette per character)
    CharacterRenderer._drawBackpack(ctx, shoulderX, shoulderY, torsoLean, specs, ghostMode);

    // 4. Front Leg
    CharacterRenderer._drawLeg(ctx, 4, hipY, legR, kneeR, specs, true, ghostMode);

    // 5. Torso & Utility Jacket with Clothing Folds
    CharacterRenderer._drawTorso(ctx, 0, hipY, shoulderX, shoulderY, torsoLean, specs, ghostMode);

    // 6. Head, Hair, Detailed Face & Expression
    CharacterRenderer._drawHead(ctx, shoulderX + Math.sin(torsoLean) * 8, shoulderY - 8, headTilt, t, specs, expression, ghostMode);

    // 7. Front Arm + Insulated Glove + Tool Glow when interacting
    CharacterRenderer._drawArm(ctx, shoulderX, shoulderY + 4, armR, elbowR, specs, true, ghostMode, state === "interact");

    // Electrical shock arcs overlay
    if (state === "shock" && !ghostMode) {
      ctx.strokeStyle = Math.random() < 0.5 ? "#A56BDB" : "#F5C451";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const sy = -130 + i * 32;
        ctx.moveTo(-26, sy);
        ctx.lineTo(-8 + (Math.random() - 0.5) * 14, sy - 8);
        ctx.lineTo(10 + (Math.random() - 0.5) * 14, sy + 6);
        ctx.lineTo(26, sy - 4);
        ctx.stroke();
      }
    }

    // Damage hit flash
    if (flashAlpha > 0 && !ghostMode) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = `rgba(255, 82, 50, ${flashAlpha})`;
      ctx.fillRect(-55, -180, 110, 190);
    }

    ctx.restore();
  }

  static _getStyle(charId) {
    if (charId === "maya") {
      return {
        id: "maya",
        skin: "#D99B72",
        skinShade: "#A96E4B",
        hair: "#231713",
        hairAccent: "#FF8C32",
        jacket: "#E87A24",
        jacketShade: "#9C4613",
        trim: "#F5C451",
        pants: "#232624",
        boot: "#262321",
        glove: "#202321",
        shoulderW: 15,
        chestW: 13,
        ponytail: true,
      };
    }
    if (charId === "ryan") {
      return {
        id: "ryan",
        skin: "#CE9370",
        skinShade: "#986346",
        hair: "#2E241E",
        hairAccent: "#985B36",
        jacket: "#9B9890",
        jacketShade: "#5E5C56",
        trim: "#985B36",
        pants: "#444643",
        boot: "#362C23",
        glove: "#5E4634",
        shoulderW: 20,
        chestW: 18,
        beard: true,
        goggles: true,
        armored: true,
      };
    }
    if (charId === "nova") {
      return {
        id: "nova",
        skin: "#E4B5A0",
        skinShade: "#AF7C68",
        hair: "#1A1724",
        hairAccent: "#A56BDB",
        jacket: "#24272A",
        jacketShade: "#141618",
        trim: "#A56BDB",
        pants: "#1D2024",
        boot: "#17191C",
        glove: "#25202D",
        shoulderW: 15,
        chestW: 13,
        violetConduit: true,
        bobHair: true,
      };
    }
    // Default: Alex
    return {
      id: "alex",
      skin: "#DFAA86",
      skinShade: "#AA7251",
      hair: "#36241B",
      hairAccent: "#FF8C32",
      jacket: "#2D312F",
      jacketShade: "#1B1E1D",
      trim: "#FF8C32",
      pants: "#282B29",
      boot: "#3B2B20",
      glove: "#4A3425",
      shoulderW: 17,
      chestW: 15,
    };
  }

  static _drawBackpack(ctx, sx, sy, lean, specs, ghost) {
    ctx.save();
    ctx.translate(sx - 10, sy + 4);
    ctx.rotate(lean);
    ctx.fillStyle = ghost ? "#140D16" : "#1C1F1E";
    ctx.strokeStyle = ghost ? "#A56BDB" : specs.trim;
    ctx.lineWidth = 2;
    const bw = specs.armored ? 18 : 13;
    const bh = specs.armored ? 36 : 30;
    ctx.beginPath();
    ctx.roundRect(-bw, 0, bw + 4, bh, 5);
    ctx.fill();
    ctx.stroke();

    if (!ghost) {
      ctx.fillStyle = specs.violetConduit ? "#A56BDB" : "#F5C451";
      ctx.fillRect(-bw + 3, 6, 4, bh - 14);
    }
    ctx.restore();
  }

  static _drawLeg(ctx, hipX, hipY, hipAng, kneeAng, specs, front, ghost) {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(hipAng);

    const thighLen = 30;
    const shinLen = 30;

    // Thigh (Cargo trousers)
    ctx.strokeStyle = ghost ? "#130C15" : front ? specs.pants : "#191B1A";
    ctx.lineWidth = specs.armored ? 15 : 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, thighLen);
    ctx.stroke();

    // Violet seam for Nova
    if (specs.violetConduit && front && !ghost) {
      ctx.strokeStyle = "#A56BDB";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(3, 4);
      ctx.lineTo(3, thighLen - 2);
      ctx.stroke();
    }

    // Knee Joint & Pad
    ctx.translate(0, thighLen);
    ctx.rotate(kneeAng);

    ctx.strokeStyle = ghost ? "#130C15" : front ? specs.pants : "#191B1A";
    ctx.lineWidth = specs.armored ? 13 : 11;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, shinLen);
    ctx.stroke();

    if (front && !ghost) {
      ctx.fillStyle = specs.armored ? "#985B36" : "#2D312F";
      ctx.strokeStyle = specs.trim;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-6, -5, 13, 10, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Rugged Boot
    ctx.translate(0, shinLen);
    ctx.fillStyle = ghost ? "#1B121D" : specs.boot;
    ctx.strokeStyle = ghost ? "#A56BDB" : "#111";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-7, -6, 18, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Copper boot sole trim
    if (!ghost) {
      ctx.fillStyle = specs.trim;
      ctx.fillRect(-6, 4, 16, 2.5);
    }
    ctx.restore();
  }

  static _drawTorso(ctx, hipX, hipY, sx, sy, lean, specs, ghost) {
    ctx.save();
    // Main utility jacket body
    ctx.fillStyle = ghost ? "#160E18" : specs.jacket;
    ctx.strokeStyle = ghost ? "#A56BDB" : "#111413";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - specs.shoulderW, sy);
    ctx.lineTo(sx + specs.shoulderW, sy);
    ctx.lineTo(hipX + specs.chestW, hipY + 4);
    ctx.lineTo(hipX - specs.chestW, hipY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!ghost) {
      // Shoulder yoke / armor trim
      ctx.fillStyle = specs.trim;
      ctx.beginPath();
      ctx.moveTo(sx - specs.shoulderW, sy);
      ctx.lineTo(sx + specs.shoulderW, sy);
      ctx.lineTo(sx + specs.shoulderW - 3, sy + 13);
      ctx.lineTo(sx - specs.shoulderW + 3, sy + 13);
      ctx.closePath();
      ctx.fill();

      // Clothing fold & center zipper detail
      ctx.strokeStyle = specs.jacketShade;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + 2, sy + 10);
      ctx.lineTo(hipX + 2, hipY);
      ctx.stroke();

      if (specs.violetConduit) {
        ctx.strokeStyle = "#A56BDB";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy + 14);
        ctx.lineTo(sx + 6, sy + 22);
        ctx.lineTo(hipX + 4, hipY - 6);
        ctx.stroke();
      }

      // Utility Belt & Buckle
      ctx.fillStyle = "#1E1916";
      ctx.fillRect(hipX - specs.chestW - 1, hipY - 5, specs.chestW * 2 + 2, 8);
      ctx.fillStyle = "#B8B5AC";
      ctx.fillRect(hipX - 4, hipY - 6, 8, 9);
    }
    ctx.restore();
  }

  static _drawArm(ctx, sx, sy, shAng, elAng, specs, front, ghost, sparking = false) {
    ctx.save();
    ctx.translate(sx + (front ? 3 : -4), sy);
    ctx.rotate(shAng);

    const upperLen = 21;
    const foreLen = 20;

    // Upper sleeve
    ctx.strokeStyle = ghost ? "#160E18" : front ? specs.jacket : specs.jacketShade;
    ctx.lineWidth = specs.armored ? 12 : 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, upperLen);
    ctx.stroke();

    // Armored shoulder pad for Ryan
    if (specs.armored && front && !ghost) {
      ctx.fillStyle = "#985B36";
      ctx.beginPath();
      ctx.arc(0, 2, 9, Math.PI, 0);
      ctx.fill();
    }

    ctx.translate(0, upperLen);
    ctx.rotate(elAng);

    ctx.strokeStyle = ghost ? "#160E18" : front ? specs.jacket : specs.jacketShade;
    ctx.lineWidth = specs.armored ? 10 : 8.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, foreLen);
    ctx.stroke();

    // Insulated Glove
    ctx.translate(0, foreLen);
    ctx.fillStyle = ghost ? "#A56BDB" : specs.glove;
    ctx.strokeStyle = specs.trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (sparking && !ghost) {
      ctx.fillStyle = "#F5C451";
      ctx.beginPath();
      ctx.arc(3, 4, 6 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  static _drawHead(ctx, hx, hy, tilt, t, specs, expression, ghost) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tilt);

    // Neck
    ctx.fillStyle = ghost ? "#160E18" : specs.skinShade;
    ctx.fillRect(-5, -4, 10, 12);

    // Flowing ponytail for Maya
    if (specs.ponytail) {
      ctx.save();
      ctx.fillStyle = ghost ? "#160E18" : specs.hair;
      const sway = Math.sin(t * 6) * 4;
      ctx.beginPath();
      ctx.moveTo(-10, -24);
      ctx.quadraticCurveTo(-24, -18 + sway, -22, 0 + sway);
      ctx.quadraticCurveTo(-14, -8, -10, -18);
      ctx.fill();
      ctx.restore();
    }

    // Cranium & Jawline
    ctx.fillStyle = ghost ? "#1A111D" : specs.skin;
    ctx.strokeStyle = ghost ? "#A56BDB" : "#5D3B28";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -17, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (ghost) {
      // Glowing shadow eyes
      ctx.fillStyle = "#FF5232";
      ctx.beginPath();
      ctx.arc(4, -18, 2.5, 0, Math.PI * 2);
      ctx.arc(10, -18, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Facial shading & trimmed jawline beard for Ryan
    if (specs.beard) {
      ctx.fillStyle = "#33261F";
      ctx.beginPath();
      ctx.arc(0, -14, 12.5, 0.45, Math.PI - 0.45);
      ctx.quadraticCurveTo(0, -8, 10, -10);
      ctx.closePath();
      ctx.fill();
    }

    // Eye & Brow (profile-three-quarter facing right)
    ctx.fillStyle = "#F4F0E8";
    ctx.beginPath();
    ctx.ellipse(6, -18, 3.6, expression === "shock" ? 3.5 : 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = specs.id === "nova" ? "#6A3FA0" : "#241913";
    ctx.beginPath();
    ctx.arc(7, -18, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrow
    ctx.strokeStyle = specs.hair;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (expression === "pain") {
      ctx.moveTo(2, -23);
      ctx.lineTo(10, -21);
    } else {
      ctx.moveTo(2, -22);
      ctx.lineTo(10, -23);
    }
    ctx.stroke();

    // Nose & Mouth Expression
    ctx.strokeStyle = specs.skinShade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(11, -18);
    ctx.lineTo(14, -14);
    ctx.lineTo(11, -12);
    ctx.stroke();

    ctx.strokeStyle = "#6F3D2C";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (expression === "smile") {
      ctx.arc(6, -10, 4, 0.1, Math.PI * 0.8);
    } else if (expression === "shock") {
      ctx.ellipse(7, -8, 3, 3.5, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(4, -9);
      ctx.lineTo(10, -9);
    }
    ctx.stroke();

    // Natural Hair Styles
    ctx.fillStyle = specs.hair;
    ctx.beginPath();
    if (specs.bobHair) {
      ctx.moveTo(-14, -10);
      ctx.quadraticCurveTo(-14, -35, 2, -34);
      ctx.quadraticCurveTo(15, -32, 13, -22);
      ctx.quadraticCurveTo(2, -26, -6, -14);
      ctx.closePath();
    } else {
      ctx.arc(-1, -22, 14, Math.PI * 0.9, Math.PI * 2.02);
      ctx.lineTo(6, -24);
      ctx.lineTo(-8, -20);
      ctx.closePath();
    }
    ctx.fill();

    if (specs.bobHair) {
      ctx.strokeStyle = "#A56BDB";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-2, -31);
      ctx.quadraticCurveTo(-7, -22, -7, -12);
      ctx.stroke();
    }

    // Forehead Safety Goggles for Ryan
    if (specs.goggles) {
      ctx.fillStyle = "#5B5852";
      ctx.strokeStyle = "#985B36";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-12, -30, 24, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F5C451";
      ctx.fillRect(2, -29, 9, 5);
    }

    ctx.restore();
  }
}
