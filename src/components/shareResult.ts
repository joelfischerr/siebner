import { type Game, standings, winner } from "@/domain/game";
import type { Texts } from "@/i18n/en";
import { numberHue, playerHue } from "@/theme/hues";
import { color } from "@/theme/tokens.yak";
import { highlightTiles } from "./Highlights";
import { initial } from "./ui";

const LINK = "bit.ly/siebner";
const W = 1080;
const PAD = 72;
const STAGE = 470;
const TILE = 206;
const GAP = 24;

/** Draws the finished game as a picture, tall enough for any number of players. */
async function drawResult(game: Game, t: Texts, date: string): Promise<Blob> {
  const rows = standings(game);
  const champion = winner(game)!;
  const tiles = highlightTiles(game, t);
  const rowHeight = rows.length > 10 ? 88 : 112;
  const tilesTop = STAGE + 56 + rows.length * rowHeight + 76;
  const tileRows = Math.ceil(tiles.length / 2);
  const height = tilesTop + tileRows * (TILE + GAP) + 150;

  const styles = getComputedStyle(document.documentElement);
  const display = (px: number) => `400 ${px}px ${styles.getPropertyValue("--font-display")}, sans-serif`;
  const body = (px: number, weight = 600) => `${weight} ${px}px ${styles.getPropertyValue("--font-body")}, sans-serif`;
  // The winner screen already uses both fonts. Not fonts.load: it fails if any font in the list is missing,
  // and the list ends with a fallback built on Arial, which Android and Linux don't have.
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const c = canvas.getContext("2d")!;

  const text = (s: string, x: number, y: number, font: string, fill: string = color.ink, align: CanvasTextAlign = "left", max = Infinity) => {
    c.font = font;
    c.fillStyle = fill;
    c.textAlign = align;
    let fitted = s;
    while (c.measureText(fitted).width > max && fitted.length > 1) fitted = `${[...fitted.replace(/…$/, "")].slice(0, -1).join("").trimEnd()}…`;
    c.fillText(fitted, x, y);
    return c.measureText(fitted).width;
  };
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string, line = 5) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = line;
    c.strokeStyle = color.ink;
    if (line) c.stroke();
  };
  const disc = (name: string, hue: number, x: number, y: number, r: number) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = playerHue(hue);
    c.fill();
    c.lineWidth = Math.max(4, r / 12);
    c.strokeStyle = color.ink;
    c.stroke();
    text(initial(name), x, y + r * 0.3, body(r * 0.84, 800), color.card, "center");
  };

  c.fillStyle = color.paper;
  c.fillRect(0, 0, W, height);

  // Winner on a sunburst
  c.save();
  c.beginPath();
  c.rect(0, 0, W, STAGE);
  c.clip();
  c.fillStyle = color.gold;
  c.fillRect(0, 0, W, STAGE);
  c.fillStyle = "rgba(255, 250, 236, 0.5)";
  for (let a = 0; a < 360; a += 18) {
    c.beginPath();
    c.moveTo(W / 2, STAGE / 2);
    c.arc(W / 2, STAGE / 2, W, (a * Math.PI) / 180, ((a + 9) * Math.PI) / 180);
    c.fill();
  }
  c.restore();
  c.fillStyle = color.ink;
  c.fillRect(0, STAGE - 6, W, 6);
  disc(champion.name, champion.color, W / 2, 158, 92);
  const title = `${champion.name} ${t.win.wins}`;
  let size = 88;
  c.font = display(size);
  while (c.measureText(title).width > W - PAD * 2 && size > 44) c.font = display(--size);
  text(title, W / 2, 350, display(size), color.ink, "center");
  text(`${date}, ${t.win.rounds(game.rounds.length)}`, W / 2, 412, body(34), color.ink, "center");

  // Standings
  rows.forEach(({ player, total, rank }, i) => {
    const y = STAGE + 56 + i * rowHeight;
    text(String(rank), PAD + 40, y + 42, body(34, 800), color.inkSoft, "right");
    disc(player.name, player.color, PAD + 96, y + 30, 32);
    const used = text(String(total), W - PAD, y + 46, display(48), color.ink, "right");
    text(player.name, PAD + 148, y + 43, body(38, 750), color.ink, "left", W - PAD * 2 - 148 - used - 30);
    const x = PAD + 148;
    const w = W - PAD - x;
    const bar = rows.length > 10 ? 8 : 14;
    box(x, y + 62, w, bar, bar / 2, color.paperDeep, 0);
    if (total > 0) box(x, y + 62, Math.max(bar, w * Math.min(total / game.target, 1)), bar, bar / 2, playerHue(player.color), 0);
  });

  // Highlights
  if (tiles.length) text(t.highlights.title, PAD, tilesTop - 26, display(38));
  tiles.forEach(({ label, value, player, detail }, i) => {
    const w = (W - PAD * 2 - GAP) / 2;
    const x = PAD + (i % 2) * (w + GAP);
    const y = tilesTop + Math.floor(i / 2) * (TILE + GAP);
    box(x, y, w, TILE, 28, color.card);
    text(label, x + 30, y + 48, body(28), color.inkSoft, "left", w - 60);
    text(value, x + 30, y + 112, display(58));
    disc(player.name, player.color, x + 50, y + 158, 21);
    text(player.name, x + 84, y + 169, body(32, 750), color.ink, "left", w - 114);
    // Only the round fits beside the number. The comeback note is too long and the label says enough.
    if (detail && detail !== t.highlights.madeUp) text(detail, x + w - 30, y + 108, body(26), color.inkSoft, "right");
  });

  // Name plate
  [..."SIEBNER"].forEach((letter, i) => {
    const x = PAD + i * 54;
    const y = height - 112;
    box(x, y, 46, 62, 10, numberHue([3, 4, 5, 11, 9, 10, 7][i]!), 4);
    text(letter, x + 23, y + 44, display(32), color.card, "center");
  });
  text(LINK, W - PAD, height - 78, display(38), color.teal, "right");
  text(t.tagline, W - PAD, height - 38, body(26), color.inkSoft, "right", 520);

  // Not toBlob: the browser may put that off, and the share sheet has to open soon after the tap.
  const data = canvas.toDataURL("image/png").split(",")[1];
  if (!data) throw new Error("no image");
  return new Blob([Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))], { type: "image/png" });
}

/** Opens the phone's share sheet, or saves the picture where sharing files isn't possible. */
export async function shareResult(game: Game, t: Texts, date: string) {
  const blob = await drawResult(game, t, date);
  const name = `siebner-${new Date(game.createdAt).toISOString().slice(0, 10)}.png`;
  const files = [new File([blob], name, { type: "image/png" })];
  if (navigator.canShare?.({ files })) {
    try {
      return await navigator.share({ files });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // Closed by the player.
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
