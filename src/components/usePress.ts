import { type MouseEvent, type PointerEvent, useRef } from "react";

/**
 * Acts on touch-down, so quick or overlapping two-thumb taps all count.
 * The click that follows is ignored, while keyboard and assistive-technology clicks still work.
 * Only for buttons in areas that don't scroll.
 */
export function usePress(act: () => void) {
  const handled = useRef(false);
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      handled.current = true;
      act();
    },
    onPointerCancel: () => void (handled.current = false),
    onClick: (e: MouseEvent) => {
      if (e.detail === 0 || !handled.current) act();
      handled.current = false;
    },
  };
}
