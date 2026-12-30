import Link from "next/link";
import { getTariffs, getUniversities, latestTariff, searchDorms } from "@/lib/data";
import { ReceiptCard } from "@/components/ReceiptCard";
import { heroPhoto } from "@/lib/photos";
import { DormCard } from "@/components/DormCard";
import { Icon } from "@/components/Icon";
import { initLang, lang, t } from "@/lib/i18n";

const WHY = [
  { icon: "bolt", title: "Real costs, not just ads", text: "See what tenants actually paid each month next to the owner's price, and whether electricity is charged at the utility's cost." },
  { icon: "shield", title: "Reviews from real tenants", text: "Only tenants whose stay we checked can review. Reviews are anonymous and owners can reply but never delete them." },
  { icon: "phone", title: "Owners you can reach", text: "Owners verify their phone, confirm vacancy every 7 days, and their response rate is shown on every listing." },
];
const STEPS = ["Pick your campus and budget", "Compare real monthly costs and reviews", "Call a phone-verified owner", "After you move in, verify your stay and review"];

export default async function Home() {
  await initLang();
  const [unis, dorms, all, tariffs] = await Promise.all([getUniversities(), searchDorms({ university: "kmitl", vacancy: true }), searchDorms({ university: "kmitl" }), getTariffs()]);
  // the receipt shows a random dorm that has tenant bills, a different one on each visit
  const withBills = all.filter((d) => d.cost && d.cost.reports > 0);
  const receiptDorm = withBills.length ? withBills[Math.floor(Math.random() * withBills.length)] : undefined;
  const elecTariff = latestTariff(tariffs, "MEA", "electricity");
  return (
    <>
      {/* Hero: a street of rooms, the promise, two ways in */}
      <section className="relative isolate flex min-h-[560px] items-center overflow-hidden bg-brand-900 text-white md:min-h-[640px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroPhoto(2000)} alt="" aria-hidden="true" className="fd-hero-photo absolute inset-0 -z-20 size-full object-cover object-[50%_55%]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(30_27_75/0.5),rgb(30_27_75/0.82))]" />
        <div className="fd-hero-text mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 pb-28 pt-16 text-center sm:px-6">
          <span className="fd-eyebrow flex items-center gap-3 !text-brand-200"><span className="h-px w-8 bg-brand-200/60" aria-hidden="true" />{t("FairDorm · Lat Krabang")}<span className="h-px w-8 bg-brand-200/60" aria-hidden="true" /></span>
          <h1 className="text-[2.6rem] font-semibold leading-[1.08] [text-shadow:0_2px_24px_rgb(15_14_40/0.55)] sm:text-6xl md:text-7xl">{t("Know the real rent")}<br />{t("before you sign.")}</h1>
          <span className="fd-rule fd-rule-c" aria-hidden="true" />
          <p className="max-w-xl text-lg text-white/85">{t("What tenants actually paid each month, reviews owners can't delete, and rooms confirmed free this week. For students, piloting at KMITL.")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/dorms?university=kmitl&sort=real" className="fd-btn inline-flex h-12 items-center bg-brand-600 px-7 text-white hover:bg-brand-500">{t("Find a dorm")}</Link>
            <Link href="/roommates" className="fd-btn inline-flex h-12 items-center px-7 text-white ring-1 ring-inset ring-white/70 hover:bg-white hover:text-brand-900">{t("Find a roommate")}</Link>
          </div>
        </div>
      </section>

      {/* Search bar sits over the bottom of the photo */}
      <div className="relative z-10 mx-auto -mt-20 max-w-6xl px-4 sm:px-6">
        <form action="/dorms" className="fd-hero-card fd-card grid grid-cols-[minmax(0,1fr)] items-end gap-4 bg-white p-5 sm:grid-cols-2 md:p-6 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-600">{t("Dorm name or area")}</span>
            <span className="flex h-12 items-center gap-2 border border-ink-200 px-3 focus-within:border-brand-600">
              <Icon name="search" size={18} className="shrink-0 text-ink-500" />
              <input name="q" type="search" list="home-dorm-names" placeholder={t("Optional, e.g. Chalong Krung")} className="w-full min-w-0 outline-none" />
            </span>
            <datalist id="home-dorm-names">{all.map((d) => <option key={d.id} value={d.name} />)}</datalist>
          </label>
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-600">{t("University")}</span>
            <select name="university" defaultValue="kmitl" className="h-12 w-full min-w-0 border border-ink-200 bg-white px-3">
              {unis.map((u) => <option key={u.id} value={u.id} disabled={!u.active}>{u.short_name}{u.active ? "" : t(" (coming soon)")}</option>)}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-600">{t("Budget per month")}</span>
            <span className="flex h-12 items-center border border-ink-200 px-3 focus-within:border-brand-600">
              <input name="budget" inputMode="numeric" placeholder={t("e.g. 5000")} className="w-full min-w-0 outline-none" aria-label={t("Budget per month in baht")} />
              <span className="text-ink-500">฿</span>
            </span>
          </label>
          <input type="hidden" name="sort" value="real" />
          <button className="fd-btn inline-flex h-12 items-center justify-center gap-2 bg-brand-600 px-7 text-white hover:bg-brand-700 sm:col-span-2 lg:col-span-1"><Icon name="search" size={16} />{t("Search dorms")}</button>
          <label className="flex items-center gap-2.5 text-sm text-ink-700 sm:col-span-2 lg:col-span-4"><input type="checkbox" name="vacancy" value="1" defaultChecked className="size-4 accent-brand-600" />{t("Only rooms confirmed free this week")}</label>
        </form>
      </div>

      {/* Why: three promises on the left, a real receipt on the right */}
      <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <h2 className="text-3xl uppercase tracking-wide md:text-4xl"><b className="font-semibold">{t("Why")}</b> <span className="font-light">{t("FairDorm")}</span></h2>
          <span className="fd-rule" aria-hidden="true" />
          {WHY.map((w) => (
            <div key={w.title} className="flex flex-col gap-1.5">
              <h3 className="fd-eyebrow !tracking-[0.14em]">{t(w.title)}</h3>
              <p className="text-[15px] leading-relaxed text-ink-700">{t(w.text)}</p>
            </div>
          ))}
          <a href="#how" className="fd-btn mt-2 inline-flex h-11 w-fit items-center px-6 text-brand-700 ring-1 ring-inset ring-brand-600 hover:bg-brand-600 hover:text-white">{t("How it works")}</a>
        </div>
        <div className="relative min-w-0 bg-brand-50 p-6 sm:p-10">
          {receiptDorm ? <ReceiptCard d={receiptDorm} tariff={elecTariff} /> : null}
        </div>
      </section>

      {/* Rooms */}
      <section className="bg-ink-50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="fd-eyebrow">{t("Vacancy confirmed in the last 7 days")}</span>
            <h2 className="text-3xl uppercase tracking-wide md:text-4xl"><b className="font-semibold">{t("Rooms")}</b>{lang() === "th" ? "" : " "}<span className="font-light">{t("near KMITL")}</span></h2>
            <span className="fd-rule fd-rule-c fd-rule-mid" aria-hidden="true" />
          </div>
          <div className="fd-stagger mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {dorms.slice(0, 3).map((d) => <DormCard key={d.id} d={d} />)}
          </div>
          <div className="mt-10 flex justify-center">
            <Link href="/dorms?university=kmitl" className="fd-btn inline-flex h-11 items-center px-8 text-brand-700 ring-1 ring-inset ring-brand-600 hover:bg-brand-600 hover:text-white">{t("See all dorms")}</Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-20 sm:px-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="fd-eyebrow">{t("From search to move-in")}</span>
          <h2 className="text-3xl uppercase tracking-wide md:text-4xl"><b className="font-semibold">{t("How")}</b>{lang() === "th" ? "" : " "}<span className="font-light">{t("it works")}</span></h2>
          <span className="fd-rule fd-rule-c fd-rule-mid" aria-hidden="true" />
        </div>
        <div className="relative mt-12">
          <div aria-hidden="true" className="fd-route absolute left-[22px] right-[22px] top-[21px] hidden border-t border-dashed border-brand-300 md:block" />
          <ol className="fd-stagger relative grid gap-6 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-4 md:flex-col md:items-center md:text-center">
                <span className="grid size-11 shrink-0 place-items-center bg-brand-700 text-sm font-semibold text-white ring-[6px] ring-white">{String(i + 1).padStart(2, "0")}</span>
                <span className="pt-2.5 text-[15px] font-medium md:pt-0">{t(s)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Owners */}
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroPhoto(1600)} alt="" aria-hidden="true" className="absolute inset-0 -z-20 size-full object-cover opacity-30" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-brand-900 via-brand-900/90 to-brand-900/60" />
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center">
          <div className="flex flex-1 flex-col gap-3">
            <span className="fd-eyebrow !text-brand-200">{t("For dorm owners")}</span>
            <h2 className="text-3xl font-semibold">{t("Own a dorm near campus?")}</h2>
            <p className="max-w-xl text-white/80">{t("List it for free. Verify your phone and confirm vacancy every week to stay on top. Money never changes your ranking.")}</p>
          </div>
          <Link href="/owners" className="fd-btn inline-flex h-12 items-center bg-white px-8 text-brand-900 hover:bg-brand-100">{t("Register my dorm")}</Link>
        </div>
      </section>
    </>
  );
}
