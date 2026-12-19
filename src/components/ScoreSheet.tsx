"use client";
import { css, styled } from "@yak/react";
import Link from "next/link";
import { type Game, totalOf } from "@/domain/game";
import { isFlip7, points } from "@/domain/score";
import { useText } from "@/i18n";
import { color } from "@/theme/tokens.yak";
import { BackButton, Disc, Hidden, Screen, TopBar } from "./ui";

const Hint = styled.p`flex: none; padding: 2px 16px 12px; color: ${color.inkSoft};`;
const Scroll = styled.div`
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  border-top: 2px solid ${color.ink};
`;
const Table = styled.table`
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: center;
  font-variant-numeric: tabular-nums;
  & th, & td { min-width: 62px; height: 48px; padding: 0; border-bottom: 1.5px solid ${color.line}; background: ${color.paper}; }
  & thead th { position: sticky; top: 0; z-index: 2; height: 66px; border-bottom: 2px solid ${color.ink}; }
  & tfoot th, & tfoot td {
    position: sticky;
    bottom: 0;
    z-index: 2;
    height: calc(56px + env(safe-area-inset-bottom));
    padding-bottom: env(safe-area-inset-bottom);
    border-top: 2px solid ${color.ink};
    border-bottom: 0;
    background: ${color.paperDeep};
    font-weight: 850;
    font-size: 18px;
  }
  & tr > :first-child { position: sticky; left: 0; z-index: 1; min-width: 56px; width: 56px; font-size: 14px; color: ${color.inkSoft}; border-right: 2px solid ${color.ink}; }
  & thead tr > :first-child, & tfoot tr > :first-child { z-index: 3; }
`;
const Who = styled.div`
  display: grid;
  justify-items: center;
  gap: 3px;
  width: 62px;
  margin: 0 auto;
  padding: 0 3px;
  font-size: 12px;
  font-weight: 750;
  & > span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;
const Cell = styled(Link)<{ $flip: boolean; $bust: boolean }>`
  display: grid;
  place-items: center;
  height: 47px;
  font-weight: 700;
  &:active { background: ${color.paperDeep}; }
  ${({ $flip }) => $flip && css`background: ${color.gold};`}
  ${({ $bust }) => $bust && css`color: ${color.tomato};`}
`;

export function ScoreSheet({ game }: { game: Game }) {
  const t = useText();
  return (
    <Screen>
      <TopBar left={<BackButton fallback="/game/" label={t.back} />} title={t.sheet.title} />
      <Hint>{game.rounds.length ? t.sheet.hint : t.sheet.empty}</Hint>
      <Scroll>
        <Table>
          <thead>
            <tr>
              <th scope="col"><Hidden>{t.sheet.round}</Hidden></th>
              {game.players.map((p) => (
                <th key={p.id} scope="col"><Who><Disc name={p.name} hue={p.color} size={26} /><span>{p.name}</span></Who></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {game.rounds.map((round, i) => (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                {game.players.map((p) => {
                  const e = round[p.id];
                  const bust = e?.kind === "bust";
                  const n = bust ? t.sheet.bust : String(points(e));
                  return (
                    <td key={p.id}>
                      <Cell href={`/game/score/?round=${i + 1}&player=${p.id}`} prefetch={false} $flip={isFlip7(e)} $bust={bust}
                        aria-label={t.sheet.edit(p.name, i + 1, n)}>{bust ? "✕" : n}</Cell>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t.sheet.total}</th>
              {game.players.map((p) => <td key={p.id}>{totalOf(game, p.id)}</td>)}
            </tr>
          </tfoot>
        </Table>
      </Scroll>
    </Screen>
  );
}
