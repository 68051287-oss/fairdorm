import { TH } from "./th";

export type Lang = "en" | "th";
export const LANG_COOKIE = "fd_lang";

// Look up the Thai text for an English string; {0}, {1} … are filled with the extra values.
// Anything without a translation stays in English, so nothing ever shows up blank.
export function translate(lang: Lang, en: string, args: unknown[]): string {
  const base = lang === "th" ? (TH[en] ?? en) : en;
  return args.length ? base.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? "")) : base;
}
