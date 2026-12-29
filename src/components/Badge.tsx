import { Icon } from "./Icon";
import { t } from "@/lib/i18n";

type Kind = "ok" | "red" | "amb" | "info" | "neu";
const STYLE: Record<Kind, { icon: string; solid: string; soft: string }> = {
  ok: { icon: "check", solid: "bg-ok-600 text-white", soft: "bg-ok-50 text-ok-700 ring-1 ring-inset ring-ok-700" },
  red: { icon: "tri", solid: "bg-alert-600 text-white", soft: "bg-alert-50 text-alert-700 ring-1 ring-inset ring-alert-700" },
  amb: { icon: "bang", solid: "bg-check-700 text-white", soft: "bg-check-50 text-check-700 ring-1 ring-inset ring-check-700" },
  info: { icon: "info", solid: "bg-info-600 text-white", soft: "bg-info-50 text-info-700 ring-1 ring-inset ring-info-700" },
  neu: { icon: "dot", solid: "bg-ink-600 text-white", soft: "bg-ink-50 text-ink-700 ring-1 ring-inset ring-ink-400" },
};

// Every badge has an icon and words, never color alone.
export function Badge({ kind = "ok", soft = false, small = false, icon, children }: { kind?: Kind; soft?: boolean; small?: boolean; icon?: string; children: React.ReactNode }) {
  const s = STYLE[kind];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] font-semibold ${small ? "h-6 px-2.5 text-xs" : "h-7 px-3 text-[13px]"} ${soft ? s.soft : s.solid}`}>
      <Icon name={icon ?? s.icon} size={small ? 12 : 14} />
      {children}
    </span>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={t("{0} out of 5 stars", value)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Icon key={i} name="star" size={size} fill className={i < Math.round(value) ? "text-check-500" : "text-ink-200"} />
      ))}
    </span>
  );
}
