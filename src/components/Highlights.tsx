"use client";
import { styled } from "@yak/react";
import { type Game, highlights, type Player } from "@/domain/game";
import { useText } from "@/i18n";
import type { Texts } from "@/i18n/en";
import { type TileData, Tiles } from "./Tiles";
import { Heading } from "./ui";

const Section = styled.section`margin-top: 28px;`;

/** The best and worst moments of the game so far. A tile only appears once it has happened. */
export function highlightTiles(game: Game, t: Texts): (TileData & { player: Player })[] {
  const h = highlights(game);
  const tiles: (TileData & { player: Player })[] = [];
  if (h.best) tiles.push({ label: t.highlights.best, value: String(h.best.points), player: h.best.player, detail: t.game.round(h.best.round) });
  if (h.comeback) tiles.push({ label: t.highlights.comeback, value: `+${h.comeback.points}`, player: h.comeback.player, detail: t.highlights.madeUp });
  if (h.bustLoss) tiles.push({ label: t.highlights.bustLoss, value: `\u2212${h.bustLoss.points}`, player: h.bustLoss.player, detail: t.game.round(h.bustLoss.round) });
  if (h.flips) tiles.push({ label: t.highlights.flips, value: `${h.flips.count}\u00d7`, player: h.flips.player });
  if (h.busts) tiles.push({ label: t.highlights.busts, value: `${h.busts.count}\u00d7`, player: h.busts.player });
  return tiles;
}

export function Highlights({ game, rounds }: { game: Game; rounds: number }) {
  const t = useText();
  const tiles = highlightTiles({ ...game, rounds: game.rounds.slice(0, rounds) }, t);
  if (!tiles.length) return null;
  return (
    <Section data-testid="highlights">
      <Heading>{t.highlights.title}</Heading>
      <Tiles tiles={tiles} />
    </Section>
  );
}
