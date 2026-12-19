import { DEFAULT_TARGET, type Game, MAX_PLAYERS, MIN_PLAYERS, type Player, type Round } from "@/domain/game";
import { type Entry, FLIP_COUNT, MAX_ROUND, type Modifier, MODIFIERS } from "@/domain/score";

/** Saved data can be old, hand-edited or cut short. Anything unreadable is rejected, never guessed. */
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

export function parseEntry(v: unknown): Entry | null {
  if (!isObject(v)) return null;
  if (v.kind === "bust") {
    const held = v.held === undefined ? null : parseEntry(v.held);
    return held && held.kind !== "bust" ? { kind: "bust", held } : { kind: "bust" };
  }
  if (v.kind === "total") return isInt(v.points, 0, MAX_ROUND) ? { kind: "total", points: v.points } : null;
  if (v.kind !== "cards" || !Array.isArray(v.numbers) || !Array.isArray(v.mods)) return null;
  const numbers = v.numbers as unknown[];
  const mods = v.mods as unknown[];
  if (numbers.length > FLIP_COUNT || new Set(numbers).size !== numbers.length || new Set(mods).size !== mods.length) return null;
  if (!numbers.every((n) => isInt(n, 0, 12)) || !mods.every((m) => MODIFIERS.includes(m as Modifier))) return null;
  return { kind: "cards", numbers: numbers as number[], mods: mods as Modifier[] };
}

function parseRound(v: unknown, players: Player[], complete: boolean): Round | null {
  if (!isObject(v)) return null;
  const round: Round = {};
  for (const { id } of players) {
    if (v[id] === undefined && !complete) continue;
    const entry = parseEntry(v[id]);
    if (!entry) return null;
    round[id] = entry;
  }
  return round;
}

export function parseGame(v: unknown): Game | null {
  if (!isObject(v) || typeof v.id !== "string" || !Array.isArray(v.players) || !Array.isArray(v.rounds)) return null;
  if (v.players.length < MIN_PLAYERS || v.players.length > MAX_PLAYERS) return null;
  const players: Player[] = [];
  for (const p of v.players as unknown[]) {
    if (!isObject(p) || typeof p.id !== "string" || typeof p.name !== "string") return null;
    players.push({ id: p.id, name: p.name, color: isInt(p.color, 0, 99) ? p.color : 0, ...(p.alias === true && { alias: true }) });
  }
  if (new Set(players.map((p) => p.id)).size !== players.length) return null;
  const rounds: Round[] = [];
  for (const r of v.rounds as unknown[]) {
    const round = parseRound(r, players, true);
    if (!round) return null;
    rounds.push(round);
  }
  const createdAt = typeof v.createdAt === "number" ? v.createdAt : 0;
  return {
    id: v.id,
    createdAt,
    updatedAt: typeof v.updatedAt === "number" ? v.updatedAt : createdAt,
    target: isInt(v.target, 1, 100_000) ? v.target : DEFAULT_TARGET,
    players,
    rounds,
    draft: parseRound(v.draft, players, false) ?? {},
  };
}
