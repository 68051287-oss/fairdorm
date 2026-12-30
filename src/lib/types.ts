export type Travel = { place: string; time: string };

export type Dorm = {
  id: string;
  university_id: string;
  name: string;
  address: string | null;
  distance_m: number | null;
  walk_min: number | null;
  rent_min: number;
  rent_max: number | null;
  room_for_two: boolean;
  advertised_elec_rate: number | null;
  advertised_water_rate: number | null;
  advertised_other_fees: number;
  rooms_available: number;
  vacancy_confirmed_at: string | null;
  phone_verified: boolean;
  phone: string | null;
  response_rate: number | null;
  utility_cost_per_unit: number | null;
  utility_bill_month: string | null;
  units_total: number | null;
  licensed_dormitory: boolean;
  lease_utilities_ok: boolean | null;
  lease_deposit_ok: boolean | null;
  lease_return_ok: boolean | null;
  lease_checked_at: string | null;
  travel: Travel[];
  is_sample: boolean;
  photo_url?: string | null;
  photo_urls?: string[] | null;
  hidden_photos?: string[] | null;
  source_note?: string | null;
  source_url?: string | null;
  lat?: number | null;
  lng?: number | null;
};

export type CostSummary = {
  dorm_id: string;
  reports: number;
  rent: number;
  elec_rate: number | null;
  water_rate: number | null;
  other_fees: number;
  total: number;
};

export type Review = {
  id: string;
  dorm_id: string;
  stayed_from: number;
  stayed_to: number | null;
  rating_clean: number;
  rating_safety: number;
  rating_noise: number;
  rating_repairs: number;
  body: string;
  deposit_returned: boolean | null;
  deposit_days: number | null;
  owner_reply: string | null;
  created_at: string;
};

export type Tariff = {
  id: number;
  provider: string;
  kind: "electricity" | "water";
  avg_rate_per_unit: number;
  effective_from: string;
  note: string | null;
};

export type University = { id: string; name: string; short_name: string; utility_provider: string; active: boolean };

export type DormListItem = Dorm & { cost: CostSummary | null; rating: number | null; reviewCount: number; reach: number };

export type Verification = {
  id: string;
  dorm_id: string | null;
  dorm_name?: string;
  kind: "tenant" | "owner";
  status: "pending" | "needs_proof" | "approved" | "rejected";
  checks: Record<string, boolean | null>;
  note: string | null;
  proof_path?: string | null;
  proof_url?: string | null;
  proof_paths?: string[] | null;
  proof_urls?: string[];
  created_at: string;
};

export type ReachFlag = { dorm_id: string; dorm_name: string; reports_30d: number };
