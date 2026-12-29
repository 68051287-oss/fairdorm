import Link from "next/link";
import { FilterForm } from "@/components/FilterForm";
import { getUniversities, searchDorms, type DormFilters } from "@/lib/data";
import { baht, vacancyStatus } from "@/lib/labels";
import { Badge, Stars } from "@/components/Badge";
import { PhotoBox } from "@/components/DormCard";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/PageHero";
import { initLang, t } from "@/lib/i18n";

export default async function DormsPage({ searchParams }: PageProps<"/dorms">) {
  await initLang();
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined));
  const f: DormFilters = {
    q: one("q")?.slice(0, 60) ?? "",
    university: one("university") ?? "kmitl",
    maxBudget: Number(one("budget")?.replace(/[^0-9]/g, "")) || undefined,
    vacancy: one("vacancy") === "1",
    atCost: one("atcost") === "1",
    roomForTwo: one("two") === "1",
    phone: one("phone") === "1",
    sort: (one("sort") as DormFilters["sort"]) ?? "real",
  };
  const [unis, dorms, all] = await Promise.all([getUniversities(), searchDorms(f), searchDorms({ university: f.university })]);
  const uni = unis.find((u) => u.id === f.university);
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, "");
  const nameMatches = f.q ? all.filter((d) => norm(`${d.name} ${d.address ?? ""}`).includes(norm(f.q!))).length : 0;
  const chk = (name: string, label: string, on?: boolean) => (
    <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" name={name} value="1" defaultChecked={on} className="size-5 accent-brand-600" />{label}</label>
  );

  return (
    <>
    <PageHero
      crumb={<><Link href="/" className="underline underline-offset-2">{t("Home")}</Link>  {t("/ Dorms")}</>}
      title={t("Dorms near {0}", uni?.short_name ?? "campus")}
      right={
        <div className="flex w-[min(100vw-2rem,460px)] items-center gap-2 rounded-[3px] bg-white p-1.5 pl-4 text-ink-900 shadow-lg ring-1 ring-ink-100 focus-within:ring-2 focus-within:ring-brand-600">
          <Icon name="search" size={18} className="shrink-0 text-ink-500" />
          <input form="dorm-filters" name="q" type="search" list="dorm-names" defaultValue={f.q} placeholder={t("Search a dorm name or area")} aria-label={t("Search a dorm name or area")} className="h-10 min-w-0 flex-1 bg-transparent outline-none focus-visible:outline-none" />
          <datalist id="dorm-names">{all.map((d) => <option key={d.id} value={d.name} />)}</datalist>
          <button form="dorm-filters" className="fd-btn h-10 shrink-0 rounded-[3px] bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">{t("Search")}</button>
        </div>
      }
    >
      {dorms.length} {t(t(dorms.length === 1 ? "dorm" : "dorms"))}{f.q ? <>  {t("matching “")}{f.q}”</> : null} · {dorms.some((d) => d.source_note) ? t("sample data and public listings") : t("sample data")}
    </PageHero>
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mt-6 grid gap-8 lg:grid-cols-[300px_1fr]">
        <FilterForm id="dorm-filters" action="/dorms" className="flex h-fit flex-col gap-4 rounded-3xl p-5 ring-1 ring-ink-200">
          <input type="hidden" name="university" value={f.university} />
          <b>{t("Filters")}</b>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Budget per month")}
            <span className="flex h-12 items-center rounded-xl border border-ink-300 px-3 font-normal">
              <input name="budget" inputMode="numeric" defaultValue={f.maxBudget ?? ""} placeholder={t("Any")} className="w-full min-w-0 outline-none" aria-label={t("Budget per month in baht")} />
              <span className="text-ink-500">฿</span>
            </span>
          </label>
          {chk("vacancy", t("Vacancy confirmed this week"), f.vacancy)}
          {chk("atcost", t("Electricity at utility cost"), f.atCost)}
          {chk("two", t("Room for two"), f.roomForTwo)}
          {chk("phone", t("Owner phone verified"), f.phone)}
          <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Sort by")}
            <select name="sort" defaultValue={f.sort} className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
              <option value="real">{t("Lowest real cost")}</option>
              <option value="distance">{t("Closest to campus")}</option>
              <option value="rating">{t("Best reviewed")}</option>
            </select>
          </label>
          <button className="fd-btn h-12 rounded-[3px] bg-brand-600 font-semibold text-white hover:bg-brand-700">{t("Apply filters")}</button>
          <Link href={`/dorms?university=${f.university}`} className="text-center text-sm text-brand-700 underline underline-offset-2">{t("Clear all")}</Link>
        </FilterForm>

        <div className="fd-stagger flex flex-col gap-4">
          {dorms.length === 0 && (
            <div className="rounded-3xl bg-ink-50 p-8 text-center">{f.q && nameMatches > 0 ? <><b>{nameMatches} {nameMatches === 1 ? t("dorm matches") : t("dorms match")} “{f.q}{t("”, but not your filters.")}</b><p className="text-ink-600"><Link href={`/dorms?university=${f.university}&q=${encodeURIComponent(f.q)}`} className="font-semibold text-brand-700 underline">{t("Show")} {t(t(nameMatches === 1 ? "it" : "them"))}  {t("without filters")}</Link></p></> : f.q ? <><b>{t("No dorm matches “")}{f.q}”.</b><p className="text-ink-600">{t("Check the spelling, try part of the name, or")} <Link href={`/dorms?university=${f.university}`} className="font-semibold text-brand-700 underline">{t("see all dorms")}</Link>.</p></> : <><b>{t("No dorms match these filters.")}</b><p className="text-ink-600">{t("Try a higher budget or clear a filter.")}</p></>}</div>
          )}
          {dorms.map((d) => {
            const v = vacancyStatus(d);
            return (
              <Link key={d.id} href={`/dorms/${d.id}`} className="fd-lift group grid gap-4 rounded-3xl bg-white p-3 ring-1 ring-ink-200 sm:grid-cols-[220px_1fr]">
                <div className="overflow-hidden rounded-2xl"><PhotoBox className="fd-zoom" label={t("{0} photo", d.name)} src={d.photo_urls?.[0] ?? d.photo_url} /></div>
                <div className="flex flex-col gap-2 py-1 pr-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-bold">{d.name}</h2>
                    <span className="flex items-center gap-1.5 text-sm">{d.rating ? (<><Stars value={d.rating} size={13} /><b>{d.rating}</b><span className="text-ink-600">({d.reviewCount})</span></>) : <span className="text-ink-500">{t("No reviews yet")}</span>}</span>
                  </div>
                  <span className="flex items-center gap-1.5 text-sm text-ink-600"><Icon name="walk" size={14} />{d.distance_m}  {t("m ·")} {d.walk_min}  {t("min walk ·")} {d.address}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {v.confirmed && d.rooms_available > 0 ? <Badge small>{d.rooms_available} {t(t(d.rooms_available === 1 ? "room" : "rooms"))}  {t("· confirmed")} {v.days === 0 ? t("today") : t("{0}d ago", v.days)}</Badge> : <Badge small kind="neu" soft>{t("Vacancy not confirmed")}</Badge>}
                    {d.phone_verified ? <Badge small soft>{t("Phone verified")}</Badge> : <Badge small kind="amb" soft>{t("Phone not verified")}</Badge>}
                    {d.room_for_two && <Badge small kind="info" soft>{t("Room for two")}</Badge>}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-x-6 gap-y-1 pt-1 text-sm">
                    <span className="whitespace-nowrap"><span className="text-ink-600">{t("Advertised")}</span> <b className="text-base">{baht(d.rent_min)}</b></span>
                    <span className="whitespace-nowrap"><span className="text-ink-600">{t("Real cost (tenants)")}</span> <b className="text-base">{d.cost ? baht(d.cost.total) : "—"}</b></span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
    </>
  );
}
