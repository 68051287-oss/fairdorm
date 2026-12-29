import Link from "next/link";
import { getCurrentUser, demoMode } from "@/lib/data";
import { Logo } from "./Logo";
import { Icon } from "./Icon";
import { MenuDetails } from "./MenuDetails";
import { SubmitButton } from "./SubmitButton";
import { initLang, lang, t } from "@/lib/i18n";

const NAV: { href: string; label: string; soon?: boolean }[] = [
  { href: "/dorms", label: "Find dorms" },
  { href: "/roommates", label: "Roommates" },
  { href: "/account", label: "Write a review" },
  { href: "/owners", label: "For dorm owners" },
];

export async function Header() {
  await initLang();
  const user = await getCurrentUser();
  return (
    <header className="border-b border-ink-100 bg-white">
      <div className="bg-brand-900 px-4 py-1.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-brand-100">{t("Pilot: dorms around KMITL · More universities coming soon")}</div>
      <div className="mx-auto flex max-w-6xl items-center gap-8 px-4 py-4 sm:px-6">
        <Logo />
        <nav aria-label={t("Main")} className="hidden gap-6 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.soon ? "#" : n.href} aria-disabled={n.soon} className={`relative py-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-700 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-brand-600 after:transition-transform hover:text-brand-800 hover:after:scale-x-100 ${n.soon ? "text-ink-400" : ""}`} title={n.soon ? t("Coming in the next update") : undefined}>
              {t(n.label)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link href="/admin" className="hidden px-2 py-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-brand-700 hover:text-brand-900 sm:inline-flex">{t("Admin")}</Link>
              )}
              {user.role === "owner" && (
                <Link href="/owner" className="hidden px-2 py-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-brand-700 hover:text-brand-900 sm:inline-flex">{t("My dorms")}</Link>
              )}
              <MenuDetails className="relative">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[3px] bg-ink-50 py-1.5 pl-1.5 pr-3 text-sm font-semibold hover:bg-ink-100 [&::-webkit-details-marker]:hidden" aria-label={t("Account menu")}>
                  <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-brand-800"><Icon name="user" size={16} /></span>
                  <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="text-ink-500 transition-transform [details[open]_&]:rotate-180"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </summary>
                <div className="fd-report-panel absolute right-0 z-30 mt-2 w-64 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-ink-100">
                  <div className="border-b border-ink-100 px-3 pb-3 pt-2">
                    <b className="block truncate">{user.name}</b>
                    {user.email && <span className="block truncate text-sm text-ink-600">{user.email}</span>}
                    <span className="mt-1 block text-xs font-semibold text-brand-700">{user.role === "admin" ? t("Admin") : user.role === "owner" ? t("Dorm owner") : user.role === "tenant" ? t("Verified tenant") : user.studentVerified ? t("Verified student") : t("Student")}</span>
                  </div>
                  <Link href="/account" className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-ink-50"><Icon name="user" size={16} className="text-ink-500" />{t("Your account")}</Link>
                  {user.role === "admin" && <Link href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-ink-50"><Icon name="shield" size={16} className="text-ink-500" />{t("Admin")}</Link>}
                  {user.role === "owner" && <Link href="/owner" className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-ink-50"><Icon name="home" size={16} className="text-ink-500" />{t("My dorms")}</Link>}
                  <Link href="/roommates#connections" className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-ink-50"><Icon name="chat" size={16} className="text-ink-500" />{t("My chats")}</Link>
                  <a href={`/lang?to=${lang() === "th" ? "en" : "th"}`} lang={lang() === "th" ? "en" : "th"} className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-ink-50"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="text-ink-500"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M1.75 8h12.5M8 1.75c1.8 1.9 2.6 3.9 2.6 6.25S9.8 12.35 8 14.25M8 1.75C6.2 3.65 5.4 5.65 5.4 8s.8 4.35 2.6 6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>{lang() === "th" ? "English" : "ภาษาไทย"}<span className="ml-auto text-xs font-medium text-ink-500">{lang() === "th" ? "TH → EN" : "EN → TH"}</span></a>
                  <form action="/auth/signout" method="post" className="mt-1 border-t border-ink-100 pt-1">
                    <SubmitButton pendingText={t("Logging out…")} className="flex w-full items-center !justify-start gap-3 rounded-xl px-3 py-2.5 text-left font-semibold text-alert-700 hover:bg-alert-50">
                      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11 13.5 8l-3-3M13.5 8H6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      
                      {t("Log out")}
                    </SubmitButton>
                  </form>
                </div>
              </MenuDetails>
            </>
          ) : (
            <>
            <a href={`/lang?to=${lang() === "th" ? "en" : "th"}`} lang={lang() === "th" ? "en" : "th"} title={lang() === "th" ? "Switch to English" : "เปลี่ยนเป็นภาษาไทย"} className="fd-btn hidden h-11 items-center gap-1.5 px-2 text-ink-700 hover:text-brand-700 sm:inline-flex"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="text-current"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M1.75 8h12.5M8 1.75c1.8 1.9 2.6 3.9 2.6 6.25S9.8 12.35 8 14.25M8 1.75C6.2 3.65 5.4 5.65 5.4 8s.8 4.35 2.6 6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>{lang() === "th" ? "EN" : "TH"}</a>
            <Link href="/login" className={`fd-btn inline-flex h-11 items-center whitespace-nowrap rounded-[3px] bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 ${demoMode ? "opacity-90" : ""}`}>{t("Log in")}</Link>
            </>
          )}
          <MenuDetails className="relative lg:hidden">
            <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-ink-200" aria-label={t("Open menu")}><Icon name="menu" size={20} /></summary>
            <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-ink-100">
              {NAV.map((n) => (
                <Link key={n.href} href={n.soon ? "#" : n.href} className="flex items-center justify-between rounded-xl px-3 py-3 font-semibold hover:bg-ink-50">
                  {t(n.label)}
                  {n.soon ? <span className="text-xs font-medium text-ink-500">{t("Soon")}</span> : <Icon name="right" size={16} className="text-ink-400" />}
                </Link>
              ))}
              {user?.role === "admin" && <Link href="/admin" className="block rounded-xl px-3 py-3 font-semibold text-brand-700 hover:bg-ink-50">{t("Admin")}</Link>}
              {user?.role === "owner" && <Link href="/owner" className="block rounded-xl px-3 py-3 font-semibold text-brand-700 hover:bg-ink-50">{t("My dorms")}</Link>}
              <a href={`/lang?to=${lang() === "th" ? "en" : "th"}`} lang={lang() === "th" ? "en" : "th"} className="mt-1 flex items-center gap-3 rounded-xl border-t border-ink-100 px-3 py-3 font-semibold hover:bg-ink-50"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="text-ink-500"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M1.75 8h12.5M8 1.75c1.8 1.9 2.6 3.9 2.6 6.25S9.8 12.35 8 14.25M8 1.75C6.2 3.65 5.4 5.65 5.4 8s.8 4.35 2.6 6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>{lang() === "th" ? "English" : "ภาษาไทย"}</a>
            </div>
          </MenuDetails>
        </div>
      </div>
    </header>
  );
}
