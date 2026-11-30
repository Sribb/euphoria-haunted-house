/**
 * "Share your result" on the end card: draws a 1200x630 pixel-art card (the ghosts the player freed, the
 * first-try score and the link) and hands it to the phone's share sheet, or on a laptop downloads it and
 * copies a line with the link. Every finished house becomes an invitation to the next player.
 */
import { candleLit, candleUnlit } from "../art/candle";
import { compileSprite } from "../lib/pixel/compile";
import type { PixelSprite } from "../lib/pixel/types";

export const SITE = "https://euphoria-haunted-house.vercel.app";
const W = 1200, H = 630;
const C = { bg: "#0B0714", surface: "#151024", stone: "#3E3058", violet: "#5C2496", gold: "#FFD47A", ink: "#E6E1D3", muted: "#9C95AE", ghost: "#6FE3E8" };

export type ShareCard = { whole: boolean; ghosts: { name: string; face: PixelSprite }[]; right: number; of: number };

/** Draws a sprite's meshed rectangles at a whole-number scale, so the art stays crisp. */
const sprite = (g: CanvasRenderingContext2D, s: PixelSprite, x: number, y: number, scale: number) => {
  const c = compileSprite(s);
  for (const r of c.rects) {
    g.fillStyle = r.fill;
    g.fillRect(x + r.x * scale, y + r.y * scale, r.w * scale, r.h * scale);
  }
  return { w: c.width * scale, h: c.height * scale };
};

const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, shadow?: string) => {
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  if (shadow) { g.fillStyle = shadow; g.fillText(s, x, y + 5); }
  g.fillStyle = color;
  g.fillText(s, x, y);
};

/** A shared link carries the sharer's score as ?beat=RIGHT-OF, so the friend who opens it is challenged. */
export const challengeLink = (card: ShareCard) => `${SITE}/?beat=${card.right}-${card.of}`;

/** Reads ?beat= from the address. Anything that is not a plausible score is ignored. */
export const readChallenge = (search: string): { right: number; of: number } | null => {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(new URLSearchParams(search).get("beat") ?? "");
  if (!m) return null;
  const right = Number(m[1]), of = Number(m[2]);
  return of >= 1 && of <= 30 && right <= of ? { right, of } : null;
};

/** On the title card: "A friend got 14 of 15 right on the first try. Can you beat it?" */
export const showChallenge = () => {
  const c = readChallenge(location.search);
  const el = document.getElementById("challenge");
  if (!c || !el) return;
  el.textContent = `A friend got ${c.right} of ${c.of} right on the first try. Can you beat it?`;
  el.hidden = false;
};

/** The score line, worded the same way as on the end card. */
export const scoreLine = (card: ShareCard) => `${card.right} of ${card.of} right on the first try`;

export const drawShareCard = async (card: ShareCard): Promise<Blob> => {
  await Promise.all(['96px "Jacquard 12"', '40px "Jersey 10"', '14px "Press Start 2P"'].map((f) => document.fonts.load(f).catch(() => [])));
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  // night sky, a few fixed stars, and a stepped double border in stone and spectral violet
  g.fillStyle = C.bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = C.muted;
  for (const [sx, sy] of [[90, 70], [210, 140], [1040, 90], [1130, 200], [960, 560], [140, 520], [610, 40], [760, 600]]) g.fillRect(sx, sy, 4, 4);
  for (const [inset, color] of [[18, C.stone], [30, C.violet]] as const) {
    g.fillStyle = color;
    g.fillRect(inset, inset, W - 2 * inset, 6);
    g.fillRect(inset, H - inset - 6, W - 2 * inset, 6);
    g.fillRect(inset, inset, 6, H - 2 * inset);
    g.fillRect(W - inset - 6, inset, 6, H - 2 * inset);
  }
  text(g, "EUPHORIA HAUNTED HOUSE", W / 2, 96, '14px "Press Start 2P"', C.muted);
  text(g, card.whole ? "The house is at peace" : "The ghosts are at peace", W / 2, 186, '96px "Jacquard 12"', C.gold, C.violet);
  // the freed ghosts in a row, each over its name
  const n = Math.max(1, card.ghosts.length);
  const slot = Math.min(200, (W - 160) / n);
  card.ghosts.forEach((gh, i) => {
    const cx = W / 2 + (i - (n - 1) / 2) * slot;
    const scale = 4;
    const size = sprite(g, gh.face, 0, -9999, scale);
    sprite(g, gh.face, Math.round(cx - size.w / 2), 380 - size.h, scale);
    text(g, gh.name, cx, 420, '32px "Jersey 10"', C.ink);
  });
  // the score as candles, then in words
  if (card.of > 0) {
    const s = 3, gap = 8, cw = 9 * s;
    const row = card.of * cw + (card.of - 1) * gap;
    for (let i = 0; i < card.of; i++) sprite(g, i < card.right ? candleLit : candleUnlit, Math.round(W / 2 - row / 2 + i * (cw + gap)), 448, s);
    text(g, `${scoreLine(card)}.`, W / 2, 540, '40px "Jersey 10"', C.gold);
  }
  text(g, "Free a ghost: euphoria-haunted-house.vercel.app", W / 2, 588, '34px "Jersey 10"', C.ghost);
  return new Promise((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
};

/** Shares the card. Returns what happened, in words the end card can say. */
export const shareResult = async (card: ShareCard): Promise<string> => {
  const blob = await drawShareCard(card);
  const file = new File([blob], "euphoria-haunted-house.png", { type: "image/png" });
  const line = card.whole
    ? `I freed every ghost in Euphoria Haunted House, ${scoreLine(card)}. Can you beat it?`
    : `I freed ${card.ghosts.length} ghosts in Euphoria Haunted House, ${scoreLine(card)}. Can you beat it?`;
  const link = card.of > 0 ? challengeLink(card) : SITE;
  // phones get their share sheet; a laptop gets the file, which is what people expect there
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: line, url: link });
      return "Shared.";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  try {
    await navigator.clipboard.writeText(`${line} ${link}`);
    return "Image saved, and a line with the link is copied.";
  } catch {
    return "Image saved.";
  }
};
