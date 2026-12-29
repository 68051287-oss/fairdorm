import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { SubmitButton } from "@/components/SubmitButton";
import { redirect } from "next/navigation";
import { getAdminData, getCurrentUser, getDemoTools, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/Badge";
import { REPORT_REASONS, type ReportReason } from "@/lib/moderation";
import { addTariff, decideReport, decideVerification, resolveFlags, saveLeaseCheck, setDemoTools, setReviewStatus } from "./actions";
import { initLang, t } from "@/lib/i18n";

const CHECK_LABEL: Record<string, string> = { name: "Name", dorm: "Dorm", dates: "Dates", phone: "Phone OTP", documents: "Documents", pin: "Map pin" };

const KIND_LABEL: Record<string, string> = { review: "Review", reply: "Owner reply", dorm_photo: "Dorm photo", roommate_post: "Roommate post", message: "Chat message" };

const DONE: Record<string, string> = {
  approved: "Approved. The person's role is updated, and a new owner's dorm is now live.",
  needs_proof: "Asked for more proof. The request stays in the queue.",
  rejected: "Rejected. The document was deleted.",
  resolved: "Reports marked resolved.",
  rate: "Rate added.",
  hidden: "Review hidden from the public page.",
  kept: "Review kept on the public page.",
  lease: "Lease check saved. The dorm page shows it now.",
  demo_on: "Demo tools are on.",
  demo_off: "Demo tools are off.",
  report_removed: "Removed. It stays hidden, and the author gets a strike.",
  report_kept: "Kept. It is visible again and the reports are closed.",
};

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await initLang();
  const sp = await searchParams;
  const done = typeof sp.done === "string" ? DONE[sp.done] : null;
  const user = await getCurrentUser();
  if (!demoMode) {
    if (!user) redirect("/login?next=/admin");
    if (user.role !== "admin")
      return (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="text-2xl font-bold">{t("Admins only")}</h1>
          <p className="mt-2 text-ink-600">{t("You are signed in as")} {user.email}{t(", which is not an admin account.")}</p>
          <Link href="/" className="mt-6 inline-block font-semibold text-brand-700 underline underline-offset-2">{t("Back to home")}</Link>
        </div>
      );
  }
  type Recent = { id: string; body: string; status: string; created_at: string; dorms: { name: string } | { name: string }[] | null };
  const recentP = demoMode
    ? Promise.resolve([] as Recent[])
    : createClient().then(async (sb) => {
        const rows = ((await sb.from("reviews").select("id, body, status, created_at, dorms(name)").order("created_at", { ascending: false }).limit(12)).data ?? []) as Recent[];
        return rows.sort((a, b) => Number(b.status === "reported") - Number(a.status === "reported"));
      });
  type LeaseDorm = { id: string; name: string; units_total: number | null; licensed_dormitory: boolean; lease_utilities_ok: boolean | null; lease_deposit_ok: boolean | null; lease_return_ok: boolean | null; lease_checked_at: string | null };
  const leaseP = demoMode
    ? Promise.resolve([] as LeaseDorm[])
    : createClient().then(async (sb) => ((await sb.from("dorms").select("id, name, units_total, licensed_dormitory, lease_utilities_ok, lease_deposit_ok, lease_return_ok, lease_checked_at").order("name")).data ?? []) as LeaseDorm[]);
  type Reported = { kind: string; target_id: string; photo: string | null; reports: number; reasons: string[]; notes: string[]; last_at: string; hidden: boolean; preview: string | null; dorm_id: string | null; dorm_name: string | null; author_email: string | null; author_strikes: number };
  const reportsP = demoMode
    ? Promise.resolve([] as Reported[])
    : createClient().then(async (sb) => ((await sb.rpc("admin_report_queue")).data ?? []) as Reported[]);
  const [{ queue, flags, tariffs, counts }, demoTools, recent, leaseDorms, reported] = await Promise.all([getAdminData(), getDemoTools(), recentP, leaseP, reportsP]);

  return (
<>
    <PageHero title={t("Admin")} right={
      <div className="grid grid-cols-3 gap-3">
        {[[t("Dorms"), counts.dorms], [t("Reviews"), counts.reviews], [t("Tenant bills"), counts.reports]].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white px-5 py-3 text-ink-900 shadow-sm ring-1 ring-ink-100"><div className="text-xs text-ink-600">{k}</div><div className="text-2xl font-bold tabular-nums">{v}</div></div>
        ))}
      </div>
    }>
      {demoMode ? t("Demo mode preview · buttons are off") : t("Signed in as {0}", user?.email)}
    </PageHero>
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-2 sm:px-6">

      {done && (
        <p role="status" className="sticky top-3 z-10 mt-6 flex items-center gap-2 rounded-2xl bg-ok-50 p-4 text-sm font-semibold text-ok-700 shadow-sm ring-1 ring-ok-600">
          <span aria-hidden="true">✓</span>{done ? t(done) : null}
        </p>
      )}

      <section id="reports" className="mt-8 scroll-mt-20 rounded-3xl p-6 ring-1 ring-ink-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold">{t("Reported content")} {reported.length > 0 && <Badge small soft kind="red" icon="flag">{reported.length}  {t("to check")}</Badge>}</h2>
          <p className="text-sm text-ink-600">{t("Chat messages and sexual photos are hidden at once. Anything else after 3 reports.")}</p>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {reported.length === 0 && <p className="rounded-2xl bg-ink-50 p-4 text-sm text-ink-600">{t("Nothing reported. When someone reports a review, reply, photo, roommate post or chat message, it shows up here.")}</p>}
          {reported.map((r) => (
            <article key={`${r.kind}-${r.target_id}-${r.photo ?? ""}`} className={`flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-start ${r.hidden ? "bg-alert-50/60 ring-1 ring-alert-600/30" : "bg-ink-50"}`}>
              {r.photo && (
                <details className="group shrink-0">
                  <summary className="relative block w-40 cursor-pointer list-none overflow-hidden rounded-xl [&::-webkit-details-marker]:hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.photo} alt={t("Reported photo")} className="aspect-[4/3] w-full object-cover blur-xl group-open:blur-none" />
                    <span className="absolute inset-0 grid place-items-center bg-ink-900/40 text-xs font-semibold text-white group-open:hidden">{t("Tap to view")}</span>
                  </summary>
                </details>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <b>{t(KIND_LABEL[r.kind] ?? r.kind)}</b>
                  {r.dorm_name && <Link href={`/dorms/${r.dorm_id}`} className="text-brand-700 underline underline-offset-2">{r.dorm_name}</Link>}
                  {r.hidden ? <Badge small kind="red">{t("Hidden now")}</Badge> : <Badge small soft kind="neu">{t("Still visible")}</Badge>}
                  <span className="text-ink-600">{r.reports} {t(t(r.reports === 1 ? "report" : "reports"))}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.reasons.map((x) => <Badge key={x} small soft kind={x === "sexual" || x === "harassment" ? "red" : "amb"}>{t(REPORT_REASONS[x as ReportReason] ?? x)}</Badge>)}
                </div>
                {r.preview && <p className="mt-2 line-clamp-3 rounded-xl bg-white p-3 text-[15px] text-ink-800 ring-1 ring-ink-100">{r.preview}</p>}
                {r.notes.length > 0 && <ul className="mt-2 flex flex-col gap-1 text-sm text-ink-700">{r.notes.slice(0, 3).map((n, i) => <li key={i}>{t("Reporter: “")}{n}”</li>)}</ul>}
                <p className="mt-2 text-xs text-ink-600">{t("Posted by")} {r.author_email ?? t("a sample account")}{r.author_strikes > 0 && <b className="text-alert-700"> · {r.author_strikes}  {t("earlier")} {t(t(r.author_strikes === 1 ? "removal" : "removals"))}</b>}</p>
              </div>
              <form action={decideReport} className="flex shrink-0 gap-2 sm:flex-col">
                <input type="hidden" name="kind" value={r.kind} />
                <input type="hidden" name="target" value={r.target_id} />
                <input type="hidden" name="photo" value={r.photo ?? ""} />
                <SubmitButton name="decision" value="remove" pendingText={t("Removing…")} className="fd-btn h-10 rounded-[3px] bg-alert-700 px-5 text-sm font-semibold text-white hover:bg-alert-600">{t("Remove")}</SubmitButton>
                <SubmitButton name="decision" value="keep" pendingText={t("Saving…")} className="fd-btn h-10 rounded-[3px] bg-white px-5 text-sm font-semibold ring-1 ring-ink-300 hover:bg-ink-50">{r.hidden ? t("Put back") : t("Keep")}</SubmitButton>
              </form>
            </article>
          ))}
        </div>
      </section>

      <section id="queue" className="mt-8 scroll-mt-20 rounded-3xl p-6 ring-1 ring-ink-200">
        <h2 className="text-xl font-bold">{t("Verification queue")}</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead><tr className="bg-ink-50 text-xs uppercase tracking-wide text-ink-600"><th className="rounded-l-xl p-3">{t("Type")}</th><th className="p-3">{t("Dorm")}</th><th className="p-3">{t("Checks")}</th><th className="p-3">{t("Note")}</th><th className="rounded-r-xl p-3">{t("Decide")}</th></tr></thead>
            <tbody>
              {queue.length === 0 && <tr><td colSpan={5} className="p-4 text-ink-600">{t("Nothing waiting.")}</td></tr>}
              {queue.map((v) => (
                <tr key={v.id} className="border-b border-ink-100 align-top">
                  <td className="p-3 font-semibold">{v.kind === "tenant" ? t("Tenant proof") : t("Owner documents")}{v.status === "needs_proof" && <div className="mt-1"><Badge small soft kind="amb">{t("Needs extra proof")}</Badge></div>}</td>
                  <td className="p-3">{v.dorm_name}</td>
                  <td className="p-3">{Object.entries(v.checks).map(([k, ok]) => <span key={k} className="mr-2 whitespace-nowrap">{t(CHECK_LABEL[k] ?? k)} {ok === true ? "✓" : ok === false ? "✗" : "?"}</span>)}</td>
                  <td className="p-3 text-ink-700">{v.note}{v.proof_urls?.length ? <span className="mt-1 flex flex-wrap gap-x-3">{v.proof_urls.map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">{t("Open document")}{v.proof_urls!.length > 1 ? ` ${i + 1}` : ""}</a>)}</span> : <span className="mt-1 block text-xs text-ink-500">{t("No document uploaded")}</span>}</td>
                  <td className="p-3">
                    <form action={decideVerification} className="flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={v.id} />
                      <SubmitButton pendingText={t("Approving…")} name="status" value="approved" disabled={demoMode} className="fd-btn h-9 rounded-[3px] bg-ok-600 px-4 font-semibold text-white disabled:opacity-50">{t("Approve")}</SubmitButton>
                      <SubmitButton pendingText={t("Sending…")} name="status" value="needs_proof" disabled={demoMode} className="fd-btn h-9 rounded-[3px] px-4 font-semibold text-check-700 ring-1 ring-check-700 disabled:opacity-50">{t("Ask for proof")}</SubmitButton>
                      <SubmitButton pendingText={t("Rejecting…")} name="status" value="rejected" disabled={demoMode} className="fd-btn h-9 rounded-[3px] px-4 font-semibold text-ink-700 ring-1 ring-ink-300 disabled:opacity-50">{t("Reject")}</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section id="flags" className="scroll-mt-20 rounded-3xl p-6 ring-1 ring-ink-200">
          <h2 className="text-xl font-bold">{t("Can't-reach reports · last 30 days")}</h2>
          <ul className="mt-3">
            {flags.length === 0 && <li className="text-sm text-ink-600">{t("No open reports.")}</li>}
            {flags.map((f) => (
              <li key={f.dorm_id} className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 py-3">
                <span><b>{f.dorm_name}</b> <Badge small kind={f.reports_30d >= 3 ? "red" : "amb"} soft icon="flag">{f.reports_30d}  {t("reports")}</Badge></span>
                <form action={resolveFlags}><input type="hidden" name="dorm_id" value={f.dorm_id} /><SubmitButton pendingText={t("Resolving…")} disabled={demoMode} className="fd-btn h-9 rounded-[3px] px-4 text-sm font-semibold ring-1 ring-ink-300 disabled:opacity-50">{t("Mark resolved")}</SubmitButton></form>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-600">{t("At 3 reports, ask the owner to verify their phone again and lower the dorm in search until they do.")}</p>
        </section>

        <section className="rounded-3xl p-6 ring-1 ring-ink-200">
          <h2 className="text-xl font-bold">{t("Utility tariffs")}</h2>
          <table className="mt-3 w-full text-left text-sm">
            <thead><tr className="text-xs uppercase tracking-wide text-ink-600"><th className="py-2">{t("Provider")}</th><th>{t("Kind")}</th><th>{t("Avg / unit")}</th><th>{t("From")}</th></tr></thead>
            <tbody>
              {tariffs.map((tt) => (
                <tr key={tt.id} className="border-t border-ink-100" title={tt.note ?? ""}><td className="py-2 font-semibold">{tt.provider}</td><td>{tt.kind}</td><td>{Number(tt.avg_rate_per_unit).toFixed(2)} ฿</td><td>{tt.effective_from}</td></tr>
              ))}
            </tbody>
          </table>
          <form action={addTariff} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <select name="provider" aria-label={t("Provider")} className="h-11 rounded-xl border border-ink-300 bg-white px-2"><option>{t("MEA")}</option><option>{t("PEA")}</option><option>{t("MWA")}</option><option>{t("PWA")}</option></select>
            <select name="kind" aria-label={t("Kind")} className="h-11 rounded-xl border border-ink-300 bg-white px-2"><option value="electricity">{t("Electricity")}</option><option value="water">{t("Water")}</option></select>
            <input name="rate" type="number" step="0.01" min="0.01" placeholder={t("฿ / unit")} aria-label={t("Average baht per unit")} className="h-11 rounded-xl border border-ink-300 px-3" />
            <input name="from" type="date" aria-label={t("Effective from")} className="h-11 rounded-xl border border-ink-300 px-3" />
            <input name="note" placeholder={t("Note (source)")} aria-label={t("Note")} className="col-span-2 h-11 rounded-xl border border-ink-300 px-3 sm:col-span-3" />
            <SubmitButton disabled={demoMode} className="fd-btn h-11 rounded-[3px] bg-brand-600 font-semibold text-white disabled:opacity-50">{t("Add rate")}</SubmitButton>
          </form>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section id="reviews" className="scroll-mt-20 rounded-3xl p-6 ring-1 ring-ink-200">
          <h2 className="text-xl font-bold">{t("Latest reviews")}</h2>
          <ul className="mt-3">
            {recent.length === 0 && <li className="text-sm text-ink-600">{t("No reviews yet.")}</li>}
            {recent.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 border-b border-ink-100 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 text-sm"><b>{Array.isArray(r.dorms) ? r.dorms[0]?.name : r.dorms?.name}</b> {r.status === "reported" ? <Badge small soft kind="red" icon="flag">{t("Reported")}</Badge> : r.status !== "published" && <Badge small soft kind="neu">{r.status}</Badge>}<p className="line-clamp-2 text-ink-700">{r.body}</p></div>
                <form action={setReviewStatus} className="shrink-0"><input type="hidden" name="id" value={r.id} />
                  <div className="flex gap-2">
                    {r.status !== "published" && <SubmitButton name="status" value="published" className="fd-btn h-9 rounded-[3px] px-4 text-sm font-semibold ring-1 ring-ink-300">{r.status === "reported" ? t("Keep") : t("Show again")}</SubmitButton>}
                    {r.status !== "hidden" && <SubmitButton name="status" value="hidden" className="fd-btn h-9 rounded-[3px] px-4 text-sm font-semibold text-alert-700 ring-1 ring-alert-700">{t("Hide (breaks rules)")}</SubmitButton>}
                  </div>
                </form>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-600">{t("Hide only reviews with personal data, threats or spam. Bad ratings stay.")}</p>
        </section>

        <section className={`self-start rounded-3xl p-6 ${demoTools ? "border-2 border-dashed border-check-500 bg-check-50" : "ring-1 ring-ink-200"}`}>
          <h2 className="text-xl font-bold">{t("Demo tools")}</h2>
          <p className="mt-2 text-sm text-ink-700">{demoTools ? t("On: any signed-in user can switch roles in Your account, and phone codes show on screen.") : t("Off: roles change only through the verification queue.")}</p>
          <form action={setDemoTools} className="mt-4">
            <input type="hidden" name="on" value={demoTools ? "0" : "1"} />
            <SubmitButton disabled={demoMode} className={`h-11 rounded-[3px] px-6 font-semibold disabled:opacity-50 ${demoTools ? "bg-ink-900 text-white" : "ring-1 ring-ink-300"}`}>{demoTools ? t("Turn off") : t("Turn on")}</SubmitButton>
          </form>
        </section>
      </div>

      <section id="lease" className="mt-6 scroll-mt-20 rounded-3xl p-6 ring-1 ring-ink-200">
        <h2 className="text-xl font-bold">{t("Lease check · 2025 OCPB notification")}</h2>
        <p className="mt-1 text-sm text-ink-600">{t("Open the lease the owner sent, tick what it includes, then save. Licensed dormitories and buildings under 3 units are not covered.")}</p>
        <div className="mt-4 flex flex-col gap-3">
          {leaseDorms.length === 0 && <p className="text-sm text-ink-600">{t("No dorms.")}</p>}
          {leaseDorms.map((d) => {
            const covered = !d.licensed_dormitory && (d.units_total ?? 0) >= 3;
            return (
              <form key={d.id} action={saveLeaseCheck} className="flex flex-col gap-3 rounded-2xl bg-ink-50 p-4 lg:flex-row lg:items-center">
                <input type="hidden" name="dorm_id" value={d.id} />
                <div className="min-w-0 lg:w-56"><b className="block truncate">{d.name}</b><span className="text-xs text-ink-600">{covered ? (d.lease_checked_at ? t("Checked {0}", d.lease_checked_at) : t("Not checked yet")) : t("Not covered")}</span></div>
                {covered ? (
                  <>
                    <div className="flex flex-1 flex-wrap gap-x-5 gap-y-2 text-sm">
                      <label className="flex items-center gap-2"><input type="checkbox" name="utilities" defaultChecked={d.lease_utilities_ok ?? false} className="size-5" />{t("Utilities ≤ utility charge")}</label>
                      <label className="flex items-center gap-2"><input type="checkbox" name="deposit" defaultChecked={d.lease_deposit_ok ?? false} className="size-5" />{t("Deposit + advance ≤ 3 months")}</label>
                      <label className="flex items-center gap-2"><input type="checkbox" name="return" defaultChecked={d.lease_return_ok ?? false} className="size-5" />{t("Deposit back in 7 days")}</label>
                    </div>
                    <SubmitButton disabled={demoMode} className="fd-btn h-10 rounded-[3px] bg-ink-900 px-5 text-sm font-semibold text-white disabled:opacity-50">{t("Save check")}</SubmitButton>
                  </>
                ) : <span className="text-sm text-ink-600">{t("Licensed dormitory or under 3 units")}</span>}
              </form>
            );
          })}
        </div>
      </section>
    </div>
    </>
  );
}
