import Link from "next/link";
import { t } from "@/lib/i18n";

// Wordmark: a key-shaped house mark, the name in spaced capitals, a small line under it
export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" aria-label={t("FairDorm home")} className={`inline-flex items-center gap-2.5 ${dark ? "text-white" : "text-ink-900"}`}>
      <span className={`grid size-10 place-items-center ${dark ? "bg-white text-brand-800" : "bg-brand-700 text-white"}`}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter"><path d="M4 11l8-7 8 7M6 10v10h12V10M10 15l2 2 3-4" /></svg>
      </span>
      <span className="flex flex-col leading-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={dark ? "/brand/fairdorm-wordmark-light.png" : "/brand/fairdorm-wordmark-dark.png"} alt="fairdorm" width={780} height={164} className="h-[22px] w-auto max-w-none self-start object-contain sm:h-6" />
        <span className={`mt-1.5 hidden text-[9px] sm:block font-medium uppercase tracking-[0.42em] ${dark ? "text-brand-200" : "text-ink-500"}`}>{t("Real rent · real reviews")}</span>
      </span>
    </Link>
  );
}
