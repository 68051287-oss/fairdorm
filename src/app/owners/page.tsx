import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { getCurrentUser, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/components/Icon";
import { heroPhoto } from "@/lib/photos";
import { UploadField } from "@/components/UploadField";
import { requestPhoneCode, submitDorm, verifyPhoneCode } from "./actions";
import { initLang, t } from "@/lib/i18n";

const ERRORS: Record<string, string> = {
  phone: "Use a Thai phone number like 081 234 5678.",
  code: "That code is wrong or expired. Try again or ask for a new one.",
  dorm: "Please give the dorm a name and the lowest rent.",
  save: "Could not save the dorm. Check the numbers and try again.",
  demo: "Demo mode: connect the database first.",
};
const field = "h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal";

function Step({ n, title, done, active, children }: { n: number; title: string; done?: boolean; active?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`rounded-3xl p-6 ring-1 ${active ? "ring-brand-600" : "ring-ink-200"}`}>
      <div className="flex items-center gap-3">
        <span className={`grid size-9 place-items-center rounded-full font-bold ${done ? "bg-ok-600 text-white" : active ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600"}`}>{done ? <Icon name="check" size={16} /> : n}</span>
        <h3 className="text-lg font-bold">{title}</h3>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export default async function OwnersPage({ searchParams }: PageProps<"/owners">) {
  await initLang();
  const sp = await searchParams;
  const user = await getCurrentUser();
  let phone: { phone: string; verified: boolean } | null = null;
  let dormCount = 0;
  if (user) {
    const sb = await createClient();
    const [{ data: ps }, { count }] = await Promise.all([
      sb.rpc("my_phone_status"),
      sb.from("dorms").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    ]);
    phone = Array.isArray(ps) && ps[0] ? ps[0] : null;
    dormCount = count ?? 0;
  }
  const verified = Boolean(phone?.verified);
  const sent = sp.sent === "1" && !verified;
  const demoCode = typeof sp.demo_code === "string" ? sp.demo_code : null;
  const err = typeof sp.error === "string" ? ERRORS[sp.error] : null;

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroPhoto(1800)} alt="" aria-hidden="true" className="fd-hero-photo absolute inset-0 -z-20 size-full object-cover opacity-40" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-brand-900 via-brand-900/90 to-brand-900/60" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div className="fd-hero-text">
            <span className="fd-eyebrow !text-brand-200">{t("For dorm owners")}</span>
            <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">{t("List your dorm for free. Get students who trust you.")}</h1>
            <span className="fd-rule fd-rule-light mt-5" aria-hidden="true" />
            <p className="mt-5 text-lg text-white/80">{t("Verified owners get a badge, show up when students filter by \"phone verified\", and can reply to every review.")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#start" className="fd-btn inline-flex h-12 items-center rounded-[3px] bg-brand-600 px-7 font-semibold text-white hover:bg-brand-700">{t("Register my dorm")}</a>
              {dormCount > 0 && <Link href="/owner" className="fd-btn inline-flex h-12 items-center rounded-[3px] px-7 font-semibold text-white ring-1 ring-inset ring-white/70 hover:bg-white hover:text-brand-900">{t("Go to my dashboard")}</Link>}
            </div>
          </div>
          <ul className="fd-stagger grid gap-3 sm:grid-cols-2">
            {[
              ["phone", t("Verify your phone once"), t("A 6-digit code proves students can reach you.")],
              ["shield", t("Documents checked by us"), t("Land title or house registration, then we delete the copy.")],
              ["bolt", t("Confirm vacancy in one tap"), t("Every 7 days, so students only call about real rooms.")],
              ["chat", t("Reply to reviews"), t("Tell your side. Reviews can't be deleted by anyone who paid.")],
            ].map(([icon, t, s]) => (
              <li key={t} className="rounded-3xl bg-white p-5 text-ink-900 shadow-sm">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-100 text-brand-800"><Icon name={icon} size={18} /></span>
                <b className="mt-3 block">{t}</b>
                <span className="text-sm text-ink-600">{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-2xl font-bold">{t("Pricing")}</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl p-6 ring-1 ring-ink-200"><b className="text-lg">{t("Free listing")}</b><div className="mt-1 text-3xl font-bold">0 ฿</div><p className="mt-2 text-sm text-ink-700">{t("Listing, verified badge, vacancy updates, review replies.")}</p></div>
          <div className="rounded-3xl p-6 ring-1 ring-ink-200"><b className="text-lg">{t("Owner tools (optional)")}</b><div className="mt-1 text-3xl font-bold">990 ฿ <span className="text-base font-normal text-ink-600">{t("/ year")}</span></div><p className="mt-2 text-sm text-ink-700">{t("Monthly bill and lease templates, tenant reminders, vacancy reports.")}</p></div>
        </div>
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-info-50 p-4 text-sm text-info-700"><Icon name="info" size={18} />{t("Paying never changes your place in search results or hides reviews.")}</p>
      </section>

      <section id="start" className="mx-auto max-w-3xl scroll-mt-6 px-4 pb-16 sm:px-6">
        <h2 className="text-2xl font-bold">{t("Register your dorm")}</h2>
        {err && <p className="mt-4 rounded-2xl bg-alert-50 p-4 text-sm text-alert-700">{t(err)}</p>}
        {!user ? (
          <div className="mt-5 rounded-3xl bg-ink-50 p-6">
            <p className="text-ink-700">{t("Log in first. You can use Google or your email.")}</p>
            <Link href="/login?next=/owners%23start" className="fd-btn mt-4 inline-flex h-12 items-center rounded-[3px] bg-brand-600 px-7 font-semibold text-white">{demoMode ? t("Log in (needs database)") : t("Log in to start")}</Link>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-4">
            <Step n={1} title={verified ? t("Phone verified · {0}", phone?.phone) : t("Verify your phone")} done={verified} active={!verified}>
              {!verified && (!sent ? (
                <form action={requestPhoneCode} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">{t("Phone number students will call")}
                    <input name="phone" type="tel" inputMode="tel" required placeholder="081 234 5678" defaultValue={phone?.phone ?? ""} className={field} />
                  </label>
                  <SubmitButton pendingText={t("Sending…")} className="fd-btn h-12 rounded-[3px] bg-brand-600 px-6 font-semibold text-white">{t("Send code")}</SubmitButton>
                </form>
              ) : (
                <form action={verifyPhoneCode} className="flex flex-col gap-3">
                  {demoCode && <p className="rounded-2xl bg-check-50 p-4 text-sm text-check-700"><b>{t("Demo:")}</b>  {t("SMS is not connected yet, so here is your code:")} <b className="text-lg tracking-widest">{demoCode}</b></p>}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">{t("6-digit code")}
                      <input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={`${field} tracking-[0.4em]`} />
                    </label>
                    <SubmitButton pendingText={t("Checking…")} className="fd-btn h-12 rounded-[3px] bg-brand-600 px-6 font-semibold text-white">{t("Verify")}</SubmitButton>
                  </div>
                  <Link href="/owners#start" className="text-sm font-semibold text-brand-700 underline underline-offset-2">{t("Use another number")}</Link>
                </form>
              ))}
            </Step>

            <Step n={2} title={t("Dorm details and documents")} active={verified}>
              {verified && (
                <form action={submitDorm} className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">{t("Dorm name")}
                    <input name="name" required maxLength={80} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">{t("Address")}
                    <input name="address" maxLength={160} placeholder={t("Soi, road, district")} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2"><span>{t("Google Maps link")} <span className="font-normal text-ink-500">{t("· optional")}</span></span>
                    <input name="map" maxLength={2000} placeholder="https://maps.app.goo.gl/…" className={field} />
                    <span className="text-xs font-normal text-ink-600">{t("So \"Open map\" goes right to your dorm. You can add it later too.")}</span>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">{t("Distance to campus (m)")}
                    <input name="distance_m" type="number" min={0} placeholder={t("e.g. 650")} className={field} />
                    <span className="text-xs font-normal text-ink-600">{t("We work out the walking time from this.")}</span>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Lowest rent (฿ / month)")}
                    <input name="rent_min" type="number" required min={500} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold"><span>{t("Highest rent (฿ / month)")} <span className="font-normal text-ink-500">{t("· optional")}</span></span>
                    <input name="rent_max" type="number" min={500} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Electricity you charge (฿ / unit)")}
                    <input name="elec_rate" type="number" step="0.01" min={0} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold"><span>{t("Water you charge (฿ / unit)")} <span className="font-normal text-ink-500">{t("· optional")}</span></span>
                    <input name="water_rate" type="number" step="0.01" min={0} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold"><span>{t("Your own electricity bill (฿ / unit)")} <span className="font-normal text-ink-500">{t("· optional")}</span></span>
                    <input name="utility_cost" type="number" step="0.01" min={0} placeholder={t("From your MEA bill")} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Other fees (฿ / month)")}
                    <input name="other_fees" type="number" min={0} defaultValue={0} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Rooms in the building")}
                    <input name="units_total" type="number" min={1} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Licensed dormitory (Dormitory Act)?")}
                    <select name="licensed" className={field} defaultValue="no"><option value="no">{t("No, apartment or room rental")}</option><option value="yes">{t("Yes, licensed dormitory")}</option></select>
                  </label>
                  <label className="flex items-center gap-3 text-sm font-semibold sm:col-span-2"><input type="checkbox" name="room_for_two" className="size-5" />  {t("Rooms can be shared by two students")}</label>
                  <div className="sm:col-span-2"><UploadField bucket="proofs" name="proof_path" label={t("Upload ownership documents")} hint={t("A land title, house registration or rental business permit. Only admins can open them, and we delete them after checking.")} /></div>
                  <div className="sm:col-span-2"><UploadField bucket="dorm-photos" name="photo_path" accept="image/jpeg,image/png,image/webp" max={8} label={t("Dorm photos (optional)")} hint={t("The first photo is shown in search. Add the outside, a room and the bathroom.")} /></div>
                  <p className="rounded-2xl bg-ink-50 p-4 text-sm text-ink-700 sm:col-span-2">{t("An admin checks your dorm before it goes live. After that, confirm which rooms are free in your dashboard.")}</p>
                  <SubmitButton pendingText={t("Sending…")} className="fd-btn h-12 rounded-[3px] bg-brand-600 font-semibold text-white hover:bg-brand-700 sm:col-span-2 sm:w-fit sm:px-10">{t("Send for review")}</SubmitButton>
                </form>
              )}
            </Step>

            <Step n={3} title={t("Admin check, then your dorm goes live")} />
          </div>
        )}
      </section>
    </div>
  );
}
