import Link from "next/link";
import type { DormListItem } from "@/lib/types";
import { baht, vacancyStatus } from "@/lib/labels";
import { Badge, Stars } from "./Badge";
import { Icon } from "./Icon";
import { t } from "@/lib/i18n";

export function PhotoBox({ label = "Dorm photo", className = "", src, dark = false }: { label?: string; className?: string; src?: string | null; dark?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt={label} className={`aspect-[4/3] w-full bg-ink-50 object-cover ${className}`} loading="lazy" />;
  return (
    <div className={`flex aspect-[4/3] w-full items-center justify-center ${dark ? "bg-linear-to-br from-brand-600 to-brand-900 text-brand-300" : "bg-linear-to-br from-brand-100 via-brand-50 to-white text-brand-500"} ${className}`} role="img" aria-label={label}>
      <Icon name="home" size={dark ? 44 : 36} />
    </div>
  );
}

// A listing card: the photo with the name on it, three numbers that matter, then the details
export function DormCard({ d }: { d: DormListItem }) {
  const v = vacancyStatus(d);
  const real = d.cost?.total;
  const stats: [string, string, React.ReactNode][] = [
    ["bolt", t("Real cost"), real ? baht(real) : t("No bills yet")],
    ["walk", t("Walk"), t("{0} min", d.walk_min)],
    ["home", t("Rooms free"), v.confirmed ? String(d.rooms_available) : t("Not confirmed")],
  ];
  return (
    <Link href={`/dorms/${d.id}`} className="fd-lift fd-card group flex flex-col overflow-hidden bg-white">
      <div className="relative overflow-hidden">
        <PhotoBox dark className="fd-zoom" label={t("{0} photo", d.name)} src={d.photo_urls?.[0] ?? d.photo_url} />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ink-900/75 via-ink-900/5 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
          <h3 className="text-lg font-semibold leading-snug">{d.name}</h3>
          <span className="shrink-0 bg-white/95 px-2.5 py-1 text-sm text-ink-900"><b>{baht(d.rent_min)}</b>{t("/mo")}</span>
        </div>
      </div>
      <dl className="grid grid-cols-3 border-b border-ink-100 py-4 text-center">
        {stats.map(([icon, k, val]) => (
          <div key={k} className="flex flex-col items-center gap-1 px-2">
            <Icon name={icon} size={16} className="text-brand-600" />
            <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">{k}</dt>
            <dd className="text-sm font-semibold leading-tight">{val}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <span className="flex items-center gap-1.5 text-sm">
          {d.rating ? (<><Stars value={d.rating} size={13} /><b>{d.rating}</b><span className="text-ink-600">· {d.reviewCount}  {t("verified")} {t(t(d.reviewCount === 1 ? "review" : "reviews"))}</span></>) : <span className="text-ink-500">{t("No reviews yet")}</span>}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {v.confirmed && d.rooms_available > 0 ? <Badge small>{t("Vacancy confirmed")} {v.days === 0 ? t("today") : t("{0}d ago", v.days)}</Badge> : <Badge small kind="neu" soft>{t("Vacancy not confirmed")}</Badge>}
          {d.source_note && <Badge small soft kind="amb">{t("Public listing · not verified")}</Badge>}
          {d.reach >= 3 ? <Badge small soft kind="red" icon="flag">{t("Owner hard to reach")}</Badge> : d.phone_verified && <Badge small soft>{t("Phone verified")}</Badge>}
        </div>
        <span className="fd-btn mt-auto flex h-11 items-center justify-center bg-brand-600 text-white group-hover:bg-brand-700">{t("View dorm")}</span>
      </div>
    </Link>
  );
}
