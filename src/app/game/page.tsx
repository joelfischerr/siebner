"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { GameScreen } from "@/components/GameScreen";
import { Screen } from "@/components/ui";
import { useStore } from "@/store/store";

export default function Page() {
  const store = useStore();
  const router = useRouter();
  const game = store?.games.find((g) => g.id === store.activeId);
  useEffect(() => {
    if (store && !game) router.replace("/");
  }, [store, game, router]);
  return game ? <GameScreen key={game.id} game={game} /> : <Screen />;
}
