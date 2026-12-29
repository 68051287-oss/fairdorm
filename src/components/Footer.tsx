import Link from "next/link";
import { Logo } from "./Logo";
import { HERO_CREDIT } from "@/lib/photos";
import { t } from "@/lib/i18n";

const COLS: [string, [string, string][]][] = [
  ["Students", [["Find dorms", "/dorms"], ["Find a roommate", "/roommates"], ["Write a review", "/account"]]],
  ["Dorm owners", [["Register a dorm", "/owners"], ["Owner dashboard", "/owner"]]],
  ["FairDorm", [["Privacy and terms", "/privacy"], ["Your account", "/account"]]],
];

export function Footer() {
  return (
    <footer className="mt-auto bg-ink-900 text-ink-200">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div className="flex flex-col gap-4">
          <Logo dark />
          <p className="max-w-xs text-sm leading-relaxed text-ink-300">{t("Dorm listings for university students, piloting at KMITL. Real monthly costs from tenants, reviews owners can't delete.")}</p>
        </div>
        {COLS.map(([head, links]) => (
          <nav key={head} aria-label={t(head)} className="flex flex-col gap-2.5 text-sm">
            <span className="fd-eyebrow !text-brand-300">{t(head)}</span>
            {links.map(([label, href]) => <Link key={href} href={href} className="w-fit hover:text-white hover:underline hover:underline-offset-4">{t(label)}</Link>)}
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-xs text-ink-400 sm:flex-row sm:items-center">
          <span>{t("Prices are compared with utility costs. FairDorm does not make legal rulings. OCPB hotline 1166.")}</span>
          <span className="sm:ml-auto">{t("© 2026 Studio Nakhon Pathom · Photo:")} <a href={HERO_CREDIT.url} className="underline underline-offset-2 hover:text-white">{HERO_CREDIT.name}</a>  {t("on Unsplash")}</span>
        </div>
      </div>
    </footer>
  );
}
