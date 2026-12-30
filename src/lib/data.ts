import "server-only";
import { cache } from "react";
import { createClient, hasSupabase } from "./supabase/server";
import * as demo from "./demo";
import { avg } from "./labels";
import type { CostSummary, Dorm, DormListItem, ReachFlag, Review, Tariff, University, Verification } from "./types";

export const demoMode = !hasSupabase;

export type DormFilters = { q?: string; university?: string; maxBudget?: number; vacancy?: boolean; atCost?: boolean; roomForTwo?: boolean; phone?: boolean; sort?: "real" | "distance" | "rating" };

export const getUniversities = cache(async (): Promise<University[]> => {
  if (demoMode) return demo.demoUniversities;
  const sb = await createClient();
  const { data } = await sb.from("universities").select("id, name, short_name, utility_provider, active").order("active", { ascending: false }).order("short_name");
  return data ?? [];
});

export async function getFaculties(university: string): Promise<string[]> {
  if (demoMode) return demo.demoFaculties.filter((f) => f.university_id === university).map((f) => f.name);
  const sb = await createClient();
  const { data } = await sb.from("faculties").select("name").eq("university_id", university).order("name");
  return (data ?? []).map((f) => f.name);
}

async function allDorms(university: string): Promise<{ dorms: Dorm[]; costs: CostSummary[]; reviews: Review[]; flags: { dorm_id: string; reports_30d: number }[] }> {
  if (demoMode)
    return { dorms: demo.demoDorms.filter((d) => d.university_id === university), costs: demo.demoCosts, reviews: demo.demoReviews, flags: demo.demoFlags };
  const sb = await createClient();
  const { data: dorms } = await sb.from("dorms").select("*").eq("university_id", university).eq("status", "published");
  const ids = (dorms ?? []).map((d) => d.id);
  if (!ids.length) return { dorms: [], costs: [], reviews: [], flags: [] };
  const [{ data: costs }, { data: reviews }, { data: flags }] = await Promise.all([
    sb.from("dorm_cost_summary").select("*").in("dorm_id", ids),
    sb.from("public_reviews").select("*").in("dorm_id", ids),
    sb.from("dorm_reach_flags").select("dorm_id, reports_30d").in("dorm_id", ids),
  ]);
  return { dorms: ((dorms ?? []) as Dorm[]).map(withoutHiddenPhotos), costs: (costs ?? []) as CostSummary[], reviews: (reviews ?? []) as Review[], flags: flags ?? [] };
}

// Photos reported as sexual or nude stay hidden until an admin decides
function withoutHiddenPhotos(d: Dorm): Dorm {
  const hidden = d.hidden_photos ?? [];
  if (!hidden.length) return d;
  const urls = (d.photo_urls?.length ? d.photo_urls : d.photo_url ? [d.photo_url] : []).filter((u) => !hidden.includes(u));
  return { ...d, photo_urls: urls, photo_url: urls[0] ?? null };
}

