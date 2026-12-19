"use client";
import { css, keyframes, styled } from "@yak/react";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { draftComplete, type Game, nextMissing, type Player } from "@/domain/game";
import {
  breakdown, type Entry, eraseDigit, FLIP_COUNT, isBlank, isFlip7, lost, type Modifier, MODIFIERS, NUMBERS, points,
  toggleBust, toggleModifier, toggleNumber, typeDigit,
} from "@/domain/score";
import { useText } from "@/i18n";
import { editEntry, finishRound, showToast, snapshot } from "@/store/store";
import { numberHue, playerHue } from "@/theme/hues";
import { color, ease, font } from "@/theme/tokens.yak";
import { Icon } from "./icons";
import { buzz, isCalm } from "./motion";
import { Rolling } from "./Rolling";
import { BackButton, Button, Footer, Hidden, initial, Screen, Switcher, TopBar, useGoBack } from "./ui";
import { usePress } from "./usePress";

const rise = keyframes`from { transform: translateY(28px); opacity: 0; } to { transform: none; opacity: 1; }`;
const enter = keyframes`from { transform: translateX(16px); opacity: 0; } to { transform: none; opacity: 1; }`;
const stamp = keyframes`
  0% { transform: rotate(-9deg) scale(1.9); opacity: 0; }
  60% { transform: rotate(-9deg) scale(0.94); opacity: 1; }
  100% { transform: rotate(-9deg) scale(1); opacity: 1; }
`;
const spin = keyframes`to { transform: rotate(360deg); }`;
const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;

const Sheet = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overscroll-behavior: none;
  animation: ${rise} 240ms ${ease.out};
`;

/* Player strip */
const Strip = styled.div`
  flex: none;
  display: flex;
  gap: 6px;
  padding: 2px 12px 8px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
`;
/* Five narrow chips fit a phone without scrolling. Bigger groups scroll anyway, so names get more room. */
const Chip = styled.button<{ $on: boolean; $hue: string; $wide: boolean }>`
  --hue: ${({ $hue }) => $hue};
  flex: 1 0 62px;
  ${({ $wide }) => $wide && css`flex-basis: 84px;`}
  min-width: 0;
  max-width: 120px;
  height: 48px;
  padding: 0 6px;
  border: 2px solid ${color.ink};
  border-radius: 12px;
  background: ${color.card};
  text-align: center;
  line-height: 1.15;
  ${({ $on }) => $on && css`background: var(--hue); color: ${color.card};`}
`;
const ChipName = styled.span`
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 700;
`;
const ChipScore = styled.span`
  display: block;
  font-size: 15px;
  font-weight: 850;
  font-variant-numeric: tabular-nums;
`;

/* Score panel */
const Panel = styled.section`
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100px;
  margin: 0 12px;
  padding: 0 14px;
  border: 2.5px solid ${color.ink};
  border-radius: 16px;
  background: ${color.paperDeep};
  overflow: hidden;
`;
const Glow = styled.div`
  position: absolute;
  inset: 0;
  background: ${color.gold};
  animation: ${fadeIn} 140ms;
  &::before {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 640px;
    height: 640px;
    margin: -320px;
    border-radius: 50%;
    background: repeating-conic-gradient(rgba(255, 250, 236, 0.5) 0 9deg, transparent 9deg 18deg);
    animation: ${spin} 24s linear infinite;
  }
`;
const Info = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`;
const Name = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${font.display};
  font-size: 19px;
  line-height: 1.35;
  animation: ${enter} 200ms ${ease.out};
`;
const Line = styled.div<{ $alert?: boolean }>`
  display: flex;
  align-items: center;
  height: 34px;
  font-size: 13.5px;
  line-height: 1.2;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  ${({ $alert }) => $alert && css`color: ${color.tomatoDeep};`}
`;
const Pips = styled.div`
  display: flex;
  gap: 4px;
  height: 10px;
`;
const Pip = styled.i`
  width: 18px;
  height: 10px;
  border: 2px solid ${color.ink};
  border-radius: 4px;
  overflow: hidden;
  background: ${color.card};
  &::after {
    content: "";
    display: block;
    height: 100%;
    background: ${color.ink};
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 180ms ${ease.out};
  }
  &[data-on]::after { transform: none; }
