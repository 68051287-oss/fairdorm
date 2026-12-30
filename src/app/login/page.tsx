import { redirect } from "next/navigation";
import { getCurrentUser, demoMode } from "@/lib/data";
import { LoginButtons } from "./LoginButtons";
import { initLang, t } from "@/lib/i18n";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await initLang();
  const sp = await searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "/account";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/account";
  if (await getCurrentUser()) redirect(next);

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-[32px] bg-ink-900 p-10 text-white md:flex md:flex-col md:justify-end">
        <span className="absolute -bottom-24 -right-24 size-72 rounded-full bg-brand-600/40" aria-hidden="true" />
        <h2 className="relative text-3xl font-bold leading-tight">{t("Real costs. Real tenants. Owners you can reach.")}</h2>
        <p className="relative mt-3 text-ink-200">{t("Log in to save dorms, report an owner you can't reach, and verify your stay to write a review.")}</p>
      </div>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold">{t("Log in")}</h1>
          <p className="mt-1 text-ink-600">{t("New here? Signing in the first time creates your account.")}</p>
        </div>
        {demoMode && <p className="rounded-2xl bg-check-50 p-4 text-sm text-check-700">{t("Demo mode: sign-in starts working once the Supabase keys are added.")}</p>}
        {sp.error && <p className="rounded-2xl bg-alert-50 p-4 text-sm text-alert-700">{sp.error === "link" ? t("That sign-in link has expired or was already used. Ask for a new one below.") : t("Sign-in didn't finish. Please try again.")}</p>}
        <LoginButtons next={next} enabled={!demoMode} />
        <p className="text-xs text-ink-600">{t("By continuing you accept the Terms and the Privacy policy (PDPA). We never show your name on reviews.")}</p>
      </div>
    </div>
  );
}