export async function searchDorms(f: DormFilters): Promise<DormListItem[]> {
  const { dorms, costs, reviews, flags } = await allDorms(f.university ?? "kmitl");
  const now = Date.now();
  let items: DormListItem[] = dorms.map((d) => {
    const rs = reviews.filter((r) => r.dorm_id === d.id);
    return { ...d, cost: costs.find((c) => c.dorm_id === d.id) ?? null, rating: avg(rs), reviewCount: rs.length, reach: flags.find((x) => x.dorm_id === d.id)?.reports_30d ?? 0 };
  });
  if (f.maxBudget) items = items.filter((d) => (d.cost?.total ?? d.rent_min) <= f.maxBudget! || (f.roomForTwo && d.room_for_two && (d.cost?.total ?? d.rent_min) / 2 <= f.maxBudget!));
  if (f.vacancy) items = items.filter((d) => d.rooms_available > 0 && d.vacancy_confirmed_at && now - new Date(d.vacancy_confirmed_at).getTime() <= 7 * 86_400_000);
  if (f.atCost) items = items.filter((d) => d.utility_cost_per_unit != null && (d.cost?.elec_rate ?? d.advertised_elec_rate ?? 99) <= Number(d.utility_cost_per_unit) + 0.005);
  if (f.roomForTwo) items = items.filter((d) => d.room_for_two);
  if (f.phone) items = items.filter((d) => d.phone_verified);
  // name or area search, ignoring case and spaces
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, "");
  if (f.q?.trim()) {
    const q = norm(f.q);
    items = items.filter((d) => norm(`${d.name} ${d.address ?? ""}`).includes(q));
  }
  const key = f.sort ?? "real";
  // Order in groups, then by the chosen sort inside each group:
  // 0 phone-verified owner with rooms confirmed free in the last 7 days
  // 1 phone-verified owner, vacancy not confirmed
  // 2 not verified (public listings, phone not verified)
  // 3 3+ "can't reach the owner" reports in 30 days, until the owner verifies again
  const freshVacancy = (d: DormListItem) => d.rooms_available > 0 && !!d.vacancy_confirmed_at && now - new Date(d.vacancy_confirmed_at).getTime() <= 7 * 86_400_000;
  const group = (d: DormListItem) => (d.reach >= 3 ? 3 : !d.phone_verified || d.source_note ? 2 : freshVacancy(d) ? 0 : 1);
  items.sort((a, b) =>
    group(a) - group(b) ||
    (key === "distance" ? (a.distance_m ?? 1e9) - (b.distance_m ?? 1e9) : key === "rating" ? (b.rating ?? 0) - (a.rating ?? 0) : (a.cost?.total ?? a.rent_min) - (b.cost?.total ?? b.rent_min))
  );
  return items;
}

export async function getDorm(id: string) {
  if (demoMode) {
    const dorm = demo.demoDorms.find((d) => d.id === id);
    if (!dorm) return null;
    return { dorm, cost: demo.demoCosts.find((c) => c.dorm_id === id) ?? null, reviews: demo.demoReviews.filter((r) => r.dorm_id === id), reach: demo.demoFlags.find((f) => f.dorm_id === id)?.reports_30d ?? 0 };
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = await createClient();
  const { data: dorm } = await sb.from("dorms").select("*").eq("id", id).maybeSingle();
  if (!dorm) return null;
  const [{ data: cost }, { data: reviews }, { data: flag }] = await Promise.all([
    sb.from("dorm_cost_summary").select("*").eq("dorm_id", id).maybeSingle(),
    sb.from("public_reviews").select("*").eq("dorm_id", id).order("created_at", { ascending: false }),
    sb.from("dorm_reach_flags").select("reports_30d").eq("dorm_id", id).maybeSingle(),
  ]);
  return { dorm: withoutHiddenPhotos(dorm as Dorm), cost: (cost ?? null) as CostSummary | null, reviews: (reviews ?? []) as Review[], reach: flag?.reports_30d ?? 0 };
}

export const getTariffs = cache(async (): Promise<Tariff[]> => {
  if (demoMode) return demo.demoTariffs;
  const sb = await createClient();
  const { data } = await sb.from("utility_tariffs").select("*").order("effective_from", { ascending: false });
  return (data ?? []) as Tariff[];
});

export function latestTariff(tariffs: Tariff[], provider: string, kind: Tariff["kind"]) {
  return tariffs.filter((t) => t.provider === provider && t.kind === kind).sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0];
}

// ---------- signed-in user ----------
export type AccountType = "student" | "owner" | "other" | null;
export type CurrentUser = { id: string; email: string | null; name: string; role: string; studentVerified: boolean; accountType: AccountType } | null;

// Cached per request: the header and the page both ask for the user, but only one lookup happens.
// getClaims checks the signed login token locally, so it does not wait on a call to the auth server.
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  if (demoMode) return null;
  const sb = await createClient();
  const { data } = await sb.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: profile } = await sb.from("profiles").select("*").eq("id", claims.sub).maybeSingle();
  const role = profile?.role ?? "student";
  const email = typeof claims.email === "string" ? claims.email : null;
  return {
    id: claims.sub,
    email,
    name: profile?.display_name ?? email ?? "You",
    role,
    studentVerified: Boolean(profile?.student_verified) || role === "tenant" || role === "admin",
    // null until the person picks on the welcome page (or the column does not exist yet)
    accountType: (["student", "owner", "other"].includes(profile?.account_type) ? profile?.account_type : null) as AccountType,
  };
});

