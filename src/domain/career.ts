import { type Game, type Player, standings, winner } from "./game";
import { isFlip7, points } from "./score";

export type Rival = { key: string; name: string; color: number; ahead: number; behind: number };

export type Career = {
  key: string;
  name: string;
  color: number;
  games: number;
  wins: number;
  rounds: number;
  points: number;
  busts: number;
  flips: number;
  best: number;
  /** Most games together first. */
  rivals: Rival[];
};

/** Names are all that links a player from one game to the next, so capitals and spaces don't matter. */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/** Whoever got a made-up name is a different person every evening. Older games used "Player 2". */
export const isPlaceholder = (p: Player) => !!p.alias || /^(player|person) \d+$/.test(nameKey(p.name));

/** Adds up every finished game. Expects the newest game first, so the latest spelling and colour win. */
export function careers(games: Game[]): Career[] {
  const all = new Map<string, Career & { against: Map<string, Rival> }>();

  for (const game of games) {
    const champion = winner(game);
    if (!champion) continue;
    const rows = standings(game).map((s) => ({ ...s, key: nameKey(s.player.name) }));
    // Two people with the same name in one game can't be told apart, so neither is counted.
    const known = rows.filter((r) => !isPlaceholder(r.player) && rows.filter((o) => o.key === r.key).length === 1);

    for (const { player, total, key } of known) {
      let c = all.get(key);
      if (!c) {
        c = { ...identity(key, player), games: 0, wins: 0, rounds: 0, points: 0, busts: 0, flips: 0, best: 0, rivals: [], against: new Map() };
        all.set(key, c);
      }
      c.games++;
      if (player.id === champion.id) c.wins++;
      c.points += total;
      for (const round of game.rounds) {
        const entry = round[player.id];
        c.rounds++;
        c.best = Math.max(c.best, points(entry));
        if (entry?.kind === "bust") c.busts++;
        if (isFlip7(entry)) c.flips++;
      }
      for (const other of known) {
        if (other.key === key) continue;
        const r = c.against.get(other.key) ?? { ...identity(other.key, other.player), ahead: 0, behind: 0 };
        if (total > other.total) r.ahead++;
        if (total < other.total) r.behind++;
        c.against.set(other.key, r);
      }
    }
  }

  return [...all.values()]
    .map(({ against, ...c }) => ({ ...c, rivals: [...against.values()].sort((a, b) => b.ahead + b.behind - a.ahead - a.behind) }))
    .sort((a, b) => b.wins - a.wins || b.wins / b.games - a.wins / a.games || a.name.localeCompare(b.name));
}

const identity = (key: string, player: Player) => ({ key, name: player.name.trim(), color: player.color });
