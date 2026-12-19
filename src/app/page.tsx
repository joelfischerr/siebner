"use client";
import { css, keyframes, styled } from "@yak/react";
import Link from "next/link";
import { GameList } from "@/components/GameList";
import { Icon } from "@/components/icons";
import { Body, ButtonLink, Footer, Heading, IconLink, Screen } from "@/components/ui";
import { type Game, standings, winner } from "@/domain/game";
import { useText } from "@/i18n";
import { openGame, useStore } from "@/store/store";
import { applyUpdate, useUpdateReady } from "@/store/update";
import { numberHue } from "@/theme/hues";
import { color, ease, font } from "@/theme/tokens.yak";

const flipIn = keyframes`
  from { transform: rotateY(90deg) translateY(10px); }
  to { transform: none; }
`;
const Corner = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: calc(4px + env(safe-area-inset-top)) 8px 0 16px;
`;
const Update = styled.button`
  margin-right: auto;
  min-height: 40px;
  padding: 0 14px;
  border: 2px solid ${color.ink};
  border-radius: 20px;
  background: ${color.gold};
  font-size: 14px;
  font-weight: 800;
  &:active { transform: scale(0.96); }
`;
const Word = styled.h1`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 5px;
  margin: 4px 0 14px;
  perspective: 600px;
`;
const Tile = styled.span<{ $hue: string }>`
  display: grid;
  place-items: center;
  aspect-ratio: 5 / 7;
  border: 2.5px solid ${color.ink};
  border-bottom-width: 6px;
  border-radius: 10px;
  background: ${({ $hue }) => $hue};
  color: ${color.card};
  font-family: ${font.display};
  font-weight: 400;
  font-size: clamp(22px, 8.2vw, 38px);
  line-height: 1;
  animation: ${flipIn} 420ms ${ease.spring} backwards;
`;
const Intro = styled.div<{ $alone: boolean }>`
  ${({ $alone }) => $alone && css`display: flex; flex-direction: column; justify-content: center; min-height: 86%; text-align: center;`}
`;
const Tag = styled.p`margin-bottom: 26px; color: ${color.inkSoft};`;
const Resume = styled(Link)`
  display: block;
  padding: 16px;
  margin-bottom: 26px;
  border: 2.5px solid ${color.ink};
  border-radius: 18px;
  background: ${color.teal};
  color: ${color.card};
  transition: transform 110ms ease-out;
  &:active { transform: scale(0.98); }
  & small { display: block; font-size: 14px; font-weight: 600; }
`;
const ResumeTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: ${font.display};
  font-size: 22px;
  margin-bottom: 6px;
`;
const Section = styled.div`display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;`;
const All = styled(Link)`padding: 12px 0; font-size: 15px; font-weight: 750; color: ${color.teal}; text-decoration: underline; text-underline-offset: 3px;`;
const StatsLink = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 54px;
  margin-top: 14px;
  padding: 0 14px;
  border: 2px solid ${color.ink};
  border-radius: 14px;
  background: ${color.card};
  font-weight: 800;
  &:active { transform: scale(0.98); }
`;

function ResumeCard({ game }: { game: Game }) {
  const t = useText();
  const [first, second] = standings(game);
  const lead = first!.total > second!.total ? t.home.leads(first!.player.name, first!.total) : t.home.level;
  return (
    <Resume href="/game/" onClick={() => openGame(game.id)} data-testid="resume">
      <ResumeTop><span>{t.home.resume}</span><Icon name="next" /></ResumeTop>
      <small>{t.home.round(game.rounds.length + 1)}, {t.home.players(game.players.length)}</small>
      <small>{lead}</small>
    </Resume>
  );
}

export default function Home() {
  const store = useStore();
  const t = useText();
  const updateReady = useUpdateReady();
  if (!store) return <Screen />;
  const open = store.games
    .filter((g) => !winner(g))
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const others = store.games.filter((g) => g !== open);
  return (
    <Screen>
      <Corner>
        {updateReady && <Update type="button" onClick={applyUpdate}>{t.home.update}</Update>}
        <IconLink href="/settings/" aria-label={t.settings}><Icon name="gear" /></IconLink>
      </Corner>
      <Body>
        <Intro $alone={store.games.length === 0}>
        <Word aria-label="Siebner">
          {[..."SIEBNER"].map((c, i) => (
            <Tile key={i} $hue={numberHue([3, 4, 5, 11, 9, 10, 7][i]!)} style={{ animationDelay: `${i * 45}ms` }} aria-hidden="true">{c}</Tile>
          ))}
        </Word>
        <Tag>{t.tagline}</Tag>
        </Intro>
        {open && <ResumeCard game={open} />}
        {others.length > 0 && (
          <section>
            <Section><Heading>{t.home.past}</Heading><All href="/history/">{t.home.all}</All></Section>
            <GameList games={others.slice(0, 3)} />
            {store.games.some((g) => winner(g)) && <StatsLink href="/stats/">{t.stats.title}<Icon name="next" size={20} /></StatsLink>}
          </section>
        )}
      </Body>
      <Footer>
        <ButtonLink grow href="/new/" data-testid="new">{t.home.fresh}</ButtonLink>
      </Footer>
    </Screen>
  );
}
