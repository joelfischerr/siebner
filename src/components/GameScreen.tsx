"use client";
import { css, keyframes, styled } from "@yak/react";
import { useEffect, useRef, useState } from "react";
import { awards, dealer, type Game, hasDraft, standings, tiedLeaders, winner } from "@/domain/game";
import { isFlip7, points } from "@/domain/score";
import { useLang, useText } from "@/i18n";
import { clearReveal, markHintSeen, pendingReveal, rematch, useStore } from "@/store/store";
import { PLAYER_HUES, playerHue } from "@/theme/hues";
import { color, ease, font } from "@/theme/tokens.yak";
import { Icon } from "./icons";
import { buzz, isCalm, useSlide } from "./motion";
import { Rolling } from "./Rolling";
import { Body, Button, ButtonLink, Disc, Footer, Heading, IconLink, Screen, TopBar } from "./ui";

const pop = keyframes`
  from { transform: scale(0.4); opacity: 0; }
  60% { transform: scale(1.12); opacity: 1; }
  to { transform: none; opacity: 1; }
`;
const spin = keyframes`to { transform: rotate(360deg); }`;

const Meta = styled.p`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  color: ${color.inkSoft};
  & > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;
const Note = styled.p`
  margin-bottom: 14px;
  padding: 12px 14px;
  border: 2.5px solid ${color.ink};
  border-radius: 14px;
  background: ${color.gold};
  font-weight: 700;
`;
const Lanes = styled.ol`position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px;`;
const LaneRow = styled.li`position: relative;`;
const Head = styled.div`display: flex; align-items: center; gap: 10px; height: 34px;`;
const Rank = styled.span`width: 20px; text-align: right; font-weight: 800; color: ${color.inkSoft}; font-variant-numeric: tabular-nums;`;
const Who = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 18px;
  font-weight: 750;
`;
const Last = styled.span<{ $bust: boolean; $flip: boolean }>`
  flex: none;
  padding: 1px 8px;
  border-radius: 9px;
  font-size: 14px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  background: ${color.paperDeep};
  ${({ $bust }) => $bust && css`color: ${color.tomatoDeep};`}
  ${({ $flip }) => $flip && css`background: ${color.gold};`}
  animation: ${pop} 320ms ${ease.out};
`;
const Push = styled.span`flex: 1;`;

/* The fill and the runner sit in full-width boxes that slide, so progress only animates transform. */
const Lane = styled.div`position: relative; height: 22px; margin: 4px 0 0 30px;`;
const Road = styled.div`
  position: absolute;
  inset: 4px 0;
  border: 2px solid ${color.ink};
  border-radius: 7px;
  overflow: hidden;
  background: ${color.card};
  &::after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 15px;
    background: repeating-conic-gradient(${color.ink} 0 25%, ${color.card} 0 50%) 0 0 / 5px 5px;
  }
`;
const Fill = styled.div`height: 100%; transition: transform 700ms ${ease.out};`;
const Runner = styled.div`
  position: absolute;
  inset: 0 22px 0 0;
  transition: transform 700ms ${ease.out};
  & > i {
    position: absolute;
    left: 100%;
    top: 0;
    width: 22px;
    height: 22px;
    border: 2.5px solid ${color.ink};
    border-radius: 50%;
    background: inherit;
  }
`;

function Standings({ game, rounds }: { game: Game; rounds: number }) {
  const t = useText();
  const rows = standings(game, rounds);
  const list = useRef<HTMLOListElement>(null);
  useSlide(list, rows.map((r) => r.player.id).join());
  return (
    <Lanes ref={list}>
      {rows.map(({ player, total, rank, last }) => {
        const progress = Math.min(total / game.target, 1) * 100;
        const bust = last?.kind === "bust";
        return (
          <LaneRow key={player.id} data-id={player.id}>
            <Head>
              <Rank aria-hidden="true">{rank}</Rank>
              <Disc name={player.name} hue={player.color} size={30} />
              <Who>{player.name}</Who>
              {last && <Last key={rounds} $bust={bust} $flip={isFlip7(last)}>{bust ? t.entry.bust : `+${points(last)}`}</Last>}
              <Push />
              <Rolling value={total} size={24} slots={total > 999 ? 4 : 3} label={t.game.total(player.name, total)} />
            </Head>
            <Lane aria-hidden="true">
              <Road><Fill style={{ background: playerHue(player.color), transform: `translateX(${progress - 100}%)` }} /></Road>
              <Runner style={{ transform: `translateX(${progress - 100}%)` }}><i style={{ background: playerHue(player.color) }} /></Runner>
            </Lane>
          </LaneRow>
        );
      })}
    </Lanes>
  );
}

