import { hasPin, mapUrl } from "@/lib/mapLink";
import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { notFound } from "next/navigation";
import { getDorm, getTariffs, latestTariff, getUniversities } from "@/lib/data";
import { avg, baht, baht2, categoryAverages, depositStat, electricityLabel, leaseApplies, leaseResult, vacancyStatus, waterLabel, type UtilityLabel } from "@/lib/labels";
import { Badge, Stars } from "@/components/Badge";
import { PhotoBox } from "@/components/DormCard";
import { Icon } from "@/components/Icon";
import { reportCantReach } from "./actions";
import { ReportButton, ReportNotice } from "@/components/ReportButton";
import { initLang, t } from "@/lib/i18n";

function LabelBadge({ l }: { l: UtilityLabel | null }) {
  if (!l) return null;
  return <Badge small kind={l.kind} soft={l.kind === "amb"}>{t(l.text)}</Badge>;
}

export default async function DormPage({ params, searchParams }: PageProps<"/dorms/[id]">) {
  await initLang();
  const { id } = await params;
  const sp = await searchParams;
  const [data, tariffs, unis] = await Promise.all([getDorm(id), getTariffs(), getUniversities()]);
  if (!data) notFound();
  const { dorm: d, cost, reviews, reach } = data;
  const photos: string[] = d.photo_urls?.length ? d.photo_urls : d.photo_url ? [d.photo_url] : [];
  const mapHref = d.is_sample ? null : mapUrl(d);
  const uni = unis.find((u) => u.id === d.university_id);
  const provider = uni?.utility_provider ?? "MEA";
  const elecT = latestTariff(tariffs, provider, "electricity");
  const waterT = latestTariff(tariffs, provider === "PEA" ? "PWA" : "MWA", "water");

  const tenantElec = cost?.elec_rate != null ? Number(cost.elec_rate) : null;
  const tenantWater = cost?.water_rate != null ? Number(cost.water_rate) : null;
  const elecL = electricityLabel(tenantElec ?? (d.advertised_elec_rate != null ? Number(d.advertised_elec_rate) : null), d, elecT);
  const waterL = waterLabel(tenantWater ?? (d.advertised_water_rate != null ? Number(d.advertised_water_rate) : null), waterT);
  const v = vacancyStatus(d);
  const rating = avg(reviews);
  const dep = depositStat(reviews);
  const applies = leaseApplies(d);
  const lease = leaseResult(d);
  const reported = sp.reported;

  const row = (k: string, adv: string, real: React.ReactNode, head = false) => (
    <div className={`grid grid-cols-[1.1fr_1fr_1.4fr] items-start gap-3 px-3 py-3 text-[15px] ${head ? "rounded-xl bg-ink-50 font-bold" : "border-b border-ink-100"}`}>
      <span>{k}</span><span>{adv}</span><div>{real}</div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <ReportNotice value={sp.report} />
      <p className="text-sm text-ink-600"><Link href="/" className="underline underline-offset-2">{t("Home")}</Link> / <Link href={`/dorms?university=${d.university_id}`} className="underline underline-offset-2">{t("Dorms near")} {uni?.short_name}</Link> / {d.name}</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{d.name}</h1>
          <p className="text-ink-600">{d.address} · {d.distance_m}  {t("m from campus ·")} {mapHref ? <a href={mapHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">{hasPin(d) ? t("Open map") : t("Search on map")}</a> : <span className="text-ink-500">{t("Sample dorm, not on the map")}</span>} {d.is_sample && <span className="ml-1 rounded-[3px] bg-check-50 px-2 py-0.5 text-xs font-semibold text-check-700">{t("Sample data")}</span>}{d.source_note && <span className="ml-1 rounded-[3px] bg-check-50 px-2 py-0.5 text-xs font-semibold text-check-700">{t("Public listing")}</span>}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {d.phone_verified ? <Badge>{t("Phone verified")}</Badge> : <Badge kind="amb" soft>{t("Phone not verified")}</Badge>}
          {v.confirmed && d.rooms_available > 0 ? <Badge>{t("Vacancy confirmed")} {v.days === 0 ? t("today") : t("{0} days ago", v.days)}</Badge> : <Badge kind="neu" soft>{t("Vacancy not confirmed")}</Badge>}
          {d.response_rate != null && <Badge kind="info" soft>{t("Replies ·")} {d.response_rate}%</Badge>}
        </div>
      </div>

      {d.source_note && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-check-50 p-4 text-sm text-check-700 sm:flex-row sm:items-center">
          <Icon name="info" size={18} className="shrink-0" />
          <span className="flex-1"><b>{t("From a public listing, not verified.")}</b>  {t("Name, area, rent and distance come from")} {d.source_url ? <a href={d.source_url} target="_blank" rel="noopener noreferrer" className="underline">{d.source_note}</a> : d.source_note}{t(". The owner hasn't joined FairDorm yet, so there are no verified costs or reviews.")}</span>
          <Link href="/owners" className="shrink-0 font-semibold underline underline-offset-2">{t("Own this dorm? Claim it")}</Link>
        </div>
      )}
      {reach >= 3 && (
        <div className="mt-5 flex gap-3 rounded-2xl bg-alert-50 p-4 text-sm text-alert-700">
          <Icon name="flag" size={18} className="mt-0.5 shrink-0" />
          <span><b>{reach}  {t("students couldn't reach this owner in the last 30 days.")}</b>  {t("We asked the owner to verify their phone again, and the dorm is shown lower in search until they do.")}</span>
        </div>
      )}
      <div className="mt-6 grid gap-3 md:h-[380px] md:grid-cols-[2fr_1fr]">
        <PhotoBox className="rounded-3xl md:aspect-auto md:h-full" label={t("{0} main photo", d.name)} src={photos[0]} />
        <div className="hidden grid-rows-2 gap-3 md:grid">
          {[1, 2].map((i) =>
            photos[i] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={photos[i]} alt={t("{0} photo {1}", d.name, i + 1)} className="h-full min-h-0 w-full rounded-3xl object-cover" />
            ) : (
              <div key={i} className={`rounded-3xl ${i === 1 ? "bg-brand-50" : "bg-ink-50"}`} aria-hidden="true" />
            )
          )}
        </div>
      </div>
      {photos.length > 3 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {photos.slice(3).map((u, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={u} src={u} alt={t("{0} photo {1}", d.name, i + 4)} className="h-28 w-40 shrink-0 rounded-2xl object-cover" />
          ))}
        </div>
      )}
      {photos.length > 0 && (
        <div className="mt-2 flex justify-end">
          <ReportButton kind="dorm_photo" target={d.id} back={`/dorms/${d.id}`} photos={photos} label={t("Report a photo")} />
        </div>
      )}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-8">
          <section className="rounded-3xl p-6 ring-1 ring-ink-200">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-bold">{t("Monthly cost")}</h2>
              <span className="text-sm text-ink-600">{cost ? t("From {0} verified tenants' bills", cost.reports) : t("No tenant bills yet")}</span>
            </div>
            {cost && cost.total > d.rent_min + d.advertised_other_fees && (
              <div role="status" className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl bg-brand-50 px-5 py-4">
                <span className="text-3xl font-bold tabular-nums text-brand-700">+{baht(cost.total - d.rent_min - d.advertised_other_fees)}</span>
                <span className="text-[15px] text-ink-700">{t("a month more than the advertised rent and fees, once you add the electricity, water and extra fees tenants actually paid")}</span>
              </div>
            )}
            <div className="mt-4">
              {row("", t("Owner advertises"), t("Tenants actually paid"), true)}
              {row(t("Rent"), baht(d.rent_min), cost ? baht(cost.rent) : "—")}
              {row(t("Electricity per unit"), d.advertised_elec_rate != null ? baht2(Number(d.advertised_elec_rate)) : "—", <><span>{tenantElec != null ? baht2(tenantElec) : "—"}</span><div className="mt-1.5"><LabelBadge l={elecL} /></div></>)}
              {row(t("Water per unit"), d.advertised_water_rate != null ? baht2(Number(d.advertised_water_rate)) : "—", <><span>{tenantWater != null ? baht2(tenantWater) : "—"}</span><div className="mt-1.5"><LabelBadge l={waterL} /></div></>)}
              {row(t("Other fees"), baht(d.advertised_other_fees), cost ? baht(cost.other_fees) : "—")}
              <div className="h-2" />
              {row(t("Total per month"), t("≈ {0} + utilities", baht(d.rent_min + d.advertised_other_fees)), cost ? t("{0} (median)", baht(cost.total)) : "—", true)}
            </div>
            <div className="mt-4 flex gap-3 rounded-2xl bg-info-50 p-4 text-sm leading-relaxed">
              <Icon name="info" size={20} className="mt-0.5 shrink-0 text-info-600" />
              <div><b className="text-info-700">{t("How we compare")}</b><br />{elecL?.detail} {waterL ? t("Water: {0}", waterL.detail) : ""}  {t("This is a comparison, not a legal ruling.")}</div>
            </div>
          </section>

          <section className="rounded-3xl p-6 ring-1 ring-ink-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{t("Lease checklist")}</h2>
              {applies && lease.checked && <Badge kind={lease.passed === 3 ? "ok" : "amb"} soft>{lease.passed}  {t("of 3 passed")}</Badge>}
            </div>
            <p className="mt-2 text-[15px] text-ink-700">
              
              {t("2025 OCPB notification on residential leases.")}{" "}
              {applies ? <><b className="text-ink-900">{t("Applies to this dorm:")}</b>  {t("it rents out 3 or more units and is not a licensed dormitory.")}</> : d.units_total == null && !d.licensed_dormitory ? <><b className="text-ink-900">{t("Not known yet:")}</b>  {t("we don't know how many rooms it has or whether it is a licensed dormitory.")}</> : <><b className="text-ink-900">{t("Does not apply:")}</b> {d.licensed_dormitory ? t("this is a licensed dormitory, which the notification does not cover.") : t("it rents out fewer than 3 units.")}</>}
            </p>
            {applies && (lease.checked ? (
              <ul className="mt-4 flex flex-col gap-3">
                {lease.items.map((i) => (
                  <li key={i.text} className="flex items-center gap-3 text-[15px]">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full text-white ${i.ok ? "bg-ok-600" : "bg-check-700"}`}><Icon name={i.ok ? "check" : "bang"} size={14} /></span>
                    <span>{t(i.text)}{!i.ok && <span className="block text-sm text-check-700">{t("Not in the lease")}</span>}</span>
                  </li>
                ))}
                <li className="text-sm text-ink-600">{t("Checked from documents sent by the owner on")} {d.lease_checked_at}  {t("· the owner can appeal")}</li>
              </ul>
            ) : <p className="mt-3 rounded-2xl bg-ink-50 p-4 text-sm text-ink-700">{t("The owner has not sent a lease to check yet.")}</p>)}
          </section>

          <section id="reviews" className="rounded-3xl p-6 ring-1 ring-ink-200">
            {sp.reviewed === "1" && <p role="status" className="mb-4 rounded-xl bg-ok-50 p-3 text-sm text-ok-700">{t("Thanks. Your review and monthly cost are posted.")}</p>}
            <h2 className="text-xl font-bold">{t("Reviews from verified tenants")}</h2>
            {reviews.length ? (
              <>
                <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div className="text-center sm:w-32"><div className="text-5xl font-bold">{rating}</div><Stars value={rating ?? 0} size={16} /><div className="text-sm text-ink-600">{reviews.length} {t(t(reviews.length === 1 ? "review" : "reviews"))}</div></div>
                  <div className="flex flex-1 flex-col gap-2">
                    {categoryAverages(reviews).map((c) => (
                      <div key={c.label} className="flex items-center gap-3 text-sm">
                        <span className="w-24">{t(c.label)}</span>
                        <span className="h-2 flex-1 rounded-full bg-ink-100"><span className="block h-2 rounded-full bg-brand-600" style={{ width: `${(c.value / 5) * 100}%` }} /></span>
                        <b className="w-8 text-right">{c.value}</b>
                      </div>
                    ))}
                  </div>
                </div>
                {dep.known > 0 && <div className={`mt-5 rounded-2xl p-4 text-[15px] ${dep.fast * 2 >= dep.known ? "bg-ok-50" : "bg-check-50"}`}><b>{dep.fast}  {t("of")} {dep.known}</b>  {t("tenants got their deposit back within 7 days")}</div>}
                <div className="mt-2 flex flex-col">
                  {reviews.map((r) => (
                    <article key={r.id} className="flex flex-col gap-2 border-t border-ink-100 py-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-ink-100 text-ink-600"><Icon name="user" size={16} /></span><div><b className="text-sm">{t("Verified tenant")}</b><div className="text-xs text-ink-600">{t("Stayed")} {r.stayed_from}–{r.stayed_to ?? "now"}</div></div></div>
                        <Stars value={(r.rating_clean + r.rating_safety + r.rating_noise + r.rating_repairs) / 4} />
                      </div>
                      <p className="text-[15px] leading-relaxed text-ink-700">{r.body}</p>
                      <div>{r.deposit_returned === true && <Badge small soft>{t("Deposit returned in")} {r.deposit_days}  {t("days")}</Badge>}{r.deposit_returned === false && <Badge small kind="amb" soft>{t("Deposit not returned")}</Badge>}</div>
                      {r.owner_reply && (
                        <div className="ml-6 flex flex-col rounded-2xl bg-info-50 p-4 text-sm"><b className="text-info-700">{t("Owner reply")}</b>{r.owner_reply}
                          <ReportButton kind="reply" target={r.id} back={`/dorms/${d.id}#reviews`} label={t("Report reply")} />
                        </div>
                      )}
                      <ReportButton kind="review" target={r.id} back={`/dorms/${d.id}#reviews`} label={t("Report review")} />
                    </article>
                  ))}
                </div>
                <p className="text-xs text-ink-600">{t("Reviews are anonymous to everyone. Owners can reply but cannot delete them.")}</p>
              </>
            ) : <p className="mt-3 rounded-2xl bg-ink-50 p-4 text-sm text-ink-700">{t("No reviews yet. Lived here? Verify your stay to write the first one.")}</p>}
          </section>

          <section className="rounded-3xl p-6 ring-1 ring-ink-200">
            <h2 className="text-xl font-bold">{t("Travel time")}</h2>
            <ul className="mt-3">
              {d.travel.map((tt) => (
                <li key={tt.place} className="flex justify-between gap-4 border-b border-ink-100 py-3 text-[15px]"><span>{tt.place}</span><b className="whitespace-nowrap">{tt.time}</b></li>
              ))}
            </ul>
          </section>
        </div>

        <aside id="contact" className="flex flex-col gap-5 max-lg:order-first lg:sticky lg:top-6">
          <div className="flex flex-col gap-4 rounded-3xl p-6 shadow-lg ring-1 ring-ink-100">
            <div><span className="text-3xl font-bold">{baht(d.rent_min)}</span><span className="text-ink-600">  {t("/ month")}</span></div>
            <p className="text-sm text-ink-700">{cost ? t("Real cost ≈ {0} / month", baht(cost.total)) : t("No tenant bills yet")}{d.room_for_two && cost ? <><br />{t("Room for two ≈")} {baht(cost.total / 2)}  {t("per person")}</> : null}</p>
            {v.confirmed && d.rooms_available > 0 ? (
              <div className="flex items-center gap-2 rounded-2xl bg-ok-50 px-4 py-3 text-sm"><span className="size-2.5 rounded-full bg-ok-600" /><span><b>{d.rooms_available} {t(t(d.rooms_available === 1 ? "room" : "rooms"))}  {t("available")}</b>  {t("· confirmed")} {v.days === 0 ? t("today") : t("{0} days ago", v.days)}</span></div>
            ) : (
              <div className="rounded-2xl bg-ink-50 px-4 py-3 text-sm text-ink-700">{t("The owner hasn't confirmed vacancy in the last 7 days.")}</div>
            )}
            {d.phone_verified && d.phone ? (
              <a href={`tel:${d.phone.replace(/[^0-9+]/g, "")}`} className="fd-btn inline-flex h-12 items-center justify-center gap-2 rounded-[3px] bg-brand-600 font-semibold text-white hover:bg-brand-700"><Icon name="phone" size={18} />{t("Call owner ·")} {d.phone}</a>
            ) : (
              <span className="fd-btn inline-flex h-12 items-center justify-center rounded-[3px] bg-ink-100 font-semibold text-ink-500">{t("Phone not verified yet")}</span>
            )}
            <form action={reportCantReach} className="flex flex-col gap-2">
              <input type="hidden" name="dorm_id" value={d.id} />
              <details>
                <summary className="cursor-pointer text-center text-sm font-semibold text-alert-700 underline underline-offset-2">{t("Can't reach the owner? Tell us")}</summary>
                <div className="mt-3 flex flex-col gap-2">
                  <label className="text-sm font-semibold" htmlFor="note">{t("What happened? (optional)")}</label>
                  <textarea id="note" name="note" rows={2} maxLength={300} className="rounded-xl border border-ink-300 p-3" placeholder={t("e.g. called 3 times, no answer")} />
                  <SubmitButton pendingText={t("Sending…")} className="fd-btn h-11 rounded-[3px] bg-white font-semibold text-alert-700 ring-1 ring-alert-700 hover:bg-alert-50">{t("Send report")}</SubmitButton>
                  <span className="text-xs text-ink-600">{t("You need to log in. After 3 reports in 30 days, we ask the owner to verify their phone again.")}</span>
                </div>
              </details>
            </form>
            {reported === "1" && <p role="status" className="rounded-xl bg-ok-50 p-3 text-sm text-ok-700">{t("Thanks. We got your report.")}</p>}
            {reported === "demo" && <p className="rounded-xl bg-check-50 p-3 text-sm text-check-700">{t("Demo mode: reports are saved once the database is connected.")}</p>}
          </div>
          <div className="flex flex-col gap-3 rounded-3xl p-6 ring-1 ring-ink-200">
            <b className="text-lg">{t("Lived here?")}</b>
            <p className="text-sm text-ink-700">{t("Verified tenants can add their real costs and write an anonymous review.")}</p>
            <Link href={`/dorms/${d.id}/review`} className="fd-btn inline-flex h-11 items-center justify-center rounded-[3px] bg-brand-600 font-semibold text-white hover:bg-brand-700">{t("Write a review")}</Link>
            <Link href={`/account?dorm=${d.id}`} className="text-center text-sm font-semibold text-brand-700 underline underline-offset-2">{t("Not verified yet? Verify my stay")}</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
