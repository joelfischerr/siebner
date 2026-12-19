export const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export const MODIFIERS = ["+2", "+4", "+6", "+8", "+10", "x2"] as const;
export const FLIP_COUNT = 7;
export const FLIP_BONUS = 15;
/** Best possible round: (6+7+8+9+10+11+12) x 2, every plus card, and the Flip 7 bonus. */
export const MAX_ROUND = 171;

export type Modifier = (typeof MODIFIERS)[number];

export type Scored =
  | { kind: "cards"; numbers: number[]; mods: Modifier[] }
  | { kind: "total"; points: number };

/** A bust remembers what was entered before it, to show what was lost and to undo a mistake. */
export type Entry = Scored | { kind: "bust"; held?: Scored };

export type Breakdown = {
  sum: number;
  doubled: boolean;
  plus: number;
  flip: boolean;
  total: number;
};

export function isFlip7(entry: Entry | undefined): boolean {
  return entry?.kind === "cards" && entry.numbers.length === FLIP_COUNT;
}

/** Order matters: double the number cards first, then add modifiers, then the bonus. */
export function breakdown(entry: Entry | undefined): Breakdown {
  if (!entry || entry.kind === "bust") {
    return { sum: 0, doubled: false, plus: 0, flip: false, total: 0 };
  }
  if (entry.kind === "total") {
    return { sum: entry.points, doubled: false, plus: 0, flip: false, total: entry.points };
  }
  const sum = entry.numbers.reduce((a, b) => a + b, 0);
  const doubled = entry.mods.includes("x2");
  const plus = entry.mods.reduce((a, m) => (m === "x2" ? a : a + Number(m)), 0);
  const flip = isFlip7(entry);
  return { sum, doubled, plus, flip, total: sum * (doubled ? 2 : 1) + plus + (flip ? FLIP_BONUS : 0) };
}

export const points = (entry: Entry | undefined): number => breakdown(entry).total;

/** Nothing has been entered yet. A typed 0 and a bust both count as entered. */
export function isBlank(entry: Entry | undefined): boolean {
  return !entry || (entry.kind === "cards" && entry.numbers.length === 0 && entry.mods.length === 0);
}

export const lost = (entry: Entry | undefined): number => (entry?.kind === "bust" ? points(entry.held) : 0);

export function toggleBust(entry: Entry | undefined): Entry | undefined {
  if (entry?.kind === "bust") return entry.held;
  return entry && !isBlank(entry) ? { kind: "bust", held: entry } : { kind: "bust" };
}

const asCards = (entry: Entry | undefined) =>
  entry?.kind === "cards" ? entry : { kind: "cards" as const, numbers: [], mods: [] };

export function toggleNumber(entry: Entry | undefined, n: number): Entry {
  const cards = asCards(entry);
  if (cards.numbers.includes(n)) {
    return { ...cards, numbers: cards.numbers.filter((x) => x !== n) };
  }
  if (cards.numbers.length >= FLIP_COUNT) return cards;
  return { ...cards, numbers: [...cards.numbers, n] };
}

export function toggleModifier(entry: Entry | undefined, m: Modifier): Entry {
  const cards = asCards(entry);
  return {
    ...cards,
    mods: cards.mods.includes(m) ? cards.mods.filter((x) => x !== m) : [...cards.mods, m],
  };
}

/** Returns null when the digit would exceed the highest possible round. */
export function typeDigit(entry: Entry | undefined, digit: number): Entry | null {
  const next = (entry?.kind === "total" ? entry.points : 0) * 10 + digit;
  return next > MAX_ROUND ? null : { kind: "total", points: next };
}

export function eraseDigit(entry: Entry | undefined): Entry | undefined {
  if (entry?.kind !== "total" || entry.points < 10) return undefined;
  return { kind: "total", points: Math.floor(entry.points / 10) };
}
