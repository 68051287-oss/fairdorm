import type { Dorm, Review, Tariff } from "./types";

export type UtilityLabel = { kind: "ok" | "red" | "amb"; text: string; detail: string };

// Electricity: compare the rate tenants pay with the building's own bill when the
// owner uploaded one; otherwise only estimate it from the utility's tariff.
export function electricityLabel(rate: number | null, dorm: Dorm, tariff: Tariff | undefined): UtilityLabel | null {
  if (rate == null) return null;
  if (dorm.utility_cost_per_unit != null) {
    const cost = Number(dorm.utility_cost_per_unit);
    if (rate <= cost + 0.005)
      return { kind: "ok", text: "At utility cost", detail: `Same as the building's own bill (${baht2(cost)} per unit).` };
    return { kind: "red", text: "Above utility cost", detail: `${baht2(rate - cost)} per unit above the building's own bill (${baht2(cost)}).` };
  }
  if (!tariff) return { kind: "amb", text: "Estimate only", detail: "No utility bill uploaded yet." };
  const diff = rate - Number(tariff.avg_rate_per_unit);
  return {
    kind: "amb",
    text: "Estimate only",
    detail:
      diff > 0.005
        ? `No building bill yet. About ${baht2(diff)} per unit above the ${tariff.provider} average (${baht2(Number(tariff.avg_rate_per_unit))}).`
        : `No building bill yet. Close to the ${tariff.provider} average (${baht2(Number(tariff.avg_rate_per_unit))}).`,
  };
}

export function waterLabel(rate: number | null, tariff: Tariff | undefined): UtilityLabel | null {
  if (rate == null) return null;
  return { kind: "amb", text: "Estimate only", detail: tariff ? `Compared with the published water tariff (${baht2(Number(tariff.avg_rate_per_unit))}).` : "No water tariff set yet." };
}

// The 2025 OCPB notification covers landlords renting out 3 or more units,
// but not licensed dormitories or hotels.
export function leaseApplies(d: Dorm) {
  return (d.units_total ?? 0) >= 3 && !d.licensed_dormitory;
}

export function leaseResult(d: Dorm) {
  const items = [
    { ok: d.lease_utilities_ok, text: "Water and electricity at no more than the utility's charge" },
    { ok: d.lease_deposit_ok, text: "Deposit plus advance rent no more than 3 months" },
    { ok: d.lease_return_ok, text: "Deposit returned within 7 days if the room is undamaged" },
  ];
  const checked = items.every((i) => i.ok !== null);
  return { items, checked, passed: items.filter((i) => i.ok).length };
}

export function vacancyStatus(d: Dorm, now = Date.now()) {
  if (!d.vacancy_confirmed_at) return { confirmed: false, days: null as number | null };
  const days = Math.floor((now - new Date(d.vacancy_confirmed_at).getTime()) / 86_400_000);
  return { confirmed: days <= 7, days };
}

export function avg(reviews: Review[]) {
  if (!reviews.length) return null;
  const s = reviews.reduce((a, r) => a + (r.rating_clean + r.rating_safety + r.rating_noise + r.rating_repairs) / 4, 0);
  return Math.round((s / reviews.length) * 10) / 10;
}

export function categoryAverages(reviews: Review[]) {
  const f = (k: "rating_clean" | "rating_safety" | "rating_noise" | "rating_repairs") =>
    reviews.length ? Math.round((reviews.reduce((a, r) => a + r[k], 0) / reviews.length) * 10) / 10 : 0;
  return [
    { label: "Cleanliness", value: f("rating_clean") },
    { label: "Safety", value: f("rating_safety") },
    { label: "Noise", value: f("rating_noise") },
    { label: "Repairs", value: f("rating_repairs") },
  ];
}

export function depositStat(reviews: Review[]) {
  const known = reviews.filter((r) => r.deposit_returned !== null);
  const fast = known.filter((r) => r.deposit_returned && (r.deposit_days ?? 99) <= 7).length;
  return { known: known.length, fast };
}

export const baht = (n: number) => `${Math.round(n).toLocaleString("en-US")} ฿`;
export const baht2 = (n: number) => `${n.toFixed(2)} ฿`;
