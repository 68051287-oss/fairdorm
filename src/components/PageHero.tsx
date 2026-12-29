import { StreetMap } from "./StreetMap";

// The band at the top of inner pages: the same faint street map as the home page,
// so every page feels like part of the neighbourhood around campus.
export function PageHero({ crumb, title, children, right, narrow = false }: { crumb?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; right?: React.ReactNode; narrow?: boolean }) {
  return (
    <section className="relative overflow-hidden bg-brand-50">
      <div className="opacity-70"><StreetMap /></div>
      <div className={`fd-hero-text relative mx-auto flex flex-wrap items-end justify-between gap-6 px-4 py-9 sm:px-6 md:py-11 ${narrow ? "max-w-4xl" : "max-w-6xl"}`}>
        <div className="flex min-w-0 max-w-2xl flex-col gap-2">
          {crumb && <div className="text-sm text-ink-600">{crumb}</div>}
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
          {children && <div className="text-[17px] text-ink-700">{children}</div>}
        </div>
        {right && <div className="min-w-0">{right}</div>}
      </div>
    </section>
  );
}
