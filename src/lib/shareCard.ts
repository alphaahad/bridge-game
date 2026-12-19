"use client";

import { SIGNAL_TIERS } from "@/lib/signals";
import type { RoundResult } from "@/components/ActivePlayStage";

export interface ShareCardPayload {
  results: RoundResult[];
  totalScore: number;
  topPercent: number;
  rankTitle: string;
  rankColor: string;
  packName: string;
  packCode: string;
  streak: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateAndShareCard(
  payload: ShareCardPayload
): Promise<"shared" | "downloaded"> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  // 1. Obsidian Background
  ctx.fillStyle = "#0B0D12";
  ctx.fillRect(0, 0, W, H);

  // Subtle radial top emerald glow
  const topGlow = ctx.createRadialGradient(W / 2, 0, 40, W / 2, 0, 860);
  topGlow.addColorStop(0, "rgba(0, 245, 155, 0.12)");
  topGlow.addColorStop(1, "rgba(11, 13, 18, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  // Dot-matrix grid overlay
  ctx.fillStyle = "rgba(136, 146, 168, 0.16)";
  for (let x = 28; x < W; x += 36) {
    for (let y = 28; y < H; y += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer hardware frame
  ctx.strokeStyle = "#252B3B";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 8);
  ctx.stroke();

  // 2. Top Header Strip
  ctx.fillStyle = "#00F59B";
  ctx.shadowColor = "#00F59B";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(112, 132, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#F4F6FA";
  ctx.font = '700 38px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("BRIDGE", 142, 145);

  ctx.fillStyle = "#8892A8";
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.fillText(
    `${payload.packCode} // ${payload.packName.toUpperCase()}`,
    W - 96,
    142
  );

  // Divider
  ctx.strokeStyle = "#252B3B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 192);
  ctx.lineTo(W - 96, 192);
  ctx.stroke();

  // 3. Hero Score Block
  ctx.textAlign = "center";
  ctx.fillStyle = "#8892A8";
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText("DAILY LATERAL SIGNAL SCORE", W / 2, 286);

  ctx.fillStyle = "#F4F6FA";
  ctx.font = '700 176px "JetBrains Mono", monospace';
  ctx.fillText(`${payload.totalScore}`, W / 2 - 74, 466);

  ctx.fillStyle = "#8892A8";
  ctx.font = '500 66px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("/500", W / 2 + 124, 462);

  // Rank Title Pill
  ctx.textAlign = "center";
  ctx.fillStyle = payload.rankColor;
  ctx.font = '700 42px "Space Grotesk", sans-serif';
  ctx.fillText(payload.rankTitle, W / 2, 548);

  // Percentile & Streak Pill
  drawRoundedRect(ctx, 210, 586, W - 420, 74, 6);
  ctx.fillStyle = "#141822";
  ctx.fill();
  ctx.strokeStyle = "#252B3B";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#00F59B";
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(
    `TOP ${payload.topPercent}% OF TODAY'S MINDS  •  🔥 ${Math.max(1, payload.streak)}D`,
    W / 2,
    633
  );

  // 4. Spoiler-Free 5-Span Signal Blocks
  ctx.fillStyle = "#8892A8";
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText("SPOILER-FREE 5-SPAN TELEMETRY", W / 2, 746);

  const blockCount = payload.results.length;
  const blockW = 156;
  const blockH = 176;
  const gap = 24;
  const totalRowW = blockCount * blockW + (blockCount - 1) * gap;
  const startX = (W - totalRowW) / 2;
  const blockY = 786;

  payload.results.forEach((r, idx) => {
    const cfg = SIGNAL_TIERS[r.tier];
    const bx = startX + idx * (blockW + gap);

    drawRoundedRect(ctx, bx, blockY, blockW, blockH, 8);
    ctx.fillStyle = "#141822";
    ctx.fill();
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner color signal square
    drawRoundedRect(ctx, bx + 24, blockY + 24, blockW - 48, 80, 6);
    ctx.fillStyle = cfg.color;
    ctx.shadowColor = cfg.color;
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Score readout inside block
    ctx.fillStyle = "#F4F6FA";
    ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(`${r.score}`, bx + blockW / 2, blockY + 148);
  });

  // 5. Best Flex Spotlight Card
  const best = payload.results.reduce(
    (top, cur) => (cur.score > top.score ? cur : top),
    payload.results[0]
  );

  if (best) {
    const bestCfg = SIGNAL_TIERS[best.tier];
    const cardX = 96;
    const cardY = 1048;
    const cardW = W - 192;
    const cardH = 540;

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fillStyle = "#141822";
    ctx.fill();
    ctx.strokeStyle = bestCfg.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Card Eyebrow
    ctx.textAlign = "left";
    ctx.fillStyle = bestCfg.color;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(
      `BEST FLEX SPOTLIGHT  •  ${bestCfg.label} (${best.score} PTS)`,
      cardX + 44,
      cardY + 64
    );

    // Visual Mini SignalBridge inside Card
    const nodeY = cardY + 132;
    const nodeW = 240;
    const nodeH = 120;
    const leftX = cardX + 44;
    const rightX = cardX + cardW - 44 - nodeW;

    // Connecting glowing beam
    ctx.strokeStyle = bestCfg.color;
    ctx.lineWidth = 6;
    ctx.shadowColor = bestCfg.color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.moveTo(leftX + nodeW, nodeY + nodeH / 2);
    ctx.lineTo(rightX, nodeY + nodeH / 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Left Node
    drawRoundedRect(ctx, leftX, nodeY, nodeW, nodeH, 6);
    ctx.fillStyle = "#0B0D12";
    ctx.fill();
    ctx.strokeStyle = "#343D54";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#F4F6FA";
    ctx.font = '700 28px "Space Grotesk", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(best.pair.left, leftX + nodeW / 2, nodeY + 70);

    // Right Node
    drawRoundedRect(ctx, rightX, nodeY, nodeW, nodeH, 6);
    ctx.fillStyle = "#0B0D12";
    ctx.fill();
    ctx.strokeStyle = "#343D54";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#F4F6FA";
    ctx.fillText(best.pair.right, rightX + nodeW / 2, nodeY + 70);

    // Center Bridge Word Pill
    const pillWord = best.answer || "NO LINK";
    ctx.font = '700 26px "JetBrains Mono", monospace';
    const measuredW = Math.min(300, Math.max(180, ctx.measureText(pillWord).width + 52));
    const pillX = W / 2 - measuredW / 2;
    const pillY = nodeY + nodeH / 2 - 34;

    drawRoundedRect(ctx, pillX, pillY, measuredW, 68, 6);
    ctx.fillStyle = "#0B0D12";
    ctx.fill();
    ctx.strokeStyle = bestCfg.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = bestCfg.color;
    ctx.fillText(pillWord, W / 2, pillY + 44);

    // AI Verdict Quote
    ctx.fillStyle = "#8892A8";
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("AI JUDGE VERDICT", cardX + 44, cardY + 332);

    ctx.fillStyle = "#F4F6FA";
    ctx.font = '500 32px "Space Grotesk", sans-serif';
    const lines = wrapText(ctx, `“${best.verdict}”`, cardW - 88);
    lines.slice(0, 3).forEach((line, i) => {
      ctx.fillText(line, cardX + 44, cardY + 388 + i * 44);
    });
  }

  // 6. Clean bridge.play Footer
  ctx.strokeStyle = "#252B3B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, H - 208);
  ctx.lineTo(W - 96, H - 208);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#00F59B";
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.fillText("bridge.play", 96, H - 132);

  ctx.textAlign = "right";
  ctx.fillStyle = "#8892A8";
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText("CAN YOU BEAT MY RUN?", W - 96, H - 134);

  // Convert to PNG Blob
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png", 1)
  );
  if (!blob) throw new Error("Failed to encode PNG");

  const filename = `bridge-result-${payload.totalScore}.png`;
  const file = new File([blob], filename, { type: "image/png" });

  // Attempt native Web Share with file on mobile browsers
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `BRIDGE — ${payload.totalScore}/500`,
        text: `I scored ${payload.totalScore}/500 (Top ${payload.topPercent}%) on BRIDGE. Beat my run at bridge.play`,
        files: [file],
      });
      return "shared";
    } catch {
      // User dismissed share sheet or unsupported — fall back to download
    }
  }

  // Crisp PNG download fallback
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return "downloaded";
}
