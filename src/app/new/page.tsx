"use client";
import { useRouter } from "next/navigation";
import { NewGame } from "@/components/NewGame";
import { Screen } from "@/components/ui";
import { createGame, useStore } from "@/store/store";

export default function Page() {
  const store = useStore();
  const router = useRouter();
  if (!store) return <Screen />;
  return (
    <NewGame games={store.games} onStart={(players, target) => {
      createGame(players, target);
      router.replace("/game/");
    }} />
  );
}