`;
const Score = styled.div`position: relative;`;
const BustStamp = styled.div`
  position: relative;
  padding: 2px 12px;
  border: 4px solid ${color.tomato};
  border-radius: 10px;
  color: ${color.tomato};
  background: ${color.card};
  font-family: ${font.display};
  font-size: 27px;
  text-transform: uppercase;
  transform: rotate(-9deg);
  animation: ${stamp} 260ms ${ease.out};
`;

/* Cards and keypad share one box, so switching never moves the layout. */
const Pad = styled.div`
  flex: 1 0 auto;
  min-height: 200px;
  max-height: 500px;
  margin-top: auto;
  display: grid;
  grid-template-rows: repeat(4, minmax(44px, 1fr));
  gap: 7px;
  padding: 10px 12px;
`;
const PadRow = styled.div<{ $cols: number }>`
  display: grid;
  grid-template-columns: repeat(${({ $cols }) => $cols}, minmax(0, 1fr));
  gap: 7px;
`;
const Cap = styled.button<{ $hue: string }>`
  --hue: ${({ $hue }) => $hue};
  position: relative;
  min-width: 0;
  padding: 0 0 4px;
  border-radius: 12px;
  background: ${color.ink};
  touch-action: none;
  &:disabled { opacity: 0.32; cursor: default; }
`;
const CapFace = styled.span`
  position: relative;
  display: grid;
  place-items: center;
  height: 100%;
  border: 2.5px solid ${color.ink};
  border-radius: 12px;
  background: ${color.card};
  color: var(--hue);
  font-family: ${font.display};
  font-size: clamp(23px, 3.8vh, 34px);
  line-height: 1;
  transition: transform 130ms ${ease.spring};
  &[data-small] { font-size: clamp(15px, 4.7vw, 18px); }
  [aria-pressed="true"] > & { background: var(--hue); color: ${color.card}; transform: translateY(3px); }
  :active:not(:disabled) > & { transform: translateY(4px) scale(0.97); transition-duration: 30ms; }
`;
const Holder = styled.span`
  position: absolute;
  display: grid;
  place-items: center;
  top: -6px;
  right: -4px;
  width: 20px;
  height: 20px;
  color: ${color.card};
  font-size: 10px;
  font-weight: 850;
  line-height: 1;
  border: 2px solid ${color.ink};
  border-radius: 50%;
  pointer-events: none;
