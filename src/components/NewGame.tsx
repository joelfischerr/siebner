"use client";
import { styled } from "@yak/react";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { isPlaceholder } from "@/domain/career";
import { DEFAULT_TARGET, type Game, MAX_PLAYERS, MIN_PLAYERS, NAME_LENGTH, type Player } from "@/domain/game";
import { useText } from "@/i18n";
import { newId } from "@/store/store";
import { PLAYER_HUES, playerHue } from "@/theme/hues";
import { color, font } from "@/theme/tokens.yak";
import { Icon } from "./icons";
import { isCalm } from "./motion";
import { BackButton, Body, Button, Footer, Heading, IconButton, initial, Screen, TopBar } from "./ui";

const ROW = 60;
const TARGET_STEP = 50;

const Order = styled.p`margin: 2px 0 12px; font-size: 14px; color: ${color.inkSoft};`;
const List = styled.ol`position: relative;`;
const Row = styled.li`
  position: relative;
  display: flex;
  align-items: center;
  height: ${ROW}px;
  padding-bottom: 8px;
  &[data-shift] { transition: transform 180ms ease-out; }
  &[data-drag] { z-index: 2; }
`;
const RowBox = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  min-width: 0;
  border: 2px solid ${color.ink};
  border-radius: 14px;
  background: ${color.card};
  [data-drag] > & { box-shadow: 0 6px 0 rgba(29, 34, 89, 0.25); }
`;
const Grip = styled.button`
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 100%;
  color: ${color.inkSoft};
  touch-action: none;
`;
const Colour = styled.button`
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 100%;
  & > span {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 2px solid ${color.ink};
    border-radius: 50%;
    color: ${color.card};
    font-size: 14px;
    font-weight: 800;
    transition: transform 100ms;
  }
  &:active > span { transform: scale(0.85); }
`;
const Field = styled.input`
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0 6px;
  border: 0;
  background: none;
  font-size: 17px;
  font-weight: 700;
  &::placeholder { color: ${color.inkSoft}; opacity: 1; font-weight: 550; }
  &:focus { outline: none; }
  &:focus-visible { outline: none; }
`;
const Add = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 52px;
  border: 2px dashed ${color.inkSoft};
  border-radius: 14px;
  font-weight: 750;
  &:active { background: ${color.paperDeep}; }
`;
const Chips = styled.div`display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;`;
const Recent = styled.button`
  min-height: 44px;
  max-width: 100%;
  padding: 0 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border: 2px solid ${color.line};
  border-radius: 22px;
  background: ${color.card};
  font-weight: 700;
  &:active { background: ${color.paperDeep}; }
`;
const Section = styled.section`margin-top: 26px;`;
const Target = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;
const Stepper = styled.div`
  display: flex;
  align-items: center;
  border: 2px solid ${color.ink};
  border-radius: 14px;
  background: ${color.card};
  & > output { width: 64px; text-align: center; font-family: ${font.display}; font-size: 20px; }
`;

type Drag = { id: string; from: number; to: number; dy: number };

const freeColor = (taken: number[]) => {
  const free = PLAYER_HUES.findIndex((_, i) => !taken.includes(i));
  return free === -1 ? taken.length % PLAYER_HUES.length : free;
};

/** fallback is the made-up name used if none is entered. */
type Seat = { id: string; name: string; color: number; fallback: string };

function pickFallback(seats: Seat[], pseudonyms: string[]) {
  const free = pseudonyms.filter((n) => !seats.some((s) => s.fallback === n || s.name.trim() === n));
  return free[Math.floor(Math.random() * free.length)]!;
}

const seat = (seats: Seat[], pseudonyms: string[], name = "", hue = freeColor(seats.map((s) => s.color))): Seat =>
  ({ id: newId(), name, color: hue, fallback: pickFallback(seats, pseudonyms) });

