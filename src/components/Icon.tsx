const P: Record<string, string> = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  tri: "M12 4l9 16H3z M12 10v4 M12 17.2v.3",
  bang: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 7.5v6 M12 16.4v.3",
  info: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 11v6 M12 7.6v.3",
  dot: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  chat: "M4 5h16v11H9l-5 4z",
  walk: "M13 3a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6z M10 21l2-6 3 3v3 M9 12l2-4 4 2 2 3 M11 8l-3 2-1 3",
  pin: "M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z M12 8a2 2 0 1 0 0 4a2 2 0 1 0 0-4z",
  flag: "M5 21V4h11l-2 4 2 4H5",
  search: "M11 4.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z M16 16l4 4",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  home: "M4 11l8-7 8 7 M6 10v10h12V10",
  user: "M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M4 21a8 8 0 0 1 16 0",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M8.5 12l2.5 2.5 4.5-5",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  right: "M9 6l6 6-6 6",
  star: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z",
  x: "M6 6l12 12 M18 6L6 18",
};

export function Icon({ name, size = 18, className = "", fill = false }: { name: keyof typeof P | string; size?: number; className?: string; fill?: boolean }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={P[name] ?? P.dot} />
    </svg>
  );
}
