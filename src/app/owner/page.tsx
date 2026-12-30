import Link from "next/link";
import { CleanText } from "@/components/CleanText";
import { RUDE_MESSAGE } from "@/lib/moderation";
import { PageHero } from "@/components/PageHero";
import { SubmitButton } from "@/components/SubmitButton";
import { redirect } from "next/navigation";
import { getCurrentUser, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Badge, Stars } from "@/components/Badge";
import { Icon } from "@/components/Icon";
import { avg, baht, vacancyStatus } from "@/lib/labels";
import type { Dorm, Review } from "@/lib/types";
import { confirmVacancy, removePhoto, replyToReview, updateLocation, updatePhoto, updatePrices } from "./actions";
import { mapUrl } from "@/lib/mapLink";
import { UploadField } from "@/components/UploadField";
import { initLang, t } from "@/lib/i18n";

type OwnerDorm = Dorm & { status: "draft" | "published" | "hidden" };
const SAVED: Record<string, string> = { vacancy: "Vacancy confirmed. Students see it as confirmed today.", price: "Prices saved.", reply: "Reply posted.", photo: "Photos saved.", photo_removed: "Photo removed.", nophoto: "Choose a photo and wait for \"Uploaded\" before saving.", map: "Map pin saved. \"Open map\" on your dorm page now goes right to it." };
const field = "h-11 rounded-xl border border-ink-300 bg-white px-3 font-normal";

