import { type Entry, isBlank, isFlip7, points } from "./score";

export type Player = { id: string; name: string; color: number };
export type Round = Record<string, Entry>;

export type Game = {
  id: string;
  createdAt: number;
  updatedAt: number;
  target: number;
  /** In seating order. The first player deals the first round. */
  players: Player[];
  rounds: Round[];
  /** The round being entered right now. Saved on every tap. */
  draft: Round;
};

export type Standing = { player: Player; total: number; rank: number; last: Entry | undefined };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 18;
export const DEFAULT_TARGET = 200;

export function totalOf(game: Game, playerId: string, rounds = game.rounds.length): number {
  let total = 0;
  for (let i = 0; i < rounds; i++) total += points(game.rounds[i]?.[playerId]);
  return total;
}

/** Highest first. Equal totals share a rank and keep seating order. */
export function standings(game: Game, rounds = game.rounds.length): Standing[] {
  const rows = game.players.map((player) => ({
    player,
    total: totalOf(game, player.id, rounds),
    last: game.rounds[rounds - 1]?.[player.id],
  }));
  rows.sort((a, b) => b.total - a.total);
  return rows.map((row) => ({ ...row, rank: rows.findIndex((r) => r.total === row.total) + 1 }));
}

/** The winner, or null while the game is open. A tie for the lead means another round. */
export function winner(game: Game): Player | null {
  const [first, second] = standings(game);
  if (!first || first.total < game.target || first.total === second?.total) return null;
  return first.player;
}

/** Players sharing the lead at or above the target, which forces another round. */
export function tiedLeaders(game: Game): Player[] {
  const rows = standings(game);
  const top = rows[0];
  if (!top || top.total < game.target) return [];
  const tied = rows.filter((r) => r.total === top.total);
  return tied.length > 1 ? tied.map((r) => r.player) : [];
}

export function dealer(game: Game): Player {
  return game.players[game.rounds.length % game.players.length]!;
}

export const hasDraft = (game: Game) => game.players.some((p) => !isBlank(game.draft[p.id]));

export const draftComplete = (game: Game) => game.players.every((p) => !isBlank(game.draft[p.id]));

/** The next player without a score, searching onwards from the given one and wrapping around. */
export function nextMissing(players: Player[], round: Round, fromId?: string): Player | undefined {
  const start = players.findIndex((p) => p.id === fromId);
  for (let i = 1; i <= players.length; i++) {
    const p = players[(start + i) % players.length]!;
    if (p.id !== fromId && isBlank(round[p.id])) return p;
  }
  return undefined;
}

export type Awards = {
  best: { player: Player; points: number } | null;
  busts: { player: Player; count: number } | null;
  flips: { player: Player; count: number } | null;
};

/** Counted awards are left out on a tie, because naming one of several would be wrong. */
export function awards(game: Game): Awards {
  const most = (test: (e: Entry | undefined) => boolean) => {
    const counts = game.players
      .map((player) => ({ player, count: game.rounds.filter((r) => test(r[player.id])).length }))
      .sort((a, b) => b.count - a.count);
    const [a, b] = counts;
    return a && a.count > 0 && a.count !== b?.count ? a : null;
  };
  let best: Awards["best"] = null;
  for (const round of game.rounds) {
    for (const player of game.players) {
      const p = points(round[player.id]);
      if (p > (best?.points ?? 0)) best = { player, points: p };
    }
  }
  return { best, busts: most((e) => e?.kind === "bust"), flips: most(isFlip7) };
}
