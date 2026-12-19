"use client";
import { keyframes, styled } from "@yak/react";
import { useEffect, useRef } from "react";
import { type Game, standings, winner } from "@/domain/game";
import { useDate, useText } from "@/i18n";
import { color, ease } from "@/theme/tokens.yak";
import { Button, Heading } from "./ui";

const pop = keyframes`from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: none; }`;
const fade = keyframes`from { opacity: 0; } to { opacity: 1; }`;

const Box = styled.dialog`
  width: calc(100% - 40px);
  max-width: 360px;
  margin: auto;
  border: 2.5px solid ${color.ink};
  border-radius: 20px;
  background: ${color.paper};
  color: ${color.ink};
  &:focus { outline: none; }
  &[open] { animation: ${pop} 200ms ${ease.out}; }
  &::backdrop { background: rgba(29, 34, 89, 0.55); animation: ${fade} 160ms; }
`;
const Content = styled.div`padding: 20px;`;
const Summary = styled.p`
  margin: 8px 0 20px;
  overflow-wrap: anywhere;
  & > strong { display: block; font-weight: 750; }
  & > small { font-size: 14px; color: ${color.inkSoft}; }
`;
const Actions = styled.div`display: flex; flex-direction: column; gap: 10px;`;

/** Asks before deleting. Esc, the back gesture and a tap outside all cancel. */
export function ConfirmDelete({ game, onCancel, onDelete }: { game: Game; onCancel: () => void; onDelete: () => void }) {
  const t = useText();
  const date = useDate();
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = box.current;
    el?.showModal();
    // Otherwise Safari outlines the first button, as if it were already chosen.
    el?.focus();
    return () => el?.close();
  }, []);
  const top = standings(game)[0]!;
  return (
    <Box ref={box} tabIndex={-1} aria-labelledby="confirm-delete" onCancel={(e) => { e.preventDefault(); onCancel(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <Content>
        <Heading id="confirm-delete">{t.history.ask}</Heading>
        <Summary>
          <strong>{winner(game) ? t.home.won(top.player.name, top.total) : t.home.open}</strong>
          <small>{date(game.createdAt)}, {game.players.map((p) => p.name).join(", ")}</small>
        </Summary>
        <Actions>
          <Button tone="tomato" onClick={onDelete}>{t.history.confirm}</Button>
          <Button tone="plain" onClick={onCancel}>{t.history.cancel}</Button>
        </Actions>
      </Content>
    </Box>
  );
}
