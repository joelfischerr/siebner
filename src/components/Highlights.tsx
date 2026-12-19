"use client";
import { styled } from "@yak/react";
import { type Game, highlights, type Player } from "@/domain/game";
import { useText } from "@/i18n";
import { color, font } from "@/theme/tokens.yak";
import { Disc, Heading } from "./ui";

const Section = styled.section`margin-top: 28px;`;
const Grid = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
`;
const Tile = styled.div`
  min-width: 0;
  padding: 12px 14px;
  border: 2px solid ${color.ink};
  border-radius: 14px;
  background: ${color.card};
`;
const Label = styled.dt`font-size: 13.5px; line-height: 1.25; color: ${color.inkSoft};`;
const Value = styled.dd`margin: 4px 0 6px; font-family: ${font.display}; font-size: 28px; line-height: 1.15;`;
const Who = styled.dd`
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 15px;
  font-weight: 750;
  & > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;
const Detail = styled.dd`margin-top: 3px; font-size: 13px; color: ${color.inkSoft};`;

/** The best and worst moments of the game so far. A tile only appears once it has happened. */
export function Highlights({ game, rounds }: { game: Game; rounds: number }) {
  const t = useText();
  const h = highlights({ ...game, rounds: game.rounds.slice(0, rounds) });
  const tiles: { label: string; value: string; player: Player; detail?: string }[] = [];
  if (h.best) tiles.push({ label: t.highlights.best, value: String(h.best.points), player: h.best.player, detail: t.game.round(h.best.round) });
  if (h.comeback) tiles.push({ label: t.highlights.comeback, value: `+${h.comeback.points}`, player: h.comeback.player, detail: t.highlights.madeUp });
  if (h.bustLoss) tiles.push({ label: t.highlights.bustLoss, value: `\u2212${h.bustLoss.points}`, player: h.bustLoss.player, detail: t.game.round(h.bustLoss.round) });
  if (h.flips) tiles.push({ label: t.highlights.flips, value: `${h.flips.count}\u00d7`, player: h.flips.player });
  if (h.busts) tiles.push({ label: t.highlights.busts, value: `${h.busts.count}\u00d7`, player: h.busts.player });
  if (!tiles.length) return null;
  return (
    <Section data-testid="highlights">
      <Heading>{t.highlights.title}</Heading>
      <Grid>
        {tiles.map(({ label, value, player, detail }) => (
          <Tile key={label}>
            <Label>{label}</Label>
            <Value>{value}</Value>
            <Who><Disc name={player.name} hue={player.color} size={22} /><span>{player.name}</span></Who>
            {detail && <Detail>{detail}</Detail>}
          </Tile>
        ))}
      </Grid>
    </Section>
  );
}
