/** One hue per number card, all dark enough to carry cream numerals. */
export const NUMBER_HUES = [
  "#5b6088", "#86602a", "#5f7016", "#b8452c", "#1a7480", "#2b7444", "#85407f",
  "#b23a50", "#3f6b2c", "#a8500f", "#2f5fa3", "#6a4bb0", "#8a3a2c",
];

export const PLAYER_HUES = [
  "#c23a22", "#0d6e6a", "#6a4bb0", "#a8500f", "#2f5fa3", "#85407f", "#4d7020", "#b23a50", "#5b6088",
];

export const numberHue = (n: number) => NUMBER_HUES[n]!;
export const playerHue = (i: number) => PLAYER_HUES[i % PLAYER_HUES.length]!;
