"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { ScoreEntry } from "@/components/ScoreEntry";
import { winner } from "@/domain/game";
import { useStore } from "@/store/store";

function Entry() {
  const store = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const game = store?.games.find((g) => g.id === store.activeId);
  const asked = params.get("round");
  const round = asked === null ? null : Number(asked) - 1;
  // A finished game has no round to enter; the winner screen handles it.
  const valid = game && (round === null ? !winner(game) : !!game.rounds[round]);
  useEffect(() => {
    if (store && !valid) router.replace(game ? "/game/" : "/");
  }, [store, valid, game, router]);
  if (!game || !valid) return null;
  return <ScoreEntry key={`${game.id}:${asked}`} game={game} round={round} startId={params.get("player")} />;
}

export default function Page() {
  return <Suspense><Entry /></Suspense>;
}
