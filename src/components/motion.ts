"use client";
import { type RefObject, useLayoutEffect, useRef } from "react";
import { snapshot } from "@/store/store";

export const isCalm = () =>
  snapshot().settings.calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Only Android supports this. It does nothing elsewhere. */
export function buzz(pattern: number | number[]) {
  if (!isCalm()) navigator.vibrate?.(pattern);
}

/**
 * Slides list rows from their old place to their new one when the order changes.
 * Uses layout positions, so a change halfway through a slide still lands correctly.
 */
export function useSlide(container: RefObject<HTMLElement | null>, order: string) {
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const rows = [...(container.current?.children ?? [])] as HTMLElement[];
    const calm = isCalm();
    for (const row of rows) {
      const id = row.dataset.id;
      if (!id) continue;
      const before = tops.current.get(id);
      const now = row.offsetTop;
      if (before !== undefined && before !== now && !calm) {
        row.animate([{ transform: `translateY(${before - now}px)` }, { transform: "none" }], {
          duration: 620,
          easing: "cubic-bezier(0.3, 1.25, 0.4, 1)",
        });
      }
      tops.current.set(id, now);
    }
  }, [container, order]);
}
