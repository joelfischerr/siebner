import { useSyncExternalStore } from "react";
import { DEFAULT_TARGET, draftComplete, type Game, type Player, winner } from "@/domain/game";
import type { Entry } from "@/domain/score";
import { parseGame } from "./parse";

export type Lang = "en" | "de";
export type Settings = { lang: Lang | "auto"; awake: boolean; calm: boolean };
export type ToastKind = "deleted" | "corrected" | "saveFailed" | "shareFailed";
type Toast = { id: number; kind: ToastKind; undo?: State };

export type State = {
  games: Game[];
  activeId: string | null;
  settings: Settings;
  hintSeen: boolean;
};

const META = "siebner:1:meta";
const GAME = "siebner:1:game:";
const EMPTY: State = {
  games: [],
  activeId: null,
  settings: { lang: "auto", awake: true, calm: false },
  hintSeen: false,
};

let state: State | null = null;
let toast: Toast | null = null;
let toastId = 0;
/** Set when a round was just finished, so the standings can animate from the old totals. */
let reveal: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function load(): State {
  const games: Game[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const game = key?.startsWith(GAME) ? parseGame(readJson(key)) : null;
      if (game) games.push(game);
    }
  } catch {
    return EMPTY;
  }
  games.sort((a, b) => b.createdAt - a.createdAt);
  const meta = (readJson(META) ?? {}) as Partial<Omit<State, "games">>;
  const s: Partial<Settings> = meta.settings ?? {};
  return {
    games,
    activeId: games.some((g) => g.id === meta.activeId) ? meta.activeId! : null,
    hintSeen: meta.hintSeen === true,
    settings: {
      lang: s.lang === "en" || s.lang === "de" ? s.lang : "auto",
      awake: s.awake !== false,
      calm: s.calm === true,
    },
  };
}

/** One key per game, so a tap only rewrites the game being played. */
function persist(prev: State, next: State) {
  try {
    const before = new Map(prev.games.map((g) => [g.id, g]));
    for (const game of next.games) {
      if (before.get(game.id) !== game) localStorage.setItem(GAME + game.id, JSON.stringify(game));
      before.delete(game.id);
    }
    for (const id of before.keys()) localStorage.removeItem(GAME + id);
    if (prev.settings !== next.settings || prev.activeId !== next.activeId || prev.hintSeen !== next.hintSeen) {
      const { games: _, ...meta } = next;
      localStorage.setItem(META, JSON.stringify(meta));
    }
  } catch {
    if (toast?.kind !== "saveFailed") toast = { id: ++toastId, kind: "saveFailed" };
  }
}

const current = (): State => (state ??= load());

function set(next: State) {
  const prev = current();
  if (next === prev) return;
  state = next;
  persist(prev, next);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

if (typeof window !== "undefined") {
  // Another tab changed the data: take its version instead of overwriting it later.
  window.addEventListener("storage", (e) => {
    if (e.key !== null && !e.key.startsWith("siebner:")) return;
    state = load();
    emit();
  });
}

/** Null while the static HTML hydrates. Nothing is drawn until the saved data is known. */
export const useStore = () => useSyncExternalStore(subscribe, current, () => null);
export const useToast = () => useSyncExternalStore(subscribe, () => toast, () => null);

function updateGame(id: string, change: (g: Game) => Game) {
  const s = current();
  set({
    ...s,
    games: s.games.map((g) => {
      if (g.id !== id) return g;
      const next = change(g);
      return next === g ? g : { ...next, updatedAt: Date.now() };
    }),
  });
}

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");

export function createGame(players: Player[], target = DEFAULT_TARGET) {
  const now = Date.now();
  const game: Game = { id: newId(), createdAt: now, updatedAt: now, target, players, rounds: [], draft: {} };
  const s = current();
  set({ ...s, games: [game, ...s.games], activeId: game.id });
  // Asks the browser not to evict the data under storage pressure. Refusal is fine.
  void navigator.storage?.persist?.().catch(() => {});
}

/** Same seats, but the deal moves on one place so nobody always starts. */
export function rematch(game: Game) {
  const [first, ...rest] = game.players;
  createGame([...rest, first!].map((p) => ({ ...p, id: newId() })), game.target);
}

export function openGame(id: string) {
  set({ ...current(), activeId: id });
}

export function deleteGame(id: string) {
  const before = current();
  set({ ...before, games: before.games.filter((g) => g.id !== id), activeId: before.activeId === id ? null : before.activeId });
  showToast("deleted", before);
}

/** round = null edits the round being entered; otherwise a finished one. */
export function editEntry(gameId: string, round: number | null, playerId: string, change: (e: Entry | undefined) => Entry | undefined) {
  updateGame(gameId, (g) => {
    const source = round === null ? g.draft : g.rounds[round];
    if (!source) return g;
    const entry = change(source[playerId]);
    if (entry === source[playerId]) return g;
    const next = { ...source };
    if (entry) next[playerId] = entry;
    else if (round === null) delete next[playerId];
    else next[playerId] = { kind: "cards", numbers: [], mods: [] };
    return round === null ? { ...g, draft: next } : { ...g, rounds: g.rounds.map((r, i) => (i === round ? next : r)) };
  });
}

export function finishRound(gameId: string): boolean {
  const game = current().games.find((g) => g.id === gameId);
  if (!game || !draftComplete(game) || winner(game)) return false;
  reveal = gameId;
  updateGame(gameId, (g) => ({ ...g, rounds: [...g.rounds, g.draft], draft: {} }));
  return true;
}

export const pendingReveal = (gameId: string) => reveal === gameId;
export const clearReveal = () => void (reveal = null);

export function updateSettings(change: Partial<Settings>) {
  const s = current();
  set({ ...s, settings: { ...s.settings, ...change } });
}

export const markHintSeen = () => set({ ...current(), hintSeen: true });
export const snapshot = () => current();

export function showToast(kind: ToastKind, undo?: State) {
  toast = { id: ++toastId, kind, undo };
  emit();
}

export function dismissToast() {
  toast = null;
  emit();
}

/** Restores only the games, so a setting changed in the meantime survives. */
export function undoToast() {
  const undo = toast?.undo;
  toast = null;
  if (undo) set({ ...current(), games: undo.games, activeId: undo.activeId });
  else emit();
}
