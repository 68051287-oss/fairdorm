"use client";
import { useT } from "@/lib/i18n/client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginButtons({ next, enabled }: { next: string; enabled: boolean }) {
  const t = useT();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState<"idle" | "checking" | "wrong">("idle");
  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function google() {
    if (!enabled) return;
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
  }
  async function magicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!enabled || !email) return;
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    setState(error ? "error" : "sent");
  }

  // The email also has a 6-digit code: type it here when the email opened on another device
  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, "");
    if (!enabled || !email || token.length < 6) return;
    setChecking("checking");
    const { error } = await createClient().auth.verifyOtp({ email, token, type: "email" });
    if (error) return setChecking("wrong");
    window.location.assign(`/auth/after?next=${encodeURIComponent(next)}`);
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={google} disabled={!enabled} className="fd-btn inline-flex h-12 items-center justify-center gap-3 rounded-[3px] bg-ink-900 font-semibold text-white hover:bg-ink-800 disabled:opacity-50">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        
        {t("Continue with Google")}
      </button>
      <button type="button" disabled className="fd-btn h-12 rounded-[3px] font-semibold text-ink-500 ring-1 ring-ink-200" title={t("Coming in the next update")}>{t("Continue with LINE · soon")}</button>
      <div className="my-2 flex items-center gap-3 text-sm text-ink-500"><span className="h-px flex-1 bg-ink-200" />{t("or use your email")}<span className="h-px flex-1 bg-ink-200" /></div>
      <form onSubmit={magicLink} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Email")}
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("you@kmitl.ac.th")} className="h-12 rounded-xl border border-ink-300 px-3 font-normal" disabled={!enabled} />
        </label>
        <button disabled={!enabled || state === "sending"} className="fd-btn h-12 rounded-[3px] font-semibold text-brand-700 ring-1 ring-brand-600 hover:bg-brand-50 disabled:opacity-50">{state === "sending" ? t("Sending…") : t("Email me a sign-in link")}</button>
        {state === "sent" && <p role="status" className="rounded-xl bg-ok-50 p-3 text-sm text-ok-700">{t("Check your inbox. Open the link on any device, or type the 6-digit code below.")}</p>}
        {state === "error" && <p className="rounded-xl bg-alert-50 p-3 text-sm text-alert-700">{t("Couldn't send the link. Try again in a minute.")}</p>}
      </form>
      {state === "sent" && (
        <form onSubmit={submitCode} className="flex flex-col gap-2 rounded-xl bg-ink-50 p-4">
          <label htmlFor="otp" className="text-sm font-semibold">{t("Code from the email")}</label>
          <div className="flex gap-2">
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => { setCode(e.target.value); setChecking("idle"); }} placeholder="123456" className="h-12 w-full min-w-0 rounded-xl border border-ink-300 bg-white px-3 text-lg tracking-[0.3em]" />
            <button disabled={checking === "checking" || code.replace(/\D/g, "").length < 6} className="fd-btn h-12 shrink-0 rounded-[3px] bg-brand-600 px-5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">{checking === "checking" ? t("Checking…") : t("Log in")}</button>
          </div>
          {checking === "wrong" && <p className="text-sm text-alert-700">{t("That code is wrong or expired. Ask for a new link and try again.")}</p>}
        </form>
      )}
    </div>
  );
}
