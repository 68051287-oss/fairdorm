"use client";
import { createContext, useCallback, useContext } from "react";
import { translate, type Lang } from "./core";

const LangContext = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

export function useT() {
  const lang = useContext(LangContext);
  return useCallback((en: string, ...args: unknown[]) => translate(lang, en, args), [lang]);
}
