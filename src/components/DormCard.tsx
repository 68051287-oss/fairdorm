import Link from "next/link";
import type { DormListItem } from "@/lib/types";
import { baht, vacancyStatus } from "@/lib/labels";
import { Badge, Stars } from "./Badge";
import { Icon } from "./Icon";

export function PhotoBox({ label = "Dorm photo", className = "", src }: { label?: string; className?: string; src?: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt={label} className={`aspect-[4/3] w-full bg-ink-50 object-cover ${className}`} loading="lazy" />;
  return (
    <div className={`flex aspect-[4/3] w-full items-center justify-center bg-brand-50 text-brand-500 ${className}`} role="img" aria-label={label}>
      <Icon name="home" size={36} />
    </div>
  );
}

export function DormCard({ d }: { d: DormListItem }) {
  const v = vacancyStatus(d);
  const real = d.cost?.total;
  return (
    <Link href={`/dorms/${d.id}`} className="fd-lift group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-ink-200">
      <div className="overflow-hidden"><PhotoBox className="fd-zoom" label={`${d.name} photo`} src={d.photo_urls?.[0] ?? d.photo_url} /></div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-lg font-bold group-hover:text-brand-700">{d.name}</h3>
          <span className="whitespace-nowrap text-[15px]"><b>{baht(d.rent_min)}</b>/mo</span>
        </div>
        {real ? <span className="text-sm text-ink-700">Real cost from tenants ≈ <b>{baht(real)}</b></span> : <span className="text-sm text-ink-500">No tenant bills yet</span>}
        <span className="flex items-center gap-1.5 text-sm text-ink-600"><Icon name="walk" size={14} />{d.distance_m} m · {d.walk_min} min walk</span>
        <span className="flex items-center gap-1.5 text-sm">
          {d.rating ? (<><Stars value={d.rating} size={13} /><b>{d.rating}</b><span className="text-ink-600">· {d.reviewCount} verified {d.reviewCount === 1 ? "review" : "reviews"}</span></>) : <span className="text-ink-500">No reviews yet</span>}
        </span>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {v.confirmed && d.rooms_available > 0 ? <Badge small>Vacancy confirmed {v.days === 0 ? "today" : `${v.days}d ago`}</Badge> : <Badge small kind="neu" soft>Vacancy not confirmed</Badge>}
          {d.source_note && <Badge small soft kind="amb">Public listing · not verified</Badge>}
          {d.reach >= 3 ? <Badge small soft kind="red" icon="flag">Owner hard to reach</Badge> : d.phone_verified && <Badge small soft>Phone verified</Badge>}
        </div>
      </div>
    </Link>
  );
}
