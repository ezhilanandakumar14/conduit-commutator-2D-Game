/**
 * Renders the top HUD bar showing player status, electricity flow,
 * level number, and commutator alignment progress.
 */
export class Hud {
  constructor() {
    this.level = 1;
  }

  render(ctx, canvasWidth, { player, commutators }) {
    const alignedCount = commutators.filter(
      (c) => c.alignment === c.requiredAlignment
    ).length;
    const activeFlowCount = commutators.filter((c) => c.isConnected).length;
    const totalCount = commutators.length || 1;
    const progress = alignedCount / totalCount;
    const flowRatio = activeFlowCount / totalCount;

    const playerStatus = player.isSprinting
      ? "SPRINTING"
      : player.isMoving
      ? "MOVING"
      : "IDLE";
    const playerColor = player.isSprinting
      ? "#7dd3fc"
      : player.isMoving
      ? "#38bdf8"
      : "#94a3b8";

    const flowLabel =
      flowRatio === 1 ? "FULL DC" : flowRatio > 0 ? "PARTIAL" : "OFFLINE";
    const flowColor =
      flowRatio === 1 ? "#22c55e" : flowRatio > 0 ? "#f59e0b" : "#ef4444";

    ctx.save();

    // Top HUD bar background
    const barW = canvasWidth - 32;
    const barH = 42;
    ctx.fillStyle = "rgba(11, 15, 23, 0.85)";
    ctx.fillRect(16, 14, barW, barH);
    ctx.strokeStyle = "#263044";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 14, barW, barH);

    // 1. Level badge (left)
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(24, 21, 68, 28);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 21, 68, 28);

    ctx.fillStyle = "#e6edf3";
    ctx.font = "700 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`LVL ${String(this.level).padStart(2, "0")}`, 58, 35);

    // 2. Player status
    ctx.fillStyle = playerColor;
    ctx.beginPath();
    ctx.arc(114, 35, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8b949e";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("PLAYER:", 126, 35);

    ctx.fillStyle = playerColor;
    ctx.font = "700 11px monospace";
    ctx.fillText(playerStatus, 180, 35);

    // 3. Electricity flow
    ctx.fillStyle = "#8b949e";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText("DC FLOW:", 285, 35);

    ctx.fillStyle = flowColor;
    ctx.font = "700 11px monospace";
    ctx.fillText(flowLabel, 348, 35);

    // Mini flow bar
    const flowBarX = 415;
    const flowBarY = 29;
    const flowBarW = 84;
    const flowBarH = 12;
    ctx.fillStyle = "#111827";
    ctx.fillRect(flowBarX, flowBarY, flowBarW, flowBarH);
    ctx.fillStyle = flowColor;
    ctx.fillRect(flowBarX + 2, flowBarY + 2, (flowBarW - 4) * flowRatio, flowBarH - 4);
    ctx.strokeStyle = "#334155";
    ctx.strokeRect(flowBarX, flowBarY, flowBarW, flowBarH);

    // 4. Progress (right)
    const progLabel = `PROGRESS: ${alignedCount}/${totalCount}`;
    ctx.fillStyle = "#e6edf3";
    ctx.font = "600 11px monospace";
    ctx.textAlign = "right";
    ctx.fillText(progLabel, canvasWidth - 150, 35);

    const progBarX = canvasWidth - 140;
    const progBarY = 29;
    const progBarW = 112;
    const progBarH = 12;
    ctx.fillStyle = "#111827";
    ctx.fillRect(progBarX, progBarY, progBarW, progBarH);
    ctx.fillStyle = progress === 1 ? "#22c55e" : "#38bdf8";
    ctx.fillRect(progBarX + 2, progBarY + 2, (progBarW - 4) * progress, progBarH - 4);
    ctx.strokeStyle = "#334155";
    ctx.strokeRect(progBarX, progBarY, progBarW, progBarH);

    ctx.restore();
  }
}
