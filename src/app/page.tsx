import Link from "next/link";
import { getUniversities, searchDorms } from "@/lib/data";
import { DormCard } from "@/components/DormCard";
import { Icon } from "@/components/Icon";

const WHY = [
  { icon: "bolt", title: "Real costs, not just ads", text: "See what tenants actually paid each month next to the owner's price, and whether electricity is charged at the utility's cost." },
  { icon: "shield", title: "Reviews from real tenants", text: "Only tenants whose stay we checked can review. Reviews are anonymous and owners can reply but never delete them." },
  { icon: "phone", title: "Owners you can reach", text: "Owners verify their phone, confirm vacancy every 7 days, and their response rate is shown on every listing." },
];
const STEPS = ["Pick your campus and budget", "Compare real monthly costs and reviews", "Call a phone-verified owner", "After you move in, verify your stay and review"];

export default async function Home() {
  const [unis, dorms] = await Promise.all([getUniversities(), searchDorms({ university: "kmitl", vacancy: true })]);
  return (
    <>
      <section className="bg-brand-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.1fr_1fr] md:py-16">
          <div className="fd-hero-text flex flex-col gap-5">
            <span className="w-fit rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-700 ring-1 ring-brand-200">For university students</span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">Find a fair dorm before you sign</h1>
            <p className="max-w-xl text-lg text-ink-700">Real monthly costs from verified tenants, reviews owners can&apos;t delete, and rooms confirmed available every week.</p>
          </div>
          <form action="/dorms" className="fd-hero-card flex min-w-0 flex-col gap-4 rounded-3xl bg-white p-6 shadow-xl ring-1 ring-ink-100">
            <h2 className="text-lg font-bold">Search dorms near campus</h2>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">University
              <select name="university" defaultValue="kmitl" className="h-12 w-full min-w-0 rounded-xl border border-ink-300 bg-white px-3 font-normal">
                {unis.map((u) => <option key={u.id} value={u.id} disabled={!u.active}>{u.short_name}{u.active ? "" : " (coming soon)"}</option>)}
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Budget per month
                <span className="flex h-12 items-center rounded-xl border border-ink-300 px-3 font-normal">
                  <input name="budget" inputMode="numeric" placeholder="e.g. 5000" className="w-full min-w-0 outline-none" aria-label="Budget per month in baht" />
                  <span className="text-ink-500">฿</span>
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Sort by
                <select name="sort" defaultValue="real" className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
                  <option value="real">Lowest real cost</option>
                  <option value="distance">Closest to campus</option>
                  <option value="rating">Best reviewed</option>
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" name="vacancy" value="1" defaultChecked className="size-5 accent-brand-600" />Only rooms confirmed available this week</label>
            <button className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 font-semibold text-white hover:bg-brand-700"><Icon name="search" size={18} />Search dorms</button>
          </form>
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
        <ol className="fd-stagger mt-6 grid gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-3 rounded-2xl p-1">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 font-bold text-white">{i + 1}</span>
              <span className="pt-1.5 text-[15px] font-medium">{s}</span>
            </li>
          ))}
        </ol>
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
