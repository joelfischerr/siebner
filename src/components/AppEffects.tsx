"use client";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { useLang } from "@/i18n";
import { useStore } from "@/store/store";

export function AppEffects() {
  const lang = useLang();
  const settings = useStore()?.settings;
  const playing = usePathname().startsWith("/game");
  const awake = playing && !!settings?.awake;

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-calm", !!settings?.calm);
  }, [settings?.calm]);

  useEffect(() => {
    // iOS only applies :active styles once a touch listener exists.
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    if (process.env.NODE_ENV === "production") {
      void navigator.serviceWorker?.register(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/sw.js`).catch(() => {});
    }
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  useEffect(() => {
    if (!awake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    // The browser drops the lock whenever the page is hidden, so ask again on return.
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (over) void got.release();
        else lock = got;
      } catch { /* Low battery or not allowed. The app works without it. */ }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [awake]);

  return null;
}
