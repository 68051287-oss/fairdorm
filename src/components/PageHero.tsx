import { heroPhoto } from "@/lib/photos";
import { t } from "@/lib/i18n";

// The band at the top of inner pages: the street-of-rooms photo under a deep indigo wash,
// with a small spaced label, the title and a short line under it.
export function PageHero({ crumb, title, children, right, narrow = false }: { crumb?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; right?: React.ReactNode; narrow?: boolean }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={heroPhoto(1600)} alt="" aria-hidden="true" className="absolute inset-0 -z-20 size-full object-cover opacity-40" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-brand-900 via-brand-900/90 to-brand-900/55" />
      <div className={`fd-hero-text relative mx-auto flex flex-wrap items-end justify-between gap-6 px-4 py-12 sm:px-6 md:py-16 ${narrow ? "max-w-4xl" : "max-w-6xl"}`}>
        <div className="flex min-w-0 max-w-2xl flex-col gap-3">
          <div className="fd-eyebrow !text-brand-200 [&_a]:no-underline [&_a:hover]:text-white">{crumb ?? t("FairDorm · KMITL pilot")}</div>
          <h1 className="text-3xl font-semibold leading-tight md:text-[2.75rem]">{title}</h1>
          <span className="fd-rule fd-rule-light" aria-hidden="true" />
          {children && <div className="text-[17px] text-white/80">{children}</div>}
        </div>
        {right && <div className="min-w-0">{right}</div>}
      </div>
    </section>
  );
}
