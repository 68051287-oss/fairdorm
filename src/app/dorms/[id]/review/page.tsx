import Link from "next/link";
import { RUDE_MESSAGE } from "@/lib/moderation";
import { CleanText } from "@/components/CleanText";
import { PageHero } from "@/components/PageHero";
import { SubmitButton } from "@/components/SubmitButton";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, getDorm, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/components/Icon";
import { submitReview } from "./actions";

const ERRORS: Record<string, string> = {
  rude: RUDE_MESSAGE,
  form: "Please fill in every required field. The review needs at least 20 characters.",
  dup: "You already reviewed this dorm.",
  denied: "Only verified tenants of this dorm can write a review.",
  demo: "Demo mode: connect the database to save reviews.",
};

function Rating({ name, label, hint }: { name: string; label: string; hint: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">{label} <span className="font-normal text-ink-600">· {hint}</span></legend>
      <div className="mt-2 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={name} value={n} required className="peer sr-only" />
            <span className="flex h-11 items-center justify-center gap-1 rounded-xl font-semibold ring-1 ring-ink-300 peer-checked:bg-brand-600 peer-checked:text-white peer-checked:ring-brand-600 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-brand-200">
              {n}<Icon name="star" size={14} fill />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const field = "h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal";

export default async function ReviewPage({ params, searchParams }: PageProps<"/dorms/[id]/review">) {
  const { id } = await params;
  const sp = await searchParams;
  const [data, user] = await Promise.all([getDorm(id), getCurrentUser()]);
  if (!data) notFound();
  const d = data.dorm;
  if (!user && !demoMode) redirect(`/login?next=/dorms/${id}/review`);

  let verified = false;
  let reviewed = false;
  if (user) {
    const sb = await createClient();
    const [{ data: ok }, { count }] = await Promise.all([
      sb.rpc("is_verified_tenant", { d: id }),
      sb.from("reviews").select("id", { count: "exact", head: true }).eq("dorm_id", id).eq("user_id", user.id),
    ]);
    verified = Boolean(ok);
    reviewed = Boolean(count);
  }
  const year = new Date().getFullYear();
  const years = Array.from({ length: 8 }, (_, i) => year - i);
  const err = typeof sp.error === "string" ? ERRORS[sp.error] : null;

  return (
<>
    <PageHero narrow crumb={<><Link href={`/dorms/${id}`} className="underline underline-offset-2">{d.name}</Link> / Write a review</>} title={`Review ${d.name}`}>
      Your name is never shown. Owners can reply but cannot delete your review.
    </PageHero>
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-2 sm:px-6">

      {err && <p className="mt-6 rounded-2xl bg-alert-50 p-4 text-sm text-alert-700">{err}</p>}

      {!verified && !demoMode ? (
        <div className="mt-8 rounded-3xl p-6 ring-1 ring-ink-200">
          <h2 className="text-xl font-bold">Verify your stay first</h2>
          <p className="mt-2 text-[15px] text-ink-700">Only tenants with an approved lease, bill or receipt for this dorm can write a review. This keeps fake reviews out.</p>
          <Link href={`/account?dorm=${id}`} className="fd-btn mt-5 inline-flex h-12 items-center rounded-[3px] bg-brand-600 px-6 font-semibold text-white hover:bg-brand-700">Verify my stay</Link>
        </div>
      ) : reviewed ? (
        <div className="mt-8 rounded-3xl bg-ok-50 p-6">
          <h2 className="text-xl font-bold text-ok-800">You already reviewed this dorm</h2>
          <p className="mt-2 text-[15px]">Thanks for helping other students.</p>
          <Link href={`/dorms/${id}`} className="mt-4 inline-block font-semibold text-brand-700 underline underline-offset-2">See the dorm page</Link>
        </div>
      ) : (
        <form action={submitReview} className="mt-8 flex flex-col gap-6">
          <input type="hidden" name="dorm_id" value={id} />

          <section className="flex flex-col gap-5 rounded-3xl p-6 ring-1 ring-ink-200">
            <h2 className="text-xl font-bold">1. Your stay</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Moved in (year)
                <select name="stayed_from" required defaultValue="" className={field}>
                  <option value="" disabled>Choose</option>
                  {years.map((y) => <option key={y}>{y}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Moved out
                <select name="stayed_to" defaultValue="now" className={field}>
                  <option value="now">Still living here</option>
                  {years.map((y) => <option key={y}>{y}</option>)}
                </select>
              </label>
            </div>
            <Rating name="rating_clean" label="Cleanliness" hint="rooms and shared areas" />
            <Rating name="rating_safety" label="Safety" hint="locks, lights, guards" />
            <Rating name="rating_noise" label="Quiet" hint="5 = very quiet" />
            <Rating name="rating_repairs" label="Repairs" hint="how fast things get fixed" />
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Your review
              <CleanText name="body" required minLength={20} maxLength={1500} rows={5} className="rounded-xl border border-ink-300 p-3 font-normal" placeholder="What should the next student know? e.g. water pressure, internet, how the owner handles problems" />
            </label>
            <fieldset className="flex flex-col gap-2">
              <legend className="text-sm font-semibold">Did you get your deposit back?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {[["yes", "Yes"], ["no", "No"], ["", "Not moved out yet"]].map(([v, t]) => (
                  <label key={t} className="cursor-pointer">
                    <input type="radio" name="deposit" value={v} defaultChecked={v === ""} className="peer sr-only" />
                    <span className="fd-btn inline-flex h-11 items-center rounded-[3px] px-5 font-semibold ring-1 ring-ink-300 peer-checked:bg-brand-600 peer-checked:text-white peer-checked:ring-brand-600">{t}</span>
                  </label>
                ))}
              </div>
              <label className="mt-2 flex max-w-xs flex-col gap-1.5 text-sm font-semibold">If yes, how many days after moving out?
                <input type="number" name="deposit_days" min={0} max={365} className={field} placeholder="e.g. 7" />
              </label>
            </fieldset>
          </section>

          <section className="flex flex-col gap-5 rounded-3xl p-6 ring-1 ring-ink-200">
            <div>
              <h2 className="text-xl font-bold">2. Your real monthly cost</h2>
              <p className="mt-1 text-sm text-ink-600">Copy it from one monthly bill. We show the median of all tenants, never your bill alone.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Bill month
                <input type="month" name="month" required className={field} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Rent (฿)
                <input type="number" name="rent" required min={500} defaultValue={d.rent_min} className={field} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Electricity per unit (฿)
                <input type="number" name="elec_rate" step="0.01" min={0} className={field} placeholder={d.advertised_elec_rate != null ? String(d.advertised_elec_rate) : "e.g. 8"} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Electricity total (฿)
                <input type="number" name="elec_bill" min={0} className={field} placeholder="e.g. 650" />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Water per unit (฿)
                <input type="number" name="water_rate" step="0.01" min={0} className={field} placeholder={d.advertised_water_rate != null ? String(d.advertised_water_rate) : "e.g. 18"} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Water total (฿)
                <input type="number" name="water_bill" min={0} className={field} placeholder="e.g. 120" />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">Other fees (internet, cleaning, parking) (฿)
                <input type="number" name="other_fees" min={0} defaultValue={0} className={field} />
              </label>
            </div>
          </section>

          <SubmitButton pendingText="Posting…" className="fd-btn h-12 rounded-[3px] bg-brand-600 font-semibold text-white hover:bg-brand-700 sm:w-fit sm:px-10">Post review</SubmitButton>
        </form>
      )}
    </div>
    </>
  );
}
