import Link from "next/link";
import { getTariffs, getUniversities, latestTariff, searchDorms } from "@/lib/data";
import { ReceiptCard } from "@/components/ReceiptCard";
import { StreetMap } from "@/components/StreetMap";
import { DormCard } from "@/components/DormCard";
import { Icon } from "@/components/Icon";

const WHY = [
  { icon: "bolt", title: "Real costs, not just ads", text: "See what tenants actually paid each month next to the owner's price, and whether electricity is charged at the utility's cost." },
  { icon: "shield", title: "Reviews from real tenants", text: "Only tenants whose stay we checked can review. Reviews are anonymous and owners can reply but never delete them." },
  { icon: "phone", title: "Owners you can reach", text: "Owners verify their phone, confirm vacancy every 7 days, and their response rate is shown on every listing." },
];
const STEPS = ["Pick your campus and budget", "Compare real monthly costs and reviews", "Call a phone-verified owner", "After you move in, verify your stay and review"];

export default async function Home() {
  const [unis, dorms, all, tariffs] = await Promise.all([getUniversities(), searchDorms({ university: "kmitl", vacancy: true }), searchDorms({ university: "kmitl" }), getTariffs()]);
  // the receipt shows a dorm with the most tenant bills
  const receiptDorm = [...all].filter((d) => d.cost && d.cost.reports > 0).sort((a, b) => (b.cost!.reports - a.cost!.reports) || ((b.cost!.total - b.rent_min) - (a.cost!.total - a.rent_min)))[0];
  const elecTariff = latestTariff(tariffs, "MEA", "electricity");
  return (
    <>
      <section className="relative overflow-hidden bg-brand-50">
        <StreetMap />
        <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:py-16">
          <div className="fd-hero-text flex min-w-0 flex-col gap-6">
            <span className="w-fit rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-700 ring-1 ring-brand-200">For university students · pilot at KMITL</span>
            <h1 className="text-[2.6rem] font-bold leading-[1.05] tracking-tight md:text-6xl">Know the real rent<br />before you sign.</h1>
            <p className="max-w-lg text-lg text-ink-700">What tenants actually paid each month, reviews owners can&apos;t delete, and rooms confirmed free this week.</p>
            <form action="/dorms" className="fd-hero-card flex min-w-0 flex-col gap-4 rounded-3xl bg-white p-5 shadow-xl ring-1 ring-ink-100">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Dorm name or area <span className="sr-only">(optional)</span>
                <span className="flex h-12 items-center gap-2 rounded-xl border border-ink-300 px-3 font-normal">
                  <Icon name="search" size={18} className="shrink-0 text-ink-500" />
                  <input name="q" type="search" list="home-dorm-names" placeholder="Optional, e.g. Chalong Krung" className="w-full min-w-0 outline-none" />
                </span>
                <datalist id="home-dorm-names">{all.map((d) => <option key={d.id} value={d.name} />)}</datalist>
              </label>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
                <label className="flex flex-col gap-1.5 text-sm font-semibold">University
                  <select name="university" defaultValue="kmitl" className="h-12 w-full min-w-0 rounded-xl border border-ink-300 bg-white px-3 font-normal">
                    {unis.map((u) => <option key={u.id} value={u.id} disabled={!u.active}>{u.short_name}{u.active ? "" : " (coming soon)"}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Budget per month
                  <span className="flex h-12 items-center rounded-xl border border-ink-300 px-3 font-normal">
                    <input name="budget" inputMode="numeric" placeholder="e.g. 5000" className="w-full min-w-0 outline-none" aria-label="Budget per month in baht" />
                    <span className="text-ink-500">฿</span>
                  </span>
                </label>
              </div>
              <input type="hidden" name="sort" value="real" />
              <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" name="vacancy" value="1" defaultChecked className="size-5 accent-brand-600" />Only rooms confirmed free this week</label>
              <button className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 font-semibold text-white hover:bg-brand-700"><Icon name="search" size={18} />Search dorms</button>
            </form>
          </div>
          {receiptDorm ? <ReceiptCard d={receiptDorm} tariff={elecTariff} /> : null}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold">Why FairDorm</h2>
        <div className="fd-stagger mt-6 grid gap-5 md:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="flex flex-col gap-3 rounded-3xl bg-ink-50 p-6">
              <span className="grid size-11 place-items-center rounded-2xl bg-white text-brand-600 ring-1 ring-ink-100"><Icon name={w.icon} size={20} /></span>
              <h3 className="text-lg font-bold">{w.title}</h3>
              <p className="text-[15px] leading-relaxed text-ink-700">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Rooms available near KMITL</h2>
            <p className="text-sm text-ink-600">Vacancy confirmed in the last 7 days · sample data</p>
          </div>
          <Link href="/dorms?university=kmitl" className="shrink-0 font-semibold text-brand-700 underline underline-offset-4">See all</Link>
        </div>
        <div className="fd-stagger mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {dorms.slice(0, 3).map((d) => <DormCard key={d.id} d={d} />)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h2 className="text-2xl font-bold">How it works</h2>
        <div className="relative mt-8">
          <div aria-hidden="true" className="fd-route absolute left-[18px] right-[18px] top-[17px] hidden border-t-[3px] border-dashed border-brand-200 md:block" />
          <ol className="fd-stagger relative grid gap-5 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-3 md:flex-col">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 font-bold text-white ring-4 ring-white">{i + 1}</span>
                <span className="pt-1.5 text-[15px] font-medium md:pt-0">{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-12 flex flex-col items-start gap-4 rounded-3xl bg-ink-900 p-8 text-white md:flex-row md:items-center">
          <div className="flex-1">
            <h2 className="text-xl font-bold">Own a dorm near campus?</h2>
            <p className="text-ink-200">List it for free. Verify your phone and confirm vacancy every week to stay on top.</p>
          </div>
          <Link href="/owners" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink-900 hover:bg-brand-50">Register my dorm</Link>
        </div>
      </section>
    </>
  );
}
