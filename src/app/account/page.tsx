import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { redirect } from "next/navigation";
import { getCurrentUser, demoMode, searchDorms, getDemoTools, getMyTenantDorms } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/Badge";
import { UploadField } from "@/components/UploadField";
import { demoSwitch, requestTenantVerification } from "./actions";

const STATUS: Record<string, { kind: "ok" | "amb" | "info" | "neu"; text: string }> = {
  pending: { kind: "info", text: "In review" },
  needs_proof: { kind: "amb", text: "Needs extra proof" },
  approved: { kind: "ok", text: "Stay verified" },
  rejected: { kind: "neu", text: "Not approved" },
};

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Your account</h1>
          <p className="text-ink-600">{user ? <>{user.name} · {user.email}</> : "Demo mode: not signed in"}</p>
          {user && <div className="mt-2 flex flex-wrap gap-2">{user.role === "admin" ? (
            <Badge small kind="info" icon="shield">Admin</Badge>
          ) : user.role === "owner" ? (
            <Badge small kind="info" icon="home">Dorm owner</Badge>
          ) : user.role === "tenant" ? (
            <Badge small>Verified tenant</Badge>
          ) : user.studentVerified ? (
            <Badge small>Verified student</Badge>
          ) : (
            <Badge small soft kind="amb">Student not verified</Badge>
          )}{user.role === "owner" && <Link href="/owner" className="text-sm font-semibold text-brand-700 underline underline-offset-2">Owner dashboard</Link>}</div>}
        </div>
        {user && (
          <form action="/auth/signout" method="post"><SubmitButton pendingText="Logging out…" className="h-11 rounded-full px-5 font-semibold ring-1 ring-ink-300 hover:bg-ink-50">Log out</SubmitButton></form>
        )}
      </div>

      {tenantDorms.length > 0 && (
        <section className="mt-8 rounded-3xl bg-ok-50 p-6">
          <h2 className="text-xl font-bold">Your verified stays</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {tenantDorms.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4">
                <b>{t.name}</b>
                {t.reviewed ? <Badge small soft>Reviewed</Badge> : <Link href={`/dorms/${t.id}/review`} className="inline-flex h-10 items-center rounded-full bg-brand-600 px-5 text-sm font-semibold text-white">Write review + real cost</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8 rounded-3xl p-6 ring-1 ring-ink-200">
        <h2 className="text-xl font-bold">Verify your stay</h2>
        <p className="mt-1 text-[15px] text-ink-700">Verified tenants can add their real monthly costs and write an anonymous review. An admin checks that your name, the dorm and your dates match, then deletes the document.</p>
        <form action={requestTenantVerification} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">Dorm
            <select name="dorm_id" defaultValue={pre} required className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
              <option value="" disabled>Choose your dorm</option>
              {dorms.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Proof you will send
            <select name="proof" defaultValue="Lease" className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
              <option>Lease</option><option>Monthly bill from the dorm</option><option>Rent receipt</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Moved in
            <input type="month" name="moved_in" className="h-12 rounded-xl border border-ink-300 px-3 font-normal" />
          </label>
          <div className="sm:col-span-2"><UploadField bucket="proofs" name="proof_path" label="Upload documents" hint="A lease, bill or receipt. Only admins can open them, and we delete them after checking. Cover any ID numbers first." /></div>
          <SubmitButton pendingText="Sending…" className="h-12 rounded-full bg-brand-600 font-semibold text-white hover:bg-brand-700 sm:col-span-2 sm:w-fit sm:px-8">Send for review</SubmitButton>
        </form>
        {sp.sent === "1" && <p role="status" className="mt-4 rounded-xl bg-ok-50 p-3 text-sm text-ok-700">Sent. You&apos;ll see the result below.</p>}
        {sp.sent === "demo" && <p className="mt-4 rounded-xl bg-check-50 p-3 text-sm text-check-700">Demo mode: requests are saved once the database is connected.</p>}
      </section>

      <section className="mt-6 rounded-3xl p-6 ring-1 ring-ink-200">
        <h2 className="text-xl font-bold">Your requests</h2>
        {mine.length ? (
          <ul className="mt-3">
            {mine.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 py-3">
                <span className="font-semibold">{v.dorm_name}</span>
                <Badge small soft kind={STATUS[v.status]?.kind ?? "neu"}>{STATUS[v.status]?.text ?? v.status}</Badge>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-ink-600">No requests yet.</p>}
        <Link href="/dorms" className="mt-4 inline-block text-sm font-semibold text-brand-700 underline underline-offset-2">Find dorms</Link>
      </section>

      {user && demoTools && (
        <section id="demo" className="mt-6 rounded-3xl border-2 border-dashed border-check-500 bg-check-50 p-6">
          <h2 className="text-xl font-bold">Demo tools <span className="text-sm font-normal text-check-700">· for the class presentation only</span></h2>
          <p className="mt-1 text-sm text-ink-700">Switch your own account to try each role without waiting for an admin. Turn this off in Admin after the demo.</p>
          <form action={demoSwitch} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Be a
              <select name="role" defaultValue="tenant" className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
                <option value="student">Verified student</option>
                <option value="tenant">Tenant of a dorm</option>
                <option value="owner">Owner of a sample dorm</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Dorm (for tenant or owner)
              <select name="dorm_id" defaultValue={pre} className="h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal">
                <option value="">None</option>
                {dorms.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <SubmitButton pendingText="Switching…" className="h-12 rounded-full bg-ink-900 px-6 font-semibold text-white">Switch</SubmitButton>
          </form>
          {sp.demo === "ok" && <p className="mt-3 text-sm text-ok-700">Switched.</p>}
          {sp.demo === "error" && <p className="mt-3 text-sm text-alert-700">Could not switch. Demo tools may be off, or the database update (update-2.sql) has not been run.</p>}
        </section>
      )}
    </div>
  );
}
