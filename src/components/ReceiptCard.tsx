import Link from "next/link";
import type { DormListItem, Tariff } from "@/lib/types";
import { baht, baht2, electricityLabel } from "@/lib/labels";
import { t } from "@/lib/i18n";

// The home page's one memorable thing: a dorm's monthly bill printed like a receipt,
// the owner's ad on the left, what verified tenants paid on the right, then a stamp.
export function ReceiptCard({ d, tariff }: { d: DormListItem; tariff?: Tariff }) {
  const c = d.cost!;
  const elec = c.elec_rate != null ? Number(c.elec_rate) : null;
  const label = electricityLabel(elec, d, tariff);
  const adTotal = d.rent_min + d.advertised_other_fees;
  const rows: [string, string, string][] = [
    [t("Rent"), baht(d.rent_min), baht(c.rent)],
    [t("Electricity / unit"), d.advertised_elec_rate != null ? baht2(Number(d.advertised_elec_rate)) : t("not stated"), elec != null ? baht2(elec) : "—"],
    [t("Water / unit"), d.advertised_water_rate != null ? baht2(Number(d.advertised_water_rate)) : t("not stated"), c.water_rate != null ? baht2(Number(c.water_rate)) : "—"],
    [t("Other fees"), baht(d.advertised_other_fees), baht(c.other_fees)],
  ];

  return (
    <Link href={`/dorms/${d.id}`} className="fd-receipt group relative block w-full max-w-[440px] justify-self-center md:justify-self-end" aria-label={t("{0}: advertised about {1} plus utilities, tenants paid {2} a month", d.name, baht(adTotal), baht(c.total))}>
      <div className="relative rounded-t-2xl bg-[#FFFFFE] px-7 pb-6 pt-7 shadow-[0_30px_60px_-30px_rgb(30_27_75/0.45)] ring-1 ring-ink-100">
        <div className="flex items-start justify-between gap-4 border-b-2 border-dashed border-ink-200 pb-4">
          <div className="min-w-0">
            <p className="text-sm text-ink-600">{t("Monthly bill, checked")}</p>
            <p className="truncate text-xl font-bold group-hover:text-brand-700">{d.name}</p>
            <p className="text-sm text-ink-600">{d.distance_m}  {t("m from KMITL")}</p>
          </div>
          <div className="fd-stamp shrink-0 rotate-[-10deg] rounded-xl border-[3px] border-ok-600 bg-ok-50 px-3 py-1.5 text-center text-ok-700">
            <p className="text-xs font-bold leading-tight">{t("Checked by")}</p>
            <p className="text-base font-bold leading-tight">{c.reports}  {t("tenants")}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-x-5 text-[15px] tabular-nums">
          <span className="pb-2 text-xs font-semibold text-ink-500">{t("Item")}</span>
          <span className="pb-2 text-right text-xs font-semibold text-ink-500">{t("Ad says")}</span>
          <span className="pb-2 text-right text-xs font-semibold text-ink-500">{t("Tenants paid")}</span>
          {rows.map(([k, ad, paid], i) => (
            <div key={k} className="fd-line contents" style={{ ["--i" as string]: i }}>
              <span className="fd-line-cell py-1.5 text-ink-700">{k}</span>
              <span className="fd-line-cell py-1.5 text-right text-ink-500">{ad}</span>
              <span className="fd-line-cell py-1.5 text-right font-semibold text-ink-900">{paid}</span>
            </div>
          ))}
        </div>

        {label && (
          <p className="fd-line-cell mt-2 text-sm" style={{ ["--i" as string]: 4 }}>
            <span className={`rounded-[3px] px-2.5 py-1 font-semibold ${label.kind === "ok" ? "bg-ok-50 text-ok-700" : label.kind === "red" ? "bg-alert-50 text-alert-700" : "bg-check-50 text-check-700"}`}>{t("Electricity:")} {t(label.text)}</span>
          </p>
        )}

        <div className="fd-line-cell mt-4 flex items-end justify-between gap-4 border-t-2 border-dashed border-ink-200 pt-4" style={{ ["--i" as string]: 5 }}>
          <div>
            <p className="text-sm text-ink-600">{t("Ad says")}</p>
            <p className="text-lg font-semibold tabular-nums text-ink-500">{baht(adTotal)} <span className="text-sm font-normal">{t("+ utilities")}</span></p>
          </div>
          <div className="text-right">
            <p className="text-sm text-ink-600">{t("Real monthly cost")}</p>
            <p className="text-3xl font-bold tabular-nums text-brand-700">{baht(c.total)}</p>
          </div>
        </div>

      </div>
      {/* torn bottom edge */}
      <div aria-hidden="true" className="h-3 w-full bg-[radial-gradient(circle_at_8px_0,transparent_7px,#FFFFFE_7.5px)] bg-[length:16px_12px] bg-repeat-x" />
    </Link>
  );
}
