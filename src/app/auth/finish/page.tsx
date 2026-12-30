"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";

// Finishes an email sign-in: reads the one-time sign-in from the address, saves it as the
// session cookie, then continues (first-timers go to /welcome via /auth/after).
export default function FinishSignIn() {
  const t = useT();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const next = new URLSearchParams(window.location.search).get("next") ?? "/account";
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (!access_token || !refresh_token) {
      window.location.replace(hash.get("error") ? "/login?error=link" : "/login?error=1");
      return;
    }
    let client;
    try {
      client = createClient();
    } catch {
      setFailed(true);
      return;
    }
    client.auth
      .setSession({ access_token, refresh_token })
      .then(({ error }) => {
        if (error) return setFailed(true);
        // drop the tokens from the address before moving on
        window.history.replaceState(null, "", window.location.pathname);
        window.location.replace(`/auth/after?next=${encodeURIComponent(next)}`);
      });
  }, []);
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
      {failed ? (
        <>
          <p className="text-lg font-semibold">{t("Sign-in didn't finish. Please try again.")}</p>
          <a href="/login" className="font-semibold text-brand-700 underline underline-offset-2">{t("Log in")}</a>
        </>
      ) : (
        <>
          <span className="size-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" aria-hidden="true" />
          <p className="text-ink-700">{t("Signing you in…")}</p>
        </>
      )}
    </div>
  );
}
