import { expect, it } from "vitest";
import { NUMBER_HUES, PLAYER_HUES } from "./hues";
import { color } from "./tokens.yak";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

const pairs: [string, string][] = [
  ...[...NUMBER_HUES, ...PLAYER_HUES].map((h): [string, string] => [h, color.card]),
  [color.ink, color.paper], [color.ink, color.gold], [color.inkSoft, color.paper], [color.inkSoft, color.paperDeep],
  [color.teal, color.paper], [color.card, color.tomato], [color.tomato, color.paper], [color.card, color.teal],
];

it.each(pairs)("%s on %s meets AA", (a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5));
