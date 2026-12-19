"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ScoreSheet } from "@/components/ScoreSheet";
import { Screen } from "@/components/ui";
import { useStore } from "@/store/store";

export default function Page() {
  const store = useStore();
  const router = useRouter();
  const game = store?.games.find((g) => g.id === store.activeId);
  useEffect(() => {
    if (store && !game) router.replace("/");
  }, [store, game, router]);
  return game ? <ScoreSheet game={game} /> : <Screen />;
}
