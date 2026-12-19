"use client";
import { GameList } from "@/components/GameList";
import { BackButton, Body, Screen, TopBar } from "@/components/ui";
import { useText } from "@/i18n";
import { useStore } from "@/store/store";

export default function History() {
  const store = useStore();
  const t = useText();
  if (!store) return <Screen />;
  return (
    <Screen>
      <TopBar left={<BackButton fallback="/" label={t.back} />} title={t.history.title} />
      <Body>{store.games.length ? <GameList games={store.games} removable /> : <p>{t.history.empty}</p>}</Body>
    </Screen>
  );
}
