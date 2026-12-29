import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { LANG_COOKIE, translate, type Lang } from "./core";

export type { Lang } from "./core";

// One small box per request that holds the language. Each page (and the layout) fills it
// with `await initLang()` before rendering, so t() can stay synchronous everywhere below.
const store = cache(() => ({ lang: "en" as Lang, ready: false }));

export async function initLang(): Promise<Lang> {
  const s = store();
  if (!s.ready) {
    s.lang = (await cookies()).get(LANG_COOKIE)?.value === "th" ? "th" : "en";
    s.ready = true;
  }
  return s.lang;
}

export function lang(): Lang {
  return store().lang;
}

export function t(en: string, ...args: unknown[]): string {
  return translate(store().lang, en, args);
}
