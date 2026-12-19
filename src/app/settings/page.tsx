"use client";
import { css, styled } from "@yak/react";
import { BackButton, Body, Screen, Switcher, TopBar } from "@/components/ui";
import { useText } from "@/i18n";
import { type Settings, updateSettings, useStore } from "@/store/store";
import { color, ease } from "@/theme/tokens.yak";

const line = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 72px;
  border-bottom: 2px solid ${color.line};
  text-align: left;
  & strong { display: block; font-weight: 750; }
  & small { font-size: 14px; color: ${color.inkSoft}; }
`;
const Line = styled.div`${line};`;
const LineButton = styled.button`${line};`;
const Track = styled.span`
  position: relative;
  flex: none;
  width: 56px;
  height: 32px;
  border: 2.5px solid ${color.ink};
  border-radius: 16px;
  background: ${color.card};
  overflow: hidden;
  &::before { content: ""; position: absolute; inset: 0; background: ${color.teal}; opacity: 0; transition: opacity 160ms; }
  &::after {
    content: "";
    position: absolute;
    left: 3px;
    top: 3px;
    width: 21px;
    height: 21px;
    border-radius: 50%;
    background: ${color.ink};
    transition: transform 200ms ${ease.out};
  }
  [aria-checked="true"] &::before { opacity: 1; }
  [aria-checked="true"] &::after { transform: translateX(24px); background: ${color.card}; }
`;
const About = styled.p`margin-top: 20px; font-size: 14px; color: ${color.inkSoft};`;

function Toggle({ title, hint, on, onChange }: { title: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <LineButton type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span><strong>{title}</strong><small>{hint}</small></span>
      <Track />
    </LineButton>
  );
}

export default function SettingsPage() {
  const store = useStore();
  const t = useText();
  if (!store) return <Screen />;
  const { lang, awake, calm } = store.settings;
  return (
    <Screen>
      <TopBar left={<BackButton fallback="/" label={t.back} />} title={t.prefs.title} />
      <Body>
        <Line>
          <strong>{t.prefs.language}</strong>
          <Switcher<Settings["lang"]> label={t.prefs.language} value={lang} onChange={(v) => updateSettings({ lang: v })}
            options={[{ value: "auto", text: t.prefs.auto }, { value: "en", text: "English" }, { value: "de", text: "Deutsch" }]} />
        </Line>
        <Toggle title={t.prefs.awake} hint={t.prefs.awakeHint} on={awake} onChange={(v) => updateSettings({ awake: v })} />
        <Toggle title={t.prefs.calm} hint={t.prefs.calmHint} on={calm} onChange={(v) => updateSettings({ calm: v })} />
        <About>{t.prefs.about}</About>
      </Body>
    </Screen>
  );
}
