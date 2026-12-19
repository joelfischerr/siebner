const paths = {
  back: "M15 5l-7 7 7 7",
  down: "M5 9l7 7 7-7",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  grip: "M5 9h14M5 15h14",
  sheet: "M4 5h16v14H4zM4 10h16M10 10v9M15 10v9",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  erase: "M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5",
  gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  next: "M9 5l7 7-7 7",
  check: "M5 13l5 5L19 7",
};

export function Icon({ name, size = 24 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", display: "block" }}>
      <path d={paths[name]} />
    </svg>
  );
}
