"use client";
import { styled } from "@yak/react";
import Link from "next/link";
import { useState } from "react";
import { type Game, standings, winner } from "@/domain/game";
import { useDate, useText } from "@/i18n";
import { deleteGame, openGame } from "@/store/store";
import { color } from "@/theme/tokens.yak";
import { ConfirmDelete } from "./ConfirmDelete";
import { Icon } from "./icons";
import { IconButton } from "./ui";

const List = styled.ul`display: grid; gap: 8px;`;
const Row = styled.li`
  display: flex;
  align-items: center;
  min-width: 0;
  border: 2px solid ${color.line};
  border-radius: 14px;
  background: ${color.card};
`;
const Open = styled(Link)`
  flex: 1;
  min-width: 0;
  padding: 11px 14px;
  &:active { opacity: 0.6; }
`;
const Main = styled.div`font-weight: 750; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`;
const Sub = styled.div`font-size: 13.5px; color: ${color.inkSoft}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`;

export function GameList({ games, removable }: { games: Game[]; removable?: boolean }) {
  const t = useText();
  const date = useDate();
  const [asking, setAsking] = useState<Game | null>(null);
  return (
    <>
    <List>
      {games.map((g) => {
        const top = standings(g)[0]!;
        return (
          <Row key={g.id}>
            <Open href="/game/" onClick={() => openGame(g.id)}>
              <Main>{winner(g) ? t.home.won(top.player.name, top.total) : t.home.open}</Main>
              <Sub>{date(g.createdAt)}, {g.players.map((p) => p.name).join(", ")}</Sub>
            </Open>
            {removable && (
              <IconButton type="button" aria-label={t.history.remove(date(g.createdAt))} onClick={() => setAsking(g)}>
                <Icon name="trash" size={20} />
              </IconButton>
            )}
          </Row>
        );
      })}
    </List>
    {asking && (
      <ConfirmDelete game={asking} onCancel={() => setAsking(null)}
        onDelete={() => { setAsking(null); deleteGame(asking.id); }} />
    )}
    </>
  );
}