// ---------- admin ----------
async function withDormNames(sb: Awaited<ReturnType<typeof createClient>>, flags: { dorm_id: string; reports_30d: number }[]): Promise<ReachFlag[]> {
  if (!flags.length) return [];
  const { data } = await sb.from("dorms").select("id, name").in("id", flags.map((f) => f.dorm_id));
  return flags.map((f) => ({ ...f, dorm_name: data?.find((d) => d.id === f.dorm_id)?.name ?? "Unknown dorm" }));
}

export async function getAdminData(): Promise<{ queue: Verification[]; flags: ReachFlag[]; tariffs: Tariff[]; counts: { dorms: number; reviews: number; reports: number } }> {
  if (demoMode)
    return { queue: demo.demoVerifications, flags: demo.demoFlags, tariffs: demo.demoTariffs, counts: { dorms: demo.demoDorms.length, reviews: demo.demoReviews.length, reports: demo.demoCosts.reduce((a, c) => a + c.reports, 0) } };
  const sb = await createClient();
  const [{ data: queue }, { data: flags }, tariffs, d, r, c] = await Promise.all([
    sb.from("verifications").select("*, dorms(name)").in("status", ["pending", "needs_proof"]).order("created_at"),
    sb.from("dorm_reach_flags").select("dorm_id, reports_30d"),
    getTariffs(),
    sb.from("dorms").select("id", { count: "exact", head: true }),
    sb.from("reviews").select("id", { count: "exact", head: true }),
    sb.from("cost_reports").select("id", { count: "exact", head: true }),
  ]);
  type Row = { dorms?: { name: string } | { name: string }[] | null };
  const nameOf = (x: Row) => (Array.isArray(x.dorms) ? x.dorms[0]?.name : x.dorms?.name) ?? "Unknown dorm";
  const withUrls = await Promise.all(
    (queue ?? []).map(async (v) => {
      const row = v as unknown as Verification;
      const paths = Array.from(new Set([...(row.proof_paths ?? []), ...(row.proof_path ? [row.proof_path] : [])]));
      const proof_urls = (await Promise.all(paths.map(async (p) => (await sb.storage.from("proofs").createSignedUrl(p, 600)).data?.signedUrl ?? null))).filter((u): u is string => Boolean(u));
      return { ...row, proof_urls, dorm_name: nameOf(v as Row) };
    })
  );
  return {
    queue: withUrls,
    flags: await withDormNames(sb, flags ?? []),
    tariffs,
    counts: { dorms: d.count ?? 0, reviews: r.count ?? 0, reports: c.count ?? 0 },
  };
}

// ---------- demo tools ----------
export const getDemoTools = cache(async (): Promise<boolean> => {
  if (demoMode) return false;
  const sb = await createClient();
  const { data } = await sb.from("app_settings").select("demo_tools").eq("id", 1).maybeSingle();
  return Boolean(data?.demo_tools);
});

// Dorms the signed-in user is an approved tenant of
export async function getMyTenantDorms(userId: string): Promise<{ id: string; name: string; reviewed: boolean }[]> {
  if (demoMode) return [];
  const sb = await createClient();
  const { data } = await sb.from("verifications").select("dorm_id, dorms(name)").eq("user_id", userId).eq("kind", "tenant").eq("status", "approved");
  const { data: mine } = await sb.from("reviews").select("dorm_id").eq("user_id", userId);
  type Row = { dorm_id: string; dorms?: { name: string } | { name: string }[] | null };
  return ((data ?? []) as Row[]).map((v) => ({
    id: v.dorm_id,
    name: (Array.isArray(v.dorms) ? v.dorms[0]?.name : v.dorms?.name) ?? "Dorm",
    reviewed: Boolean(mine?.some((m) => m.dorm_id === v.dorm_id)),
  }));
}