export default async function OwnerDashboard({ searchParams }: PageProps<"/owner">) {
  await initLang();
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    if (!demoMode) redirect("/login?next=/owner");
    return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-2xl font-bold">{t("Owner dashboard")}</h1><p className="mt-2 text-ink-600">{t("Demo mode: connect the database to use this page.")}</p></div>;
  }
  const sb = await createClient();
  const { data } = await sb.from("dorms").select("*").eq("owner_id", user.id).order("created_at");
  const dorms = (data ?? []) as OwnerDorm[];
  const ids = dorms.map((d) => d.id);
  const { data: rv } = ids.length ? await sb.from("public_reviews").select("*").in("dorm_id", ids).order("created_at", { ascending: false }) : { data: [] };
  const reviews = (rv ?? []) as Review[];

  return (
<>
    <PageHero title={t("Owner dashboard")} right={<Link href="/owners#start" className="fd-btn inline-flex h-11 items-center rounded-[3px] bg-white px-5 font-semibold text-brand-700 ring-1 ring-brand-600 hover:bg-brand-50">{t("Add another dorm")}</Link>}>
      {user.name} · {dorms.length} {t(t(dorms.length === 1 ? "dorm" : "dorms"))}
    </PageHero>
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-2 sm:px-6">

      {sp.submitted === "1" && <p role="status" className="mt-6 rounded-2xl bg-ok-50 p-4 text-sm text-ok-700">{t("Sent. An admin will check your documents, then your dorm goes live.")}</p>}
      {typeof sp.saved === "string" && SAVED[sp.saved] && <p role="status" className="mt-6 rounded-2xl bg-ok-50 p-4 text-sm text-ok-700">{t(SAVED[sp.saved])}</p>}
      {sp.error === "rude" && <p role="alert" className="mt-6 rounded-2xl bg-alert-50 p-4 text-sm text-alert-700">{t(RUDE_MESSAGE)}</p>}
      {sp.error === "price" && <p className="mt-6 rounded-2xl bg-alert-50 p-4 text-sm text-alert-700">{t("Lowest rent must be at least 500 ฿.")}</p>}

      {dorms.length === 0 && (
        <div className="mt-8 rounded-3xl bg-ink-50 p-8 text-center">
          <h2 className="text-xl font-bold">{t("No dorms yet")}</h2>
          <p className="mt-2 text-ink-700">{t("Verify your phone and add your dorm. It takes about 5 minutes.")}</p>
          <Link href="/owners#start" className="fd-btn mt-5 inline-flex h-12 items-center rounded-[3px] bg-brand-600 px-7 font-semibold text-white">{t("Register my dorm")}</Link>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-8">
        {dorms.map((d) => {
          const v = vacancyStatus(d);
          const rs = reviews.filter((r) => r.dorm_id === d.id);
          const rating = avg(rs);
          const stale = !v.confirmed;
          const photos: string[] = d.photo_urls?.length ? d.photo_urls : d.photo_url ? [d.photo_url] : [];
          return (
            <section key={d.id} id={`d-${d.id}`} className="scroll-mt-6 rounded-3xl p-6 ring-1 ring-ink-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold">{d.name}</h2>
                  <p className="text-sm text-ink-600">{d.address}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {d.status === "published" ? <Badge>{t("Live")}</Badge> : d.status === "draft" ? <Badge kind="info" soft>{t("Waiting for admin check")}</Badge> : <Badge kind="neu" soft>{t("Hidden")}</Badge>}
                  {d.phone_verified ? <Badge soft>{t("Phone verified")}</Badge> : <Badge kind="amb" soft>{t("Phone not verified")}</Badge>}
                  {d.status === "published" && <Link href={`/dorms/${d.id}`} className="inline-flex h-7 items-center rounded-[3px] px-3 text-[13px] font-semibold text-brand-700 ring-1 ring-brand-600">{t("View page")}</Link>}
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-ink-50 p-4"><div className="text-xs text-ink-600">{t("Rating")}</div><div className="flex items-center gap-2 text-2xl font-bold">{rating ?? "—"} {rating && <Stars value={rating} />}</div><div className="text-xs text-ink-600">{rs.length}  {t("reviews")}</div></div>
                <div className="rounded-2xl bg-ink-50 p-4"><div className="text-xs text-ink-600">{t("Rooms free")}</div><div className="text-2xl font-bold">{d.rooms_available}</div><div className="text-xs text-ink-600">{v.confirmed ? t("confirmed {0}", v.days === 0 ? t("today") : `${v.days} days ago`) : t("not confirmed in 7 days")}</div></div>
                <div className="rounded-2xl bg-ink-50 p-4"><div className="text-xs text-ink-600">{t("Rent")}</div><div className="text-2xl font-bold">{baht(d.rent_min)}</div><div className="text-xs text-ink-600">{d.rent_max ? t("up to {0}", baht(d.rent_max)) : t("per month")}</div></div>
              </div>

              <form action={confirmVacancy} className={`mt-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-end ${stale ? "bg-check-50" : "bg-ok-50"}`}>
                <input type="hidden" name="dorm_id" value={d.id} />
                <div className="flex-1 text-sm">
                  <b>{stale ? t("Confirm your vacancy") : t("Vacancy is up to date")}</b>
                  <div className="text-ink-700">{stale ? t("Students only see \"available\" when you confirm at least every 7 days.") : t("Confirm again any time the number changes.")}</div>
                </div>
                <label className="flex flex-col gap-1 text-sm font-semibold">{t("Rooms free now")}
                  <input name="rooms_available" type="number" min={0} defaultValue={d.rooms_available} className={`${field} w-32`} />
                </label>
                <SubmitButton pendingText={t("Confirming…")} className="fd-btn h-11 rounded-[3px] bg-brand-600 px-6 font-semibold text-white">{t("Confirm")}</SubmitButton>
              </form>

              <details className="mt-4 rounded-2xl ring-1 ring-ink-200">
                <summary className="cursor-pointer p-4 font-semibold">{t("Dorm photos")}{photos.length ? ` · ${photos.length}` : ""}</summary>
                <div className="flex flex-col gap-4 px-4 pb-4">
                  {photos.length > 0 && (
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {photos.map((url, i) => (
                        <li key={url} className="relative overflow-hidden rounded-xl ring-1 ring-ink-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt={t("{0} photo {1}", d.name, i + 1)} className="aspect-[4/3] w-full object-cover" />
                          {i === 0 && <span className="absolute bottom-0 left-0 rounded-tr-lg bg-ink-800 px-2 py-1 text-xs font-semibold text-white">{t("Main photo")}</span>}
                          {d.hidden_photos?.includes(url) && <span className="absolute inset-x-0 top-0 bg-alert-700/90 px-2 py-1 text-xs font-semibold text-white">{t("Hidden after a report · an admin is checking")}</span>}
                          <form action={removePhoto} className="absolute right-1.5 top-1.5">
                            <input type="hidden" name="dorm_id" value={d.id} />
                            <input type="hidden" name="url" value={url} />
                            <SubmitButton pendingText="" title={t("Remove photo")} className="size-8 rounded-full bg-white text-ink-900 shadow ring-1 ring-ink-200 hover:bg-alert-50 hover:text-alert-700"><Icon name="x" size={16} /><span className="sr-only">{t("Remove photo")} {i + 1}</span></SubmitButton>
                          </form>
                        </li>
                      ))}
                    </ul>
                  )}
                  {photos.length < 8 && (
                    <form action={updatePhoto} className="flex flex-col gap-3">
                      <input type="hidden" name="dorm_id" value={d.id} />
                      <UploadField bucket="dorm-photos" name="photo_path" accept="image/jpeg,image/png,image/webp" max={8 - photos.length} label={photos.length ? t("Add more photos") : t("Add photos")} hint={t("The first photo is the one shown in search.")} />
                      <SubmitButton className="fd-btn h-11 self-start rounded-[3px] bg-ink-900 px-6 font-semibold text-white">{t("Save photos")}</SubmitButton>
                    </form>
                  )}
                </div>
              </details>

              <details className="mt-3 rounded-2xl ring-1 ring-ink-200">
                <summary className="cursor-pointer p-4 font-semibold">{t("Edit prices")}</summary>
                <form action={updatePrices} className="grid gap-3 px-4 pb-4 sm:grid-cols-3">
                  <input type="hidden" name="dorm_id" value={d.id} />
                  <label className="flex flex-col gap-1 text-sm font-semibold">{t("Lowest rent (฿)")}<input name="rent_min" type="number" min={500} required defaultValue={d.rent_min} className={field} /></label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">{t("Highest rent (฿)")}<input name="rent_max" type="number" min={500} defaultValue={d.rent_max ?? ""} className={field} /></label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">{t("Other fees (฿)")}<input name="other_fees" type="number" min={0} defaultValue={d.advertised_other_fees} className={field} /></label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">{t("Electricity (฿ / unit)")}<input name="elec_rate" type="number" step="0.01" min={0} defaultValue={d.advertised_elec_rate ?? ""} className={field} /></label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">{t("Water (฿ / unit)")}<input name="water_rate" type="number" step="0.01" min={0} defaultValue={d.advertised_water_rate ?? ""} className={field} /></label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">{t("Your MEA bill (฿ / unit)")}<input name="utility_cost" type="number" step="0.01" min={0} defaultValue={d.utility_cost_per_unit ?? ""} className={field} /></label>
                  <p className="text-xs text-ink-600 sm:col-span-3">{t("If you charge more per unit than your own bill, students see \"Above utility cost\".")}</p>
                  <SubmitButton className="fd-btn h-11 rounded-[3px] bg-ink-900 font-semibold text-white sm:w-fit sm:px-8">{t("Save prices")}</SubmitButton>
                </form>
              </details>

              <details className="mt-3 rounded-2xl ring-1 ring-ink-200" open={d.lat == null || sp.error === "map"}>
                <summary className="cursor-pointer p-4 font-semibold">{d.lat != null ? t("Map pin") : t("Pin your dorm on the map")}</summary>
                <form action={updateLocation} className="flex flex-col gap-3 px-4 pb-4">
                  <input type="hidden" name="dorm_id" value={d.id} />
                  {d.lat != null && <p className="text-sm text-ink-600">{t("Pinned at {0}, {1}.", String(d.lat), String(d.lng))} <a href={mapUrl(d)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">{t("Check on map")}</a></p>}
                  <label className="flex flex-col gap-1 text-sm font-semibold">{t("Google Maps link or coordinates")}
                    <input name="map" required maxLength={2000} placeholder="https://maps.app.goo.gl/…  or  13.7299, 100.7782" className={field} />
                  </label>
                  <p className="text-xs text-ink-600">{t("In Google Maps, find your dorm, tap Share and copy the link. Or press and hold the spot and copy the numbers.")}</p>
                  {sp.error === "map" && <p role="alert" className="text-sm font-semibold text-alert-700">{t("We couldn't read a place in Thailand from that. Paste the Share link or numbers like 13.7299, 100.7782.")}</p>}
                  <SubmitButton className="fd-btn h-11 rounded-[3px] bg-ink-900 font-semibold text-white sm:w-fit sm:px-8">{t("Save map pin")}</SubmitButton>
                </form>
              </details>

              <div className="mt-6">
                <h3 className="text-lg font-bold">{t("Reviews")}</h3>
                {rs.length === 0 && <p className="mt-2 text-sm text-ink-600">{t("No reviews yet.")}</p>}
                <div className="flex flex-col">
                  {rs.map((r) => (
                    <article key={r.id} className="flex flex-col gap-2 border-t border-ink-100 py-4 first:border-t-0">
                      <div className="flex items-center justify-between gap-3 text-sm"><b>{t("Verified tenant ·")} {r.stayed_from}–{r.stayed_to ?? "now"}</b><Stars value={(r.rating_clean + r.rating_safety + r.rating_noise + r.rating_repairs) / 4} /></div>
                      <p className="text-[15px] text-ink-700">{r.body}</p>
                      <form action={replyToReview} className="flex flex-col gap-2 sm:flex-row">
                        <input type="hidden" name="dorm_id" value={d.id} />
                        <input type="hidden" name="review_id" value={r.id} />
                        <div className="flex flex-1 flex-col gap-1"><CleanText as="input" name="reply" maxLength={500} defaultValue={r.owner_reply ?? ""} placeholder={t("Reply as the owner")} aria-label={t("Your reply")} className={field} /></div>
                        <SubmitButton className="fd-btn h-11 rounded-[3px] px-5 font-semibold text-brand-700 ring-1 ring-brand-600">{r.owner_reply ? t("Update reply") : t("Reply")}</SubmitButton>
                      </form>
                    </article>
                  ))}
                </div>
                <p className="mt-2 text-xs text-ink-600">{t("You can reply, but you cannot edit or delete reviews. Reviewers stay anonymous to you.")}</p>
              </div>
            </section>
          );
        })}
      </div>
    </div>
    </>
  );
}
