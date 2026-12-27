// Demo mode: used only when the Supabase keys are not set (for example on a
// laptop before the database exists). Reads the same sample data as seed.sql.
import sample from "../../supabase/sample-data.json";
import type { CostSummary, Dorm, Review, Tariff, University, Verification, ReachFlag } from "./types";

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const base = Date.now();
export const demoDorms: Dorm[] = sample.dorms.map((d) => ({
  id: d.id,
  university_id: d.university_id,
  name: d.name,
  address: d.address,
  distance_m: d.distance_m,
  walk_min: d.walk_min,
  rent_min: d.rent_min,
  rent_max: d.rent_max,
  room_for_two: d.room_for_two,
  advertised_elec_rate: d.advertised_elec_rate,
  advertised_water_rate: d.advertised_water_rate,
  advertised_other_fees: d.advertised_other_fees,
  rooms_available: d.rooms_available,
  vacancy_confirmed_at: new Date(base - d.vacancy_days_ago * 86_400_000).toISOString(),
  phone_verified: d.phone_verified,
  phone: d.phone,
  response_rate: d.response_rate,
  utility_cost_per_unit: d.utility_cost_per_unit,
  utility_bill_month: d.utility_bill_month,
  units_total: d.units_total,
  licensed_dormitory: d.licensed_dormitory,
  lease_utilities_ok: d.lease_utilities_ok,
  lease_deposit_ok: d.lease_deposit_ok,
  lease_return_ok: d.lease_return_ok,
  lease_checked_at: d.lease_checked_at,
  travel: d.travel,
  is_sample: true,
}));

export const demoCosts: CostSummary[] = sample.dorms
  .filter((d) => d.costs.length)
  .map((d) => ({
    dorm_id: d.id,
    reports: d.costs.length,
    rent: median(d.costs.map((c) => c.rent)),
    elec_rate: median(d.costs.map((c) => c.elec_rate)),
    water_rate: median(d.costs.map((c) => c.water_rate)),
    other_fees: median(d.costs.map((c) => c.other_fees)),
    total: median(d.costs.map((c) => c.total)),
  }));

export const demoReviews: Review[] = sample.dorms.flatMap((d) =>
  d.reviews.map((r, i) => ({ id: `${d.id}-${i}`, dorm_id: d.id, ...r, owner_reply: (r as { owner_reply?: string }).owner_reply ?? null, created_at: new Date(base - i * 30 * 86_400_000).toISOString() }))
);

export const demoTariffs: Tariff[] = sample.tariffs.map((t, i) => ({ id: i + 1, ...t, kind: t.kind as Tariff["kind"] }));
export const demoUniversities: University[] = sample.universities;
export const demoFaculties = sample.faculties;

export const demoVerifications: Verification[] = [
  { id: "v1", dorm_id: sample.dorms[0].id, dorm_name: sample.dorms[0].name, kind: "tenant", status: "pending", checks: { name: true, dorm: true, dates: true }, note: "Sample: lease photo", created_at: new Date(base).toISOString() },
  { id: "v2", dorm_id: sample.dorms[1].id, dorm_name: sample.dorms[1].name, kind: "tenant", status: "pending", checks: { name: true, dorm: true, dates: null }, note: "Sample: monthly bill, move-in date unclear", created_at: new Date(base).toISOString() },
  { id: "v3", dorm_id: sample.dorms[4].id, dorm_name: sample.dorms[4].name, kind: "owner", status: "pending", checks: { phone: false, documents: true, pin: true }, note: "Sample: owner documents", created_at: new Date(base).toISOString() },
];
export const demoFlags: ReachFlag[] = [{ dorm_id: sample.dorms[4].id, dorm_name: sample.dorms[4].name, reports_30d: 2 }];
