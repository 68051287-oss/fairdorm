import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { SubmitButton } from "@/components/SubmitButton";
import { redirect } from "next/navigation";
import { getCurrentUser, demoMode, searchDorms, getDemoTools, getMyTenantDorms } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/Badge";
import { UploadField } from "@/components/UploadField";
import { demoSwitch, requestTenantVerification } from "./actions";
import { initLang, t } from "@/lib/i18n";
import { accountLabel } from "@/lib/accountLabel";
import { setAccountType } from "@/app/welcome/actions";

const STATUS: Record<string, { kind: "ok" | "amb" | "info" | "neu"; text: string }> = {
  pending: { kind: "info", text: "In review" },
  needs_proof: { kind: "amb", text: "Needs extra proof" },
  approved: { kind: "ok", text: "Stay verified" },
  rejected: { kind: "neu", text: "Not approved" },
};

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  await initLang();
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user && !demoMode) redirect("/login?next=/account");
  const dormsP = searchDorms({ university: "kmitl", sort: "distance" });
  const extrasP = Promise.all([getDemoTools(), user ? getMyTenantDorms(user.id) : Promise.resolve([])]);
  let mine: { id: string; status: string; dorm_name: string; created_at: string }[] = [];
  if (user) {
    const sb = await createClient();
    const { data } = await sb.from("verifications").select("id, status, created_at, dorms(name)").eq("user_id", user.id).order("created_at", { ascending: false });
    mine = (data ?? []).map((v) => ({ id: v.id, status: v.status, created_at: v.created_at, dorm_name: (Array.isArray(v.dorms) ? v.dorms[0]?.name : (v.dorms as { name: string } | null)?.name) ?? "" }));
  }
  const pre = typeof sp.dorm === "string" ? sp.dorm : "";
  const [dorms, [demoTools, tenantDorms]] = await Promise.all([dormsP, extrasP]);

  return (
<>
    <PageHero narrow title={t("Your account")}>
      <p>{user ? <>{user.name} · {user.email}</> : t("Demo mode: not signed in")}</p>
      {user && <div className="mt-3 flex flex-wrap items-center gap-2">{(() => { const l = accountLabel(user); return <Badge small soft={l.soft} kind={l.kind} icon={l.icon}>{l.text}</Badge>; })()}{user.role === "owner" && <Link href="/owner" className="text-sm font-semibold text-white underline underline-offset-2">{t("Owner dashboard")}</Link>}</div>}
    </PageHero>
    <div className="mx-auto max-w-4xl px-4 pb-10 pt-2 sm:px-6">

      {tenantDorms.length > 0 && (
        <section className="mt-8 rounded-3xl bg-ok-50 p-6">
          <h2 className="text-xl font-bold">{t("Your verified stays")}</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {tenantDorms.map((tt) => (
              <li key={tt.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4">
                <b>{tt.name}</b>
                {tt.reviewed ? <Badge small soft>{t("Reviewed")}</Badge> : <Link href={`/dorms/${tt.id}/review`} className="fd-btn inline-flex h-10 items-center rounded-[3px] bg-brand-600 px-5 text-sm font-semibold text-white">{t("Write review + real cost")}</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {user && (
        <section id="type" className="mt-8 scroll-mt-8 rounded-3xl p-6 ring-1 ring-ink-200">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold">{t("Account type")}</h2>
            {sp.type === "saved" && <p role="status" className="text-sm font-semibold text-ok-700">{t("Saved.")}</p>}
          </div>
          <p className="mt-1 text-sm text-ink-600">{t("This only changes what we show you. Owners and tenants are still approved by an admin.")}</p>
          <form action={setAccountType} className="mt-4 flex flex-wrap items-center gap-2">
            <input type="hidden" name="from" value="account" />
            {([["student", t("Student")], ["owner", t("Dorm owner")], ["other", t("General user")]] as const).map(([k, label]) => (
              <label key={k} className="cursor-pointer">
                <input type="radio" name="kind" value={k} defaultChecked={user.accountType === k} className="peer sr-only" required />
                <span className="fd-btn inline-flex h-10 items-center rounded-[3px] px-4 ring-1 ring-inset ring-ink-300 peer-checked:bg-brand-600 peer-checked:text-white peer-checked:ring-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-600">{label}</span>
              </label>
            ))}
            <SubmitButton pendingText={t("Saving…")} className="fd-btn ml-1 h-10 rounded-[3px] bg-ink-900 px-5 font-semibold text-white hover:bg-ink-700">{t("Save")}</SubmitButton>
          </form>
          {user.accountType === "owner" && user.role !== "owner" && user.role !== "admin" && (
            <a href="/owners#start" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 underline underline-offset-2">{t("Finish owner sign-up: verify your phone and add your dorm")}</a>
          )}
        </section>
      )}


      <section id="verify" className="mt-8 scroll-mt-8 rounded-3xl p-6 ring-1 ring-ink-200">
        <h2 className="text-xl font-bold">{t("Verify your stay")}</h2>
        <p className="mt-1 text-[15px] text-ink-700">{t("Verified tenants can add their real monthly costs and write an anonymous review. An admin checks that your name, the dorm and your dates match, then deletes the document.")}</p>
        <form action={requestTenantVerification} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">{t("Dorm")}
            <select name="dorm_id" defaultValue={pre} required className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
              <option value="" disabled>{t("Choose your dorm")}</option>
              {dorms.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Proof you will send")}
            <select name="proof" defaultValue="Lease" className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
              <option>{t("Lease")}</option><option>{t("Monthly bill from the dorm")}</option><option>{t("Rent receipt")}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Moved in")}
            <input type="month" name="moved_in" className="h-12 rounded-xl border border-ink-300 px-3 font-normal" />
          </label>
          <div className="sm:col-span-2"><UploadField bucket="proofs" name="proof_path" label={t("Upload documents")} hint={t("A lease, bill or receipt. Only admins can open them, and we delete them after checking. Cover any ID numbers first.")} /></div>
          <SubmitButton pendingText={t("Sending…")} className="fd-btn h-12 rounded-[3px] bg-brand-600 font-semibold text-white hover:bg-brand-700 sm:col-span-2 sm:w-fit sm:px-8">{t("Send for review")}</SubmitButton>
        </form>
        {sp.sent === "1" && <p role="status" className="mt-4 rounded-xl bg-ok-50 p-3 text-sm text-ok-700">{t("Sent. You'll see the result below.")}</p>}
        {sp.sent === "demo" && <p className="mt-4 rounded-xl bg-check-50 p-3 text-sm text-check-700">{t("Demo mode: requests are saved once the database is connected.")}</p>}
      </section>

      <section className="mt-6 rounded-3xl p-6 ring-1 ring-ink-200">
        <h2 className="text-xl font-bold">{t("Your requests")}</h2>
        {mine.length ? (
          <ul className="mt-3">
            {mine.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 py-3">
                <span className="font-semibold">{v.dorm_name}</span>
                <Badge small soft kind={STATUS[v.status]?.kind ?? "neu"}>{t(STATUS[v.status]?.text ?? v.status)}</Badge>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-ink-600">{t("No requests yet.")}</p>}
        <Link href="/dorms" className="mt-4 inline-block text-sm font-semibold text-brand-700 underline underline-offset-2">{t("Find dorms")}</Link>
      </section>

      {user && demoTools && (
        <section id="demo" className="mt-6 rounded-3xl border-2 border-dashed border-check-500 bg-check-50 p-6">
          <h2 className="text-xl font-bold">{t("Demo tools")} <span className="text-sm font-normal text-check-700">{t("· for the class presentation only")}</span></h2>
          <p className="mt-1 text-sm text-ink-700">{t("Switch your own account to try each role without waiting for an admin. Turn this off in Admin after the demo.")}</p>
          <form action={demoSwitch} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Be a")}
              <select name="role" defaultValue="tenant" className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
                <option value="student">{t("Verified student")}</option>
                <option value="tenant">{t("Tenant of a dorm")}</option>
                <option value="owner">{t("Owner of a sample dorm")}</option>
                <option value="admin">{t("Admin")}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Dorm (for tenant or owner)")}
              <select name="dorm_id" defaultValue={pre} className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
                <option value="">{t("None")}</option>
                {dorms.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <SubmitButton pendingText={t("Switching…")} className="fd-btn h-12 rounded-[3px] bg-ink-900 px-6 font-semibold text-white">{t("Switch")}</SubmitButton>
          </form>
          {sp.demo === "ok" && <p className="mt-3 text-sm text-ok-700">{t("Switched.")}</p>}
          {sp.demo === "error" && <p className="mt-3 text-sm text-alert-700">{t("Could not switch. Demo tools may be off, or the database update (update-2.sql) has not been run.")}</p>}
        </section>
      )}
    </div>
    </>
  );
}
