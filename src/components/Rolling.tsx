"use client";
import { styled } from "@yak/react";
import { memo } from "react";
import { ease, font } from "@/theme/tokens.yak";
import { Hidden } from "./ui";

const Row = styled.span<{ $size: number }>`
  display: inline-flex;
  justify-content: flex-end;
  flex: none;
  font-family: ${font.display};
  font-size: ${({ $size }) => $size}px;
  line-height: 1.1;
`;
const Slot = styled.span`
  display: block;
  width: 0.76em;
  height: 1.1em;
  overflow: hidden;
  transition: opacity 160ms;
`;
const Strip = styled.span`
  display: block;
  text-align: center;
  transition: transform 420ms ${ease.out};
  will-change: transform;
  & > span { display: block; height: 1.1em; }
`;
const DIGITS = Array.from({ length: 10 }, (_, i) => <span key={i}>{i}</span>);

/** Digits roll inside fixed-width slots, so a growing number never pushes anything around. */
export const Rolling = memo(function Rolling({ value, size, slots = 3, label }: {
  value: number; size: number; slots?: number; label?: string;
}) {
  const digits = String(value).padStart(slots, " ");
  return (
    <Row $size={size}>
      {label && <Hidden>{label}</Hidden>}
      {[...digits].map((d, i) => (
        <Slot key={digits.length - i} aria-hidden="true" style={{ opacity: d === " " ? 0 : 1 }}>
          <Strip style={{ transform: `translateY(${-10 * (d === " " ? 0 : Number(d))}%)` }}>{DIGITS}</Strip>
        </Slot>
      ))}
    </Row>
  );
});