export function NewGame({ games, onStart }: { games: Game[]; onStart: (players: Player[], target: number) => void }) {
  const t = useText();
  const { pseudonyms } = t.setup;
  const [players, setPlayers] = useState<Seat[]>(() => {
    const list: Seat[] = [];
    // The same people as last time. Anyone without a real name gets a new made-up one.
    for (const p of games[0]?.players ?? []) list.push(seat(list, pseudonyms, isPlaceholder(p) ? "" : p.name, p.color));
    while (list.length < (games[0] ? MIN_PLAYERS : 3)) list.push(seat(list, pseudonyms));
    return list;
  });
  const [target, setTarget] = useState(games[0]?.target ?? DEFAULT_TARGET);
  const [drag, setDrag] = useState<Drag | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const live = useRef<{ y: number; startY: number; startScroll: number; drag: Drag; frame: number; pointer: number } | null>(null);
  const started = useRef(false);

  const names = new Set(players.map((p) => p.name.trim().toLowerCase()));
  const recent = [...new Set(games.flatMap((g) => g.players.filter((p) => !isPlaceholder(p)).map((p) => p.name)))]
    .filter((n) => !names.has(n.trim().toLowerCase()))
    .slice(0, 12);
  const label = (p: Seat) => p.name.trim() || p.fallback;

  const change = (id: string, patch: Partial<Seat>) =>
    setPlayers((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const fields = () => [...(list.current?.querySelectorAll("input") ?? [])];

  function add() {
    // Focus has to happen inside the tap, or iOS won't open the keyboard.
    flushSync(() => setPlayers((all) => (all.length < MAX_PLAYERS ? [...all, seat(all, pseudonyms)] : all)));
    fields().at(-1)?.focus();
  }

  function addRecent(name: string) {
    setPlayers((all) => {
      const gap = all.findIndex((p) => !p.name.trim());
      if (gap >= 0) return all.map((p, i) => (i === gap ? { ...p, name } : p));
      return all.length < MAX_PLAYERS ? [...all, seat(all, pseudonyms, name)] : all;
    });
  }

  function cycleColor(p: Seat) {
    const taken = new Set(players.filter((o) => o.id !== p.id).map((o) => o.color));
    for (let step = 1; step <= PLAYER_HUES.length; step++) {
      const next = (p.color + step) % PLAYER_HUES.length;
      if (!taken.has(next) || taken.size >= PLAYER_HUES.length) return change(p.id, { color: next });
    }
  }

  function onEnter(e: KeyboardEvent, index: number) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const next = fields()[index + 1];
    if (next) next.focus();
    else if (players[index]?.name.trim() && players.length < MAX_PLAYERS) add();
    else (e.target as HTMLElement).blur();
  }

  const reorder = (from: number, to: number) =>
    setPlayers((all) => {
      const next = [...all];
      const [row] = next.splice(from, 1);
      next.splice(to, 0, row!);
      return next;
    });

  function tick() {
    const s = live.current;
    const box = body.current;
    if (!s || !box) return;
    const { top, bottom } = box.getBoundingClientRect();
    const edge = 56;
    if (s.y < top + edge) box.scrollTop -= Math.ceil((top + edge - s.y) / 6);
    else if (s.y > bottom - edge) box.scrollTop += Math.ceil((s.y - bottom + edge) / 6);
    const raw = s.y - s.startY + box.scrollTop - s.startScroll;
    const dy = Math.max(-s.drag.from * ROW, Math.min((players.length - 1 - s.drag.from) * ROW, raw));
    const to = s.drag.from + Math.round(dy / ROW);
    if (dy !== s.drag.dy) {
      s.drag = { ...s.drag, dy, to };
      setDrag(s.drag);
    }
    s.frame = requestAnimationFrame(tick);
  }

  function grab(e: PointerEvent, index: number) {
    if (e.button !== 0 || live.current) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    e.currentTarget.setPointerCapture(e.pointerId);
    const first: Drag = { id: players[index]!.id, from: index, to: index, dy: 0 };
    live.current = {
      y: e.clientY, startY: e.clientY, startScroll: body.current!.scrollTop, drag: first, pointer: e.pointerId,
      frame: requestAnimationFrame(tick),
    };
    setDrag(first);
  }

  function drop(e: PointerEvent) {
    const s = live.current;
    if (!s || s.pointer !== e.pointerId) return;
    live.current = null;
    cancelAnimationFrame(s.frame);
    const { id, from, to, dy } = s.drag;
    flushSync(() => {
      setDrag(null);
      if (to !== from) reorder(from, to);
    });
    const row = list.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);
    const rest = dy - (to - from) * ROW;
    if (row && rest && !isCalm()) {
      row.animate([{ transform: `translateY(${rest}px)` }, { transform: "none" }], { duration: 160, easing: "ease-out" });
    }
  }

  useEffect(() => () => {
    if (live.current) cancelAnimationFrame(live.current.frame);
    live.current = null;
  }, []);

  const shift = (i: number) => {
    if (!drag) return undefined;
    if (players[i]!.id === drag.id) return `translateY(${drag.dy}px)`;
    if (i > drag.from && i <= drag.to) return `translateY(${-ROW}px)`;
    if (i < drag.from && i >= drag.to) return `translateY(${ROW}px)`;
    return "translateY(0)";
  };

  return (
    <Screen>
      <TopBar left={<BackButton fallback="/" label={t.back} />} title={t.setup.title} />
      <Body ref={body}>
        <Heading>{t.setup.players}</Heading>
        <Order>{t.setup.order}</Order>
        <List ref={list}>
          {players.map((p, i) => (
            <Row key={p.id} data-id={p.id} data-drag={drag?.id === p.id || undefined}
              data-shift={(drag && drag.id !== p.id) || undefined} style={{ transform: shift(i) }}>
              <RowBox>
                <Grip type="button" aria-label={t.setup.move(label(p))}
                  onPointerDown={(e) => grab(e, i)}
                  onPointerMove={(e) => { if (live.current?.pointer === e.pointerId) live.current.y = e.clientY; }}
                  onPointerUp={drop} onPointerCancel={drop}
                  onKeyDown={(e) => {
                    const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : -1;
                    if (to < 0 || to >= players.length) return;
                    e.preventDefault();
                    const grip = e.currentTarget;
                    flushSync(() => reorder(i, to));
                    grip.focus();
                  }}>
                  <Icon name="grip" size={20} />
                </Grip>
                <Colour type="button" aria-label={t.setup.color(label(p))} onClick={() => cycleColor(p)}>
                  <span style={{ background: playerHue(p.color) }}>{initial(label(p))}</span>
                </Colour>
                <Field value={p.name} placeholder={p.fallback} aria-label={t.setup.name(i + 1)} maxLength={NAME_LENGTH}
                  autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="next"
                  onChange={(e) => change(p.id, { name: e.target.value })} onKeyDown={(e) => onEnter(e, i)} />
                <IconButton type="button" aria-label={t.setup.remove(label(p))} disabled={players.length <= MIN_PLAYERS}
                  onClick={() => setPlayers((all) => (all.length > MIN_PLAYERS ? all.filter((o) => o.id !== p.id) : all))}>
                  <Icon name="close" size={18} />
                </IconButton>
              </RowBox>
            </Row>
          ))}
        </List>
        {players.length < MAX_PLAYERS && <Add type="button" onClick={add}><Icon name="plus" size={20} />{t.setup.add}</Add>}
        {recent.length > 0 && (
          <Section>
            <Heading>{t.setup.recent}</Heading>
            <Chips>{recent.map((n) => <Recent key={n} type="button" onClick={() => addRecent(n)}>{n}</Recent>)}</Chips>
          </Section>
        )}
        <Section>
          <Target>
            <Heading>{t.setup.target}</Heading>
            <Stepper>
              <IconButton type="button" aria-label={t.setup.less} disabled={target <= TARGET_STEP} onClick={() => setTarget((n) => Math.max(TARGET_STEP, n - TARGET_STEP))}><Icon name="minus" size={20} /></IconButton>
              <output aria-live="polite">{target}</output>
              <IconButton type="button" aria-label={t.setup.more} disabled={target >= 950} onClick={() => setTarget((n) => Math.min(950, n + TARGET_STEP))}><Icon name="plus" size={20} /></IconButton>
            </Stepper>
          </Target>
        </Section>
      </Body>
      <Footer>
        <Button grow data-testid="start" onClick={() => {
          if (started.current) return;
          started.current = true;
          onStart(players.map((p) => ({ id: p.id, name: label(p), color: p.color, ...(!p.name.trim() && { alias: true }) })), target);
        }}>{t.setup.start}</Button>
      </Footer>
    </Screen>
  );
}
