"use client";

import { SIGNAL_TIERS } from "@/lib/signals";
import { ARCADE_THEMES, type ThemeCategoryId } from "@/lib/themes";
import { formatPercentileRank } from "@/data/percentiles";
import type { RoundResult } from "@/components/ActivePlayStage";

export interface ShareCardPayload {
  results: RoundResult[];
  totalScore: number;
  topPercent: number;
  rankTitle: string;
  rankColor: string;
  packName: string;
  packCode: string;
  themeId?: ThemeCategoryId;
  streak: number;
}

const FALLBACK_ORIGIN = "https://build-your-bridge.vercel.app";

function getLiveOrigin(): { origin: string; hostname: string } {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : FALLBACK_ORIGIN;
  const hostname = origin.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return { origin, hostname };
}

function drawPixelFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  border: string,
  borderWidth = 4
) {
  // Hard drop shadow (16-bit tactile depth)
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(x + 8, y + 8, w, h);

  // Main sharp panel
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);

  // Crisp stepped pixel border
  ctx.strokeStyle = border;
  ctx.lineWidth = borderWidth;
  ctx.strokeRect(x, y, w, h);

  // Subtle top bevel highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(x + borderWidth, y + borderWidth, w - borderWidth * 2, 4);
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
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue with fallback fonts
    }
  }

  const theme = ARCADE_THEMES[payload.themeId ?? "daily"] ?? ARCADE_THEMES.daily;
  const { origin: liveOrigin, hostname: liveHostname } = getLiveOrigin();
  const percentileLabel = formatPercentileRank(payload.topPercent).toUpperCase();
  const maxPossible = Math.max(100, payload.results.length * 100);

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  // 1. Dynamic 16-Bit Retro Theme Background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  // Top ambient theme glow
  const topGlow = ctx.createRadialGradient(W / 2, 0, 40, W / 2, 0, 880);
  topGlow.addColorStop(0, theme.glow);
  topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  // Subtle white dot-matrix overlay
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  for (let x = 28; x < W; x += 32) {
    for (let y = 28; y < H; y += 32) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Faint 2% CRT scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.02)";
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 2);
  }

  // Outer sharp 16-bit arcade frame
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 6;
  ctx.strokeRect(44, 44, W - 88, H - 88);

  // Top accent color stripe inside frame
  ctx.fillStyle = theme.accent;
  ctx.fillRect(47, 47, W - 94, 12);

  // 2. Top Header Strip
  ctx.fillStyle = theme.accent;
  ctx.shadowColor = theme.accent;
  ctx.shadowBlur = 14;
  ctx.fillRect(96, 118, 22, 22);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '400 32px "Press Start 2P", monospace';
  ctx.textAlign = "left";
  ctx.fillText("BRIDGE", 138, 144);

  ctx.fillStyle = "#C4B5DC";
  ctx.font = '700 22px "Space Mono", monospace';
  ctx.textAlign = "right";
  ctx.fillText(
    `${payload.packCode} • ${payload.packName.toUpperCase()}`,
    W - 96,
    138
  );

  // Crisp pixel divider
  ctx.fillStyle = theme.border;
  ctx.fillRect(96, 186, W - 192, 4);

  // 3. Hero Score Block
  ctx.textAlign = "center";
  ctx.fillStyle = theme.accent;
  ctx.font = '400 18px "Press Start 2P", monospace';
  ctx.fillText(`${theme.themeName} • DAILY SIGNAL`, W / 2, 266);

  // Giant 16-Bit Pixel Score
  const scoreStr = `${payload.totalScore}`;
  const maxStr = `/${maxPossible}`;
  ctx.font = '400 116px "Press Start 2P", monospace';
  const scoreW = ctx.measureText(scoreStr).width;
  ctx.font = '700 44px "Space Mono", monospace';
  const maxW = ctx.measureText(maxStr).width;
  const combinedStartX = W / 2 - (scoreW + maxW + 14) / 2;

  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '400 116px "Press Start 2P", monospace';
  ctx.fillText(scoreStr, combinedStartX, 430);

  ctx.fillStyle = "#C4B5DC";
  ctx.font = '700 44px "Space Mono", monospace';
  ctx.fillText(maxStr, combinedStartX + scoreW + 14, 426);

  // Rank Title
  ctx.textAlign = "center";
  ctx.fillStyle = payload.rankColor;
  ctx.font = '400 28px "Press Start 2P", monospace';
  ctx.fillText(payload.rankTitle.toUpperCase(), W / 2, 524);

  // Percentile & Streak Pixel Box (uses formatPercentileRank: TOP <=50% / BOTTOM >50%)
  drawPixelFrame(ctx, 116, 566, W - 232, 82, theme.panel, theme.border, 4);
  ctx.fillStyle = theme.accent;
  ctx.font = '700 26px "Space Mono", monospace';
  ctx.fillText(
    `${percentileLabel}  •  🔥 ${Math.max(1, payload.streak)}D`,
    W / 2,
    617
  );

  // 4. Spoiler-Free Signal Blocks
  ctx.fillStyle = "#9BB0A8";
  ctx.font = '400 16px "Press Start 2P", monospace';
  ctx.fillText("SPOILER-FREE SIGNAL TELEMETRY", W / 2, 728);

  const blockCount = Math.min(5, Math.max(1, payload.results.length));
  const blockW = 156;
  const blockH = 176;
  const gap = 22;
  const totalRowW = blockCount * blockW + (blockCount - 1) * gap;
  const startX = (W - totalRowW) / 2;
  const blockY = 768;

  payload.results.slice(0, 5).forEach((r, idx) => {
    const cfg = SIGNAL_TIERS[r.tier];
    const bx = startX + idx * (blockW + gap);

    drawPixelFrame(ctx, bx, blockY, blockW, blockH, theme.panel, cfg.badgeBorderColor, 4);

    // Inner glowing pixel square
    ctx.fillStyle = cfg.color;
    ctx.shadowColor = cfg.color;
    ctx.shadowBlur = 18;
    ctx.fillRect(bx + 26, blockY + 26, blockW - 52, 76);
    ctx.shadowBlur = 0;

    // Score readout inside block
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '400 22px "Press Start 2P", monospace';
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
    const cardX = 88;
    const cardY = 1024;
    const cardW = W - 176;
    const cardH = 568;

    drawPixelFrame(ctx, cardX, cardY, cardW, cardH, theme.panel, bestCfg.badgeBorderColor, 4);

    // Card Eyebrow
    ctx.textAlign = "left";
    ctx.fillStyle = bestCfg.badgeTextColor;
    ctx.font = '400 18px "Press Start 2P", monospace';
    ctx.fillText(
      `BEST FLEX • ${bestCfg.label} (${best.score} PTS)`,
      cardX + 40,
      cardY + 62
    );

    // 16-Bit Pixel Mini SignalBridge Diagram
    const nodeY = cardY + 124;
    const nodeW = 212;
    const nodeH = 122;
    const leftX = cardX + 36;
    const rightX = cardX + cardW - 36 - nodeW;
    const spanLeft = leftX + nodeW;
    const spanRight = rightX;
    const maxPillW = spanRight - spanLeft - 24;

    // Glowing horizontal pixel beam
    ctx.fillStyle = bestCfg.color;
    ctx.shadowColor = bestCfg.color;
    ctx.shadowBlur = 16;
    ctx.fillRect(spanLeft, nodeY + nodeH / 2 - 5, spanRight - spanLeft, 10);
    ctx.shadowBlur = 0;

    // Left Concept Node
    drawPixelFrame(ctx, leftX, nodeY, nodeW, nodeH, theme.well, theme.border, 4);
    const leftFontSize = best.pair.left.length >= 12 ? 18 : best.pair.left.length >= 9 ? 21 : 24;
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${leftFontSize}px "Space Mono", monospace`;
    ctx.textAlign = "center";
    ctx.fillText(best.pair.left, leftX + nodeW / 2, nodeY + 70);

    // Right Concept Node
    drawPixelFrame(ctx, rightX, nodeY, nodeW, nodeH, theme.well, theme.border, 4);
    const rightFontSize = best.pair.right.length >= 12 ? 18 : best.pair.right.length >= 9 ? 21 : 24;
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${rightFontSize}px "Space Mono", monospace`;
    ctx.fillText(best.pair.right, rightX + nodeW / 2, nodeY + 70);

    // Center Bridge Word Pill — generous horizontal padding & auto-scaled font for 3-word phrases
    const pillWord = (best.answer || "NO LINK").toUpperCase();
    let pillFontSize =
      pillWord.length >= 18 ? 17 : pillWord.length >= 13 ? 20 : 23;
    ctx.font = `700 ${pillFontSize}px "Space Mono", monospace`;

    // Shrink font further if needed so text + 56px padding always fits cleanly inside maxPillW
    while (
      pillFontSize > 13 &&
      ctx.measureText(pillWord).width + 56 > maxPillW
    ) {
      pillFontSize -= 1;
      ctx.font = `700 ${pillFontSize}px "Space Mono", monospace`;
    }

    const measuredTextW = ctx.measureText(pillWord).width;
    const pillW = Math.min(maxPillW, Math.max(180, measuredTextW + 56));
    const pillH = 72;
    const pillX = W / 2 - pillW / 2;
    const pillY = nodeY + nodeH / 2 - pillH / 2;

    drawPixelFrame(ctx, pillX, pillY, pillW, pillH, theme.well, bestCfg.badgeBorderColor, 4);
    ctx.fillStyle = bestCfg.badgeTextColor;
    ctx.textAlign = "center";
    ctx.fillText(pillWord, W / 2, pillY + pillH / 2 + Math.round(pillFontSize * 0.36));

    // AI Verdict Quote
    ctx.fillStyle = "#9BB0A8";
    ctx.font = '400 14px "Press Start 2P", monospace';
    ctx.textAlign = "left";
    ctx.fillText("AI JUDGE VERDICT", cardX + 40, cardY + 324);

    ctx.fillStyle = "#F4F6FA";
    ctx.font = '700 28px "Space Mono", monospace';
    const lines = wrapText(ctx, `“${best.verdict}”`, cardW - 80);
    lines.slice(0, 4).forEach((line, i) => {
      ctx.fillText(line, cardX + 40, cardY + 380 + i * 42);
    });
  }

  // 6. Clean Live Hostname Footer (Zero hardcoded bridge.play)
  ctx.fillStyle = theme.border;
  ctx.fillRect(96, H - 208, W - 192, 4);

  ctx.textAlign = "left";
  ctx.fillStyle = theme.accent;
  ctx.font = '700 28px "Space Mono", monospace';
  ctx.fillText(liveHostname, 96, H - 130);

  ctx.textAlign = "right";
  ctx.fillStyle = "#9BB0A8";
  ctx.font = '400 16px "Press Start 2P", monospace';
  ctx.fillText("BEAT MY RUN", W - 96, H - 132);

  // Convert to PNG Blob
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png", 1)
  );
  if (!blob) throw new Error("Failed to encode PNG");

  const filename = `bridge-result-${payload.totalScore}.png`;
  const file = new File([blob], filename, { type: "image/png" });
  const shareRankText = formatPercentileRank(payload.topPercent);

  // Attempt native Web Share with file on mobile browsers (uses full live https:// URL)
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `BRIDGE — ${payload.totalScore}/${maxPossible}`,
        text: `I scored ${payload.totalScore}/${maxPossible} (${shareRankText}) on BRIDGE. Beat my run at ${liveOrigin}`,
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
