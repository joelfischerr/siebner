"use client";
import { keyframes, styled } from "@yak/react";
import { useEffect } from "react";
import { useText } from "@/i18n";
import { dismissToast, undoToast, useToast } from "@/store/store";
import { color, ease } from "@/theme/tokens.yak";
import { Icon } from "./icons";

const up = keyframes`from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; }`;

const Wrap = styled.div`
  position: fixed;
  z-index: 10;
  left: 0;
  right: 0;
  bottom: calc(96px + env(safe-area-inset-bottom));
  display: flex;
  justify-content: center;
  padding: 0 16px;
  pointer-events: none;
`;
const Box = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  max-width: 440px;
  min-height: 52px;
  padding-left: 16px;
  border-radius: 14px;
  background: ${color.ink};
  color: ${color.card};
  pointer-events: auto;
  animation: ${up} 220ms ${ease.out};
  & > span { flex: 1; padding: 8px 0; }
`;
const Undo = styled.button`
  min-height: 52px;
  padding: 0 14px;
  color: ${color.gold};
  font-weight: 800;
`;
const Close = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 52px;
`;

export function Toast() {
  const toast = useToast();
  const t = useText();
  const sticky = toast?.kind === "saveFailed";
  useEffect(() => {
    if (!toast || sticky) return;
    const timer = setTimeout(dismissToast, 6000);
    return () => clearTimeout(timer);
  }, [toast, sticky]);
  return (
    <Wrap role="status">
      {toast && (
        <Box key={toast.id}>
          <span>{t.toast[toast.kind]}</span>
          {toast.undo && <Undo type="button" onClick={undoToast}>{t.toast.undo}</Undo>}
          <Close type="button" aria-label={t.toast.close} onClick={dismissToast}><Icon name="close" size={18} /></Close>
        </Box>
      )}
    </Wrap>
  );
}