`;

const Card = memo(function Card({ text, label, hue, on, disabled, small, holder, holderHue, holderInitial, onPress }: {
  text: string; label: string; hue: string; on: boolean; disabled?: boolean; small?: boolean;
  holder?: string; holderHue?: string; holderInitial?: string; onPress: () => void;
}) {
  const press = usePress(onPress);
  return (
    <Cap type="button" $hue={hue} aria-pressed={on} disabled={disabled} aria-label={holder ? `${label}, ${holder}` : label} {...press}>
      <CapFace data-small={small || undefined}>{text}</CapFace>
      {holderHue && <Holder aria-hidden="true" style={{ background: holderHue }}>{holderInitial}</Holder>}
    </Cap>
  );
});

function Key({ label, children, onPress, disabled, small }: {
  label?: string; children: React.ReactNode; onPress: () => void; disabled?: boolean; small?: boolean;
}) {
  const press = usePress(onPress);
  return (
    <Cap type="button" $hue={color.ink} aria-label={label} disabled={disabled} {...press}>
      <CapFace data-small={small || undefined}>{children}</CapFace>
    </Cap>
  );
}

/** A second tap this soon after the player changed was meant for the previous player. */
const DOUBLE_TAP_MS = 350;

export function ScoreEntry({ game, round, startId }: { game: Game; round: number | null; startId: string | null }) {
  const t = useText();
  const goBack = useGoBack(round === null ? "/game/" : "/game/sheet/");
  const entries = round === null ? game.draft : game.rounds[round]!;
  const { players } = game;

  const [currentId, setCurrentId] = useState(
    () => (players.find((p) => p.id === startId) ?? nextMissing(players, entries) ?? players.at(-1)!).id,
  );
  const [mode, setMode] = useState<"cards" | "keypad">(() => (entries[currentId]?.kind === "total" ? "keypad" : "cards"));
  const changedAt = useRef(0);
  const leaving = useRef(false);
  const [before] = useState(() => (round === null ? null : snapshot()));

  const current = players.find((p) => p.id === currentId)!;
  const entry = entries[currentId];
  const parts = breakdown(entry);
  const blank = isBlank(entry);
  const busted = entry?.kind === "bust";
  const numbers = entry?.kind === "cards" ? entry.numbers : [];
  const mods = entry?.kind === "cards" ? entry.mods : [];
  const upcoming = round === null ? nextMissing(players, entries, currentId) : undefined;
  const otherFlip = players.find((p) => p.id !== currentId && isFlip7(entries[p.id]));

  const strip = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);
  useLayoutEffect(() => {
    const box = strip.current;
    const chip = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !chip) return;
    box.scrollTo({
      left: chip.offsetLeft - box.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2,
      behavior: firstScroll.current || isCalm() ? "instant" : "smooth",
    });
    firstScroll.current = false;
  }, [currentId]);

  const flip = parts.flip;
  const wasFlip = useRef(flip);
  useEffect(() => {
    if (flip && !wasFlip.current) buzz([20, 40, 60]);
    wasFlip.current = flip;
  }, [flip]);

  const edit = (change: (e: Entry | undefined) => Entry | undefined) => editEntry(game.id, round, currentId, change);

  function goTo(player: Player) {
    if (player.id === currentId) return;
    changedAt.current = performance.now();
    setCurrentId(player.id);
    const kind = entries[player.id]?.kind;
    if (kind === "total") setMode("keypad");
    else if (kind === "cards" && !isBlank(entries[player.id])) setMode("cards");
  }

  const tooSoon = () => performance.now() - changedAt.current < DOUBLE_TAP_MS;

  function bust() {
    if (tooSoon()) return;
    edit(toggleBust);
    if (busted) return;
    buzz(35);
    if (upcoming) goTo(upcoming);
  }

  function advance() {
    if (tooSoon() || leaving.current) return;
    if (round !== null) {
      leaving.current = true;
      const now = snapshot().games.find((g) => g.id === game.id);
      const old = before?.games.find((g) => g.id === game.id);
      if (before && JSON.stringify(now?.rounds) !== JSON.stringify(old?.rounds)) showToast("corrected", before);
      goBack();
    } else if (upcoming) goTo(upcoming);
    else if (finishRound(game.id)) {
      leaving.current = true;
      goBack();
    }
  }

  function type(digit: number) {
    edit((e) => typeDigit(e, digit) ?? e);
  }

  const holderOf = (m: Modifier) =>
    players.find((p) => {
      const e = entries[p.id];
      return p.id !== currentId && e?.kind === "cards" && e.mods.includes(m);
    });

  let line: string;
  const gone = lost(entry);
  if (busted) line = gone ? t.entry.lost(gone) : t.entry.nothing;
  else if (flip && otherFlip) line = t.entry.flipTaken(otherFlip.name);
  else if (blank) line = mode === "cards" ? t.entry.pick : t.entry.type;
  else if (entry?.kind === "total") line = t.entry.typed;
  else {
    line = [
      numbers.length || parts.doubled ? (parts.doubled ? `${parts.sum} × 2` : `${parts.sum}`) : null,
      parts.plus ? `${parts.plus}` : null,
      flip ? "15" : null,
    ].filter(Boolean).join(" + ");
    if (flip) line = `${t.entry.flip} ${line}`;
  }

  const roundNo = (round ?? game.rounds.length) + 1;
  const full = numbers.length >= FLIP_COUNT;

  return (
    <Screen>
      <TopBar start
        left={<BackButton fallback={round === null ? "/game/" : "/game/sheet/"} label={t.back} icon="down" />}
        title={round === null ? t.entry.title(roundNo) : t.entry.fix(roundNo)}
        right={
          <Switcher label={t.entry.keypadLabel} value={mode} onChange={setMode}
            options={[{ value: "cards", text: t.entry.cards }, { value: "keypad", text: t.entry.keypad, label: t.entry.keypadLabel }]} />
        }
      />
      <Sheet>
        <Strip ref={strip} role="group" aria-label={t.entry.players}>
          {players.map((p) => {
            const e = entries[p.id];
            const empty = isBlank(e);
            const value = empty ? t.entry.missing : e?.kind === "bust" ? t.entry.bust : t.entry.points(points(e));
            return (
              <Chip key={p.id} type="button" $on={p.id === currentId} $hue={playerHue(p.color)} $wide={players.length > 5}
                aria-current={p.id === currentId || undefined} aria-label={`${p.name}, ${value}`} onClick={() => goTo(p)}>
                <ChipName>{p.name}</ChipName>
                <ChipScore>{empty ? "–" : e?.kind === "bust" ? "✕" : points(e)}</ChipScore>
              </Chip>
            );
          })}
        </Strip>

        <Panel data-testid="panel">
          {flip && <Glow />}
          <Info>
            <Name key={currentId}>{current.name}</Name>
            <Line $alert={flip && !!otherFlip}>{line}</Line>
            <Pips role="img" aria-label={t.entry.unique(numbers.length)}>
              {Array.from({ length: FLIP_COUNT }, (_, i) => <Pip key={i} data-on={i < numbers.length || undefined} />)}
            </Pips>
          </Info>
          {busted ? <BustStamp key={currentId}>{t.entry.bust}</BustStamp> : <Score><Rolling value={parts.total} size={54} /></Score>}
          <Hidden aria-live="polite">{`${current.name}: ${busted ? t.entry.bust : t.entry.points(parts.total)}`}</Hidden>
        </Panel>

        {mode === "cards" ? (
          <Pad data-testid="pad">
            {[NUMBERS.slice(0, 5), NUMBERS.slice(5, 10), NUMBERS.slice(10)].map((row) => (
              <PadRow key={row[0]} $cols={row.length}>
                {row.map((n) => (
                  <Card key={n} text={String(n)} label={t.entry.number(n)} hue={numberHue(n)} on={numbers.includes(n)}
                    disabled={full && !numbers.includes(n)} onPress={() => edit((e) => toggleNumber(e, n))} />
                ))}
              </PadRow>
            ))}
            <PadRow $cols={6}>
              {MODIFIERS.map((m) => {
                const holder = holderOf(m);
                return (
                  <Card key={m} small text={m === "x2" ? "×2" : m} hue={m === "x2" ? color.tomato : color.teal}
                    label={m === "x2" ? t.entry.double : t.entry.plus(m.slice(1))} on={mods.includes(m)}
                    holder={holder && t.entry.heldBy(holder.name)} holderHue={holder && playerHue(holder.color)} holderInitial={holder && initial(holder.name)}
                    onPress={() => edit((e) => toggleModifier(e, m))} />
                );
              })}
            </PadRow>
          </Pad>
        ) : (
          <Pad data-testid="pad">
            {[[1, 2, 3], [4, 5, 6], [7, 8, 9]].map((row) => (
              <PadRow key={row[0]} $cols={3}>
                {row.map((n) => <Key key={n} onPress={() => type(n)}>{n}</Key>)}
              </PadRow>
            ))}
            <PadRow $cols={3}>
              <Key small disabled={blank} onPress={() => edit(() => undefined)}>{t.entry.clear}</Key>
              <Key onPress={() => type(0)}>0</Key>
              <Key label={t.entry.erase} disabled={entry?.kind !== "total"} onPress={() => edit(eraseDigit)}><Icon name="erase" /></Key>
            </PadRow>
          </Pad>
        )}
      </Sheet>
      <Footer>
        <Button tone="tomato" onClick={bust} data-testid="bust">{t.entry.bust}</Button>
        <Button grow tone={upcoming && blank ? "plain" : "gold"} onClick={advance} data-testid="next"
          disabled={round === null && !upcoming && !draftComplete(game)}>
          {round !== null ? t.entry.done
            : upcoming ? (blank ? t.entry.skip(upcoming.name) : t.entry.next(upcoming.name))
            : t.entry.finish}
        </Button>
      </Footer>
    </Screen>
  );
}