/* Winner */
const Stage = styled.div`
  position: relative;
  display: grid;
  justify-items: center;
  gap: 4px;
  margin: 0 -16px 20px;
  padding: 26px 16px 22px;
  overflow: hidden;
  border-block: 2.5px solid ${color.ink};
  background: ${color.gold};
  text-align: center;
  &::before {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 900px;
    height: 900px;
    margin: -450px;
    border-radius: 50%;
    background: repeating-conic-gradient(rgba(255, 250, 236, 0.5) 0 9deg, transparent 9deg 18deg);
    animation: ${spin} 60s linear infinite;
  }
  & > * { position: relative; max-width: 100%; }
`;
const Champion = styled.div`animation: ${pop} 520ms ${ease.out};`;
const Big = styled.h2`
  max-width: 100%;
  font-family: ${font.display};
  font-weight: 400;
  font-size: 34px;
  line-height: 1.2;
  overflow-wrap: anywhere;
`;
const Awards = styled.dl`
  display: grid;
  gap: 0;
  margin: 24px 0 0;
  & > div { display: flex; justify-content: space-between; gap: 12px; padding: 11px 0; border-top: 2px solid ${color.line}; }
  & dt { color: ${color.inkSoft}; }
  & dd { min-width: 0; font-weight: 750; text-align: right; overflow-wrap: anywhere; }
`;
const Keep = styled.div`
  margin-top: 22px;
  padding: 14px 16px;
  border: 2.5px solid ${color.ink};
  border-radius: 16px;
  background: ${color.card};
  & > p { margin: 4px 0 6px; font-size: 15px; }
  & > button { min-height: 44px; font-weight: 800; color: ${color.teal}; }
`;
const Paper = styled.div`position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 3;`;

function Confetti() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || isCalm()) return;
    for (let i = 0; i < 34; i++) {
      const bit = document.createElement("i");
      Object.assign(bit.style, {
        position: "absolute", left: `${Math.random() * 100}%`, top: "-20px", width: "9px", height: "14px",
        borderRadius: "2px", background: PLAYER_HUES[i % PLAYER_HUES.length],
      });
      el.append(bit);
      const turn = Math.random() * 900 - 450;
      bit.animate(
        [
          { transform: "translate(0, 0) rotate(0deg)" },
          { transform: `translate(${Math.random() * 120 - 60}px, ${el.clientHeight + 60}px) rotate(${turn}deg)` },
        ],
        { duration: 1800 + Math.random() * 1400, delay: Math.random() * 500, easing: "cubic-bezier(0.3, 0.2, 0.7, 1)", fill: "backwards" },
      ).onfinish = () => bit.remove();
    }
    return () => el.replaceChildren();
  }, []);
  return <Paper ref={box} aria-hidden="true" />;
}

function KeepHint() {
  const t = useText();
  const store = useStore();
  const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
  if (store?.hintSeen || installed) return null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return (
    <Keep>
      <Heading>{t.win.keepTitle}</Heading>
      <p>{ios ? t.win.keepIos : t.win.keepOther}</p>
      <button type="button" onClick={markHintSeen}>{t.win.keepOk}</button>
    </Keep>
  );
}

export function GameScreen({ game }: { game: Game }) {
  const t = useText();
  const lang = useLang();
  // After a round, start from the old totals and let the new ones roll in.
  const [revealing, setRevealing] = useState(() => pendingReveal(game.id));
  const [celebrate, setCelebrate] = useState(false);
  const champion = revealing ? null : winner(game);

  useEffect(() => {
    if (!revealing) return;
    const timer = setTimeout(() => {
      clearReveal();
      setRevealing(false);
      if (winner(game)) {
        setCelebrate(true);
        buzz([30, 60, 30, 60, 90]);
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [revealing, game]);

  const over = winner(game) !== null;
  const shown = revealing ? game.rounds.length - 1 : game.rounds.length;
  const round = game.rounds.length + 1;
  const tied = revealing ? [] : tiedLeaders(game);
  const prize = champion && awards(game);

  return (
    <Screen>
      <TopBar
        left={<IconLink href="/" aria-label={t.back}><Icon name="back" /></IconLink>}
        title={over ? t.win.rounds(game.rounds.length) : t.game.round(round)}
        right={<IconLink href="/game/sheet/" aria-label={t.game.sheet}><Icon name="sheet" /></IconLink>}
      />
      <Body>
        {champion && (
          <Stage data-testid="winner">
            <Champion><Disc name={champion.name} hue={champion.color} size={76} /></Champion>
            <Big>{champion.name} {t.win.wins}</Big>
          </Stage>
        )}
        {!over && <Meta><span>{t.game.deals(dealer(game).name)}</span><span>{t.game.to(game.target)}</span></Meta>}
        {tied.length > 0 && <Note>{t.game.tie(new Intl.ListFormat(lang).format(tied.map((p) => p.name)))}</Note>}
        <Standings game={game} rounds={shown} />
        {prize && (
          <Awards>
            {prize.best && <div><dt>{t.win.best}</dt><dd>{prize.best.player.name}, {prize.best.points}</dd></div>}
            {prize.flips && <div><dt>{t.win.flips}</dt><dd>{prize.flips.player.name}, {prize.flips.count}</dd></div>}
            {prize.busts && <div><dt>{t.win.busts}</dt><dd>{prize.busts.player.name}, {prize.busts.count}</dd></div>}
          </Awards>
        )}
        {champion && <KeepHint />}
      </Body>
      {celebrate && <Confetti />}
      <Footer>
        {over
          ? <Button grow onClick={() => rematch(game)} data-testid="rematch">{t.win.rematch}</Button>
          : <ButtonLink grow href="/game/score/" data-testid="score">{hasDraft(game) ? t.game.resume(round) : t.game.score(round)}</ButtonLink>}
      </Footer>
    </Screen>
  );
}
