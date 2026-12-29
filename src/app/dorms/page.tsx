import Link from "next/link";
import { FilterForm } from "@/components/FilterForm";
import { getUniversities, searchDorms, type DormFilters } from "@/lib/data";
import { baht, vacancyStatus } from "@/lib/labels";
import { Badge, Stars } from "@/components/Badge";
import { PhotoBox } from "@/components/DormCard";
import { Icon } from "@/components/Icon";

export default async function DormsPage({ searchParams }: PageProps<"/dorms">) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined));
  const f: DormFilters = {
    university: one("university") ?? "kmitl",
    maxBudget: Number(one("budget")?.replace(/[^0-9]/g, "")) || undefined,
    vacancy: one("vacancy") === "1",
    atCost: one("atcost") === "1",
    roomForTwo: one("two") === "1",
    phone: one("phone") === "1",
    sort: (one("sort") as DormFilters["sort"]) ?? "real",
  };
  const [unis, dorms] = await Promise.all([getUniversities(), searchDorms(f)]);
  const uni = unis.find((u) => u.id === f.university);
  const chk = (name: string, label: string, on?: boolean) => (
    <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" name={name} value="1" defaultChecked={on} className="size-5 accent-brand-600" />{label}</label>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-sm text-ink-600"><Link href="/" className="underline underline-offset-2">Home</Link> / Dorms</p>
      <h1 className="mt-2 text-3xl font-bold">Dorms near {uni?.short_name ?? "campus"}</h1>
      <p className="text-ink-600">{dorms.length} dorms · {dorms.some((d) => d.source_note) ? "sample data and public listings" : "sample data"}</p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[300px_1fr]">
        <FilterForm action="/dorms" className="flex h-fit flex-col gap-4 rounded-3xl p-5 ring-1 ring-ink-200">
          <input type="hidden" name="university" value={f.university} />
          <b>Filters</b>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Budget per month
            <span className="flex h-12 items-center rounded-xl border border-ink-300 px-3 font-normal">
              <input name="budget" inputMode="numeric" defaultValue={f.maxBudget ?? ""} placeholder="Any" className="w-full min-w-0 outline-none" aria-label="Budget per month in baht" />
              <span className="text-ink-500">฿</span>
            </span>
          </label>
          {chk("vacancy", "Vacancy confirmed this week", f.vacancy)}
          {chk("atcost", "Electricity at utility cost", f.atCost)}
          {chk("two", "Room for two", f.roomForTwo)}
          {chk("phone", "Owner phone verified", f.phone)}
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Sort by
            <select name="sort" defaultValue={f.sort} className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
              <option value="real">Lowest real cost</option>
              <option value="distance">Closest to campus</option>
              <option value="rating">Best reviewed</option>
            </select>
          </label>
          <button className="h-12 rounded-full bg-brand-600 font-semibold text-white hover:bg-brand-700">Apply filters</button>
          <Link href={`/dorms?university=${f.university}`} className="text-center text-sm text-brand-700 underline underline-offset-2">Clear all</Link>
        </FilterForm>

        <div className="fd-stagger flex flex-col gap-4">
          {dorms.length === 0 && (
            <div className="rounded-3xl bg-ink-50 p-8 text-center"><b>No dorms match these filters.</b><p className="text-ink-600">Try a higher budget or clear a filter.</p></div>
          )}
          {dorms.map((d) => {
            const v = vacancyStatus(d);
            return (
              <Link key={d.id} href={`/dorms/${d.id}`} className="fd-lift group grid gap-4 rounded-3xl bg-white p-3 ring-1 ring-ink-200 sm:grid-cols-[220px_1fr]">
                <div className="overflow-hidden rounded-2xl"><PhotoBox className="fd-zoom" label={`${d.name} photo`} src={d.photo_urls?.[0] ?? d.photo_url} /></div>
                <div className="flex flex-col gap-2 py-1 pr-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-bold">{d.name}</h2>
                    <span className="flex items-center gap-1.5 text-sm">{d.rating ? (<><Stars value={d.rating} size={13} /><b>{d.rating}</b><span className="text-ink-600">({d.reviewCount})</span></>) : <span className="text-ink-500">No reviews yet</span>}</span>
                  </div>
                  <span className="flex items-center gap-1.5 text-sm text-ink-600"><Icon name="walk" size={14} />{d.distance_m} m · {d.walk_min} min walk · {d.address}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {v.confirmed && d.rooms_available > 0 ? <Badge small>{d.rooms_available} {d.rooms_available === 1 ? "room" : "rooms"} · confirmed {v.days === 0 ? "today" : `${v.days}d ago`}</Badge> : <Badge small kind="neu" soft>Vacancy not confirmed</Badge>}
                    {d.phone_verified ? <Badge small soft>Phone verified</Badge> : <Badge small kind="amb" soft>Phone not verified</Badge>}
                    {d.room_for_two && <Badge small kind="info" soft>Room for two</Badge>}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-x-6 gap-y-1 pt-1 text-sm">
                    <span className="whitespace-nowrap"><span className="text-ink-600">Advertised</span> <b className="text-base">{baht(d.rent_min)}</b></span>
                    <span className="whitespace-nowrap"><span className="text-ink-600">Real cost (tenants)</span> <b className="text-base">{d.cost ? baht(d.cost.total) : "—"}</b></span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
