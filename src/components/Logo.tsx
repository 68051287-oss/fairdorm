import Link from "next/link";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" aria-label="FairDorm home" className={`inline-flex items-center gap-2 text-xl font-bold tracking-tight ${dark ? "text-white" : "text-ink-900"}`}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11l8-7 8 7M6 10v10h12V10M10 15l2 2 3-4" /></svg>
      </span>
      FairDorm
    </Link>
  );
}
