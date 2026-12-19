"use client";
import { styled } from "@yak/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { Tiles } from "@/components/Tiles";
import { BackButton, Body, Disc, Heading, Screen, TopBar } from "@/components/ui";
import { type Career, careers } from "@/domain/career";
import { useLang, useText } from "@/i18n";
import { useStore } from "@/store/store";
import { color, font } from "@/theme/tokens.yak";

const Hint = styled.p`margin-bottom: 12px; color: ${color.inkSoft};`;
const List = styled.ol`display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px;`;
const Row = styled(Link)`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 8px 10px 8px 14px;
  border: 2px solid ${color.ink};
  border-radius: 14px;
  background: ${color.card};
  &:active { background: ${color.paperDeep}; }
`;
const Who = styled.span`
  flex: 1;
  min-width: 0;
  & > * { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  & > strong { font-size: 17px; font-weight: 750; }
  & > small { font-size: 13.5px; color: ${color.inkSoft}; }
`;
const Wins = styled.span`
  text-align: right;
  & > strong { display: block; font-family: ${font.display}; font-weight: 400; font-size: 22px; line-height: 1.1; }
  & > small { font-size: 12.5px; color: ${color.inkSoft}; }
`;
const Section = styled.section`margin-top: 28px;`;
const Rivals = styled.ul`margin-top: 4px;`;
const RivalRow = styled.li`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  border-bottom: 2px solid ${color.line};
  & > b { flex: none; font-family: ${font.display}; font-weight: 400; font-size: 19px; }
`;

function useNumbers() {
  const lang = useLang() === "de" ? "de-CH" : "en-GB";
  return {
    average: (c: Career) => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(c.points / c.rounds),
    percent: (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`,
  };
}

function Everyone({ list }: { list: Career[] }) {
  const t = useText();
  const { average } = useNumbers();
  return (
    <Screen>
      <TopBar left={<BackButton fallback="/" label={t.back} />} title={t.stats.title} />
      <Body>
        <Hint>{list.length ? t.stats.hint : t.stats.empty}</Hint>
        <List>
          {list.map((c) => (
            <li key={c.key}>
              <Row href={`/stats/?player=${encodeURIComponent(c.key)}`} prefetch={false}>
                <Disc name={c.name} hue={c.color} size={38} />
                <Who><strong>{c.name}</strong><small>{t.stats.summary(c.games, average(c))}</small></Who>
                <Wins><strong>{c.wins}</strong><small>{t.stats.wins(c.wins)}</small></Wins>
                <Icon name="next" size={18} />
              </Row>
            </li>
          ))}
        </List>
      </Body>
    </Screen>
  );
}

function One({ career: c }: { career: Career }) {
  const t = useText();
  const { average, percent } = useNumbers();
  return (
    <Screen>
      <TopBar left={<BackButton fallback="/stats/" label={t.back} />} title={c.name} />
      <Body>
        <Tiles tiles={[
          { label: t.stats.won, value: percent(c.wins, c.games), detail: t.stats.of(c.wins, c.games) },
          { label: t.stats.average, value: average(c), detail: t.stats.perRound },
          { label: t.highlights.best, value: String(c.best) },
          { label: t.stats.bustRate, value: percent(c.busts, c.rounds), detail: t.stats.ofRounds(c.busts, c.rounds) },
          { label: t.stats.flips, value: String(c.flips) },
        ]} />
        {c.rivals.length > 0 && (
          <Section>
            <Heading>{t.stats.rivals}</Heading>
            <Rivals>
              {c.rivals.map((r) => (
                <RivalRow key={r.key}>
                  <Disc name={r.name} hue={r.color} size={32} />
                  <Who><strong>{r.name}</strong><small>{t.stats.duel(r.ahead, r.behind)}</small></Who>
                  <b aria-hidden="true">{r.ahead}:{r.behind}</b>
                </RivalRow>
              ))}
            </Rivals>
          </Section>
        )}
      </Body>
    </Screen>
  );
}

function Stats() {
  const store = useStore();
  const key = useSearchParams().get("player");
  if (!store) return <Screen />;
  const list = careers(store.games);
  const career = list.find((c) => c.key === key);
  return career ? <One key={career.key} career={career} /> : <Everyone list={list} />;
}

export default function Page() {
  return <Suspense fallback={<Screen />}><Stats /></Suspense>;
}
