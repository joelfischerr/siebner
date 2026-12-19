import { type Lang, useStore } from "@/store/store";
import { de } from "./de";
import { en } from "./en";

const texts = { en, de };

export function useLang(): Lang {
  const choice = useStore()?.settings.lang ?? "auto";
  if (choice !== "auto") return choice;
  return typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("de") ? "de" : "en";
}

export const useText = () => texts[useLang()];

export function useDate() {
  const lang = useLang();
  return (time: number) =>
    new Intl.DateTimeFormat(lang === "de" ? "de-CH" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(time);
}
