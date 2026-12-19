"use client";
import { css, keyframes, styled } from "@yak/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { playerHue } from "@/theme/hues";
import { color, ease, font } from "@/theme/tokens.yak";
import { Icon } from "./icons";

const arrive = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
`;

/** A fixed-height column: header and footer stay put, only Body scrolls. */
export const Screen = styled.main`
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  height: 100vh;
  height: 100dvh;
  margin: 0 auto;
  overflow: hidden;
  background: ${color.paper};
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
`;

export const Body = styled.div`
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 8px 16px 24px;
  animation: ${arrive} 260ms ${ease.out};
`;

export const Footer = styled.div`
  flex: none;
  display: flex;
  gap: 10px;
  padding: 12px 16px calc(14px + env(safe-area-inset-bottom));
  background: ${color.paper};
  border-top: 2px solid ${color.line};
`;

const Bar = styled.header<{ $start?: boolean }>`
  flex: none;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: calc(4px + env(safe-area-inset-top)) 8px 4px;
  & > :last-child { justify-self: end; }
  ${({ $start }) => $start && css`grid-template-columns: auto minmax(0, 1fr) auto;`}
`;

export const Title = styled.h1`
  font-family: ${font.display};
  font-weight: 400;
  font-size: 19px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const Heading = styled.h2`
  font-family: ${font.display};
  font-weight: 400;
  font-size: 17px;
  line-height: 1.2;
`;

const iconButton = css`
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  transition: transform 90ms ease-out;
  &:active { transform: scale(0.86); }
  &:disabled { opacity: 0.3; }
`;
export const IconButton = styled.button`${iconButton};`;
export const IconLink = styled(Link)`${iconButton};`;

/** start puts the title beside the back button, for screens with a wide control on the right. */
export function TopBar({ left, title, right, start }: { left: ReactNode; title: ReactNode; right?: ReactNode; start?: boolean }) {
  return (
    <Bar $start={start}>
      <div>{left}</div>
      <Title>{title}</Title>
      <div>{right}</div>
    </Bar>
  );
}

type Tone = "gold" | "ink" | "tomato" | "plain";

/**
 * A raised key. The face moves down onto a fixed base, so pressing only animates transform.
 */
const keyBase = css<{ $tone?: Tone; $grow?: boolean }>`
  position: relative;
  display: block;
  min-width: 0;
  height: 60px;
  padding: 0 0 5px;
  border-radius: 16px;
  background: ${color.ink};
  ${({ $grow }) => $grow && css`flex: 1;`}
  ${({ $tone }) => $tone === "gold" && css`--face: ${color.gold}; --text: ${color.ink};`}
  ${({ $tone }) => $tone === "ink" && css`--face: ${color.teal}; --text: ${color.card};`}
  ${({ $tone }) => $tone === "tomato" && css`--face: ${color.tomato}; --text: ${color.card};`}
  ${({ $tone }) => $tone === "plain" && css`--face: ${color.card}; --text: ${color.ink};`}
  &:disabled { opacity: 0.4; cursor: default; }
`;
const Face = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  padding: 0 16px;
  border: 2.5px solid ${color.ink};
  border-radius: 16px;
  background: var(--face);
  color: var(--text);
  font-family: ${font.display};
  font-size: 18px;
  transition: transform 110ms ease-out;
  :active > & { transform: translateY(4px); transition-duration: 30ms; }
  :disabled > & { transform: none; }
`;
const Label = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.4;
`;
const KeyButton = styled.button<{ $tone?: Tone; $grow?: boolean }>`${keyBase};`;
const KeyLink = styled(Link)<{ $tone?: Tone; $grow?: boolean }>`${keyBase};`;

type ButtonProps = { tone?: Tone; grow?: boolean; children: ReactNode; icon?: ReactNode };

export function Button({ tone = "gold", grow, children, icon, ...rest }: ButtonProps & {
  onClick: () => void; disabled?: boolean; "data-testid"?: string;
}) {
  return (
    <KeyButton type="button" $tone={tone} $grow={grow} {...rest}>
      <Face>{icon}<Label>{children}</Label></Face>
    </KeyButton>
  );
}

export function ButtonLink({ tone = "gold", grow, children, icon, href, ...rest }: ButtonProps & {
  href: string; onClick?: () => void; "data-testid"?: string;
}) {
  return (
    <KeyLink href={href} $tone={tone} $grow={grow} {...rest}>
      <Face>{icon}<Label>{children}</Label></Face>
    </KeyLink>
  );
}

const DiscBox = styled.span<{ $hue: string; $size: number }>`
  display: grid;
  place-items: center;
  flex: none;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  border: 2px solid ${color.ink};
  background: ${({ $hue }) => $hue};
  color: ${color.card};
  font-weight: 800;
  font-size: ${({ $size }) => $size * 0.42}px;
  line-height: 1;
`;

/** First character of a name, keeping emoji and accented letters whole. */
export const initial = (name: string) => {
  const first = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name.trim())][0];
  return first?.segment.toUpperCase() ?? "?";
};

export const Disc = ({ name, hue, size = 32 }: { name: string; hue: number; size?: number }) => (
  <DiscBox $hue={playerHue(hue)} $size={size} aria-hidden="true">{initial(name)}</DiscBox>
);

const Segments = styled.div`
  display: inline-grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  border: 2px solid ${color.ink};
  border-radius: 12px;
  overflow: hidden;
  background: ${color.card};
`;
const Segment = styled.button<{ $on: boolean }>`
  min-height: 40px;
  padding: 0 clamp(6px, 4.4vw - 8px, 12px);
  font-size: 14px;
  font-weight: 750;
  ${({ $on }) => $on && css`background: ${color.ink}; color: ${color.card};`}
`;

export function Switcher<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; text: string; label?: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <Segments role="group" aria-label={label}>
      {options.map((o) => (
        <Segment key={o.value} type="button" $on={o.value === value} aria-pressed={o.value === value}
          aria-label={o.label} onClick={() => onChange(o.value)}>
          {o.text}
        </Segment>
      ))}
    </Segments>
  );
}

export const Hidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

let moved = false;

/** Remembers whether there is a page of ours behind this one. */
export function NavigationMemory() {
  const path = usePathname();
  useEffect(() => {
    const first = path;
    return () => { if (window.location.pathname !== first) moved = true; };
  }, [path]);
  return null;
}

/** Steps back if we came from our own page, otherwise goes to a sensible parent. */
export function useGoBack(fallback: string) {
  const router = useRouter();
  return () => (moved ? router.back() : router.replace(fallback));
}

export function BackButton({ fallback, label, icon = "back" }: { fallback: string; label: string; icon?: "back" | "down" }) {
  const goBack = useGoBack(fallback);
  return <IconButton type="button" aria-label={label} onClick={goBack}><Icon name={icon} /></IconButton>;
}
