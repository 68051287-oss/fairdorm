// Shown right away while a page loads, so a click always gets an answer.
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6" role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="h-1 w-full overflow-hidden rounded-full bg-brand-50">
        <div className="h-1 w-1/3 animate-[fd-bar_1s_ease-in-out_infinite] rounded-full bg-brand-600" />
      </div>
      <div className="mt-8 h-9 w-64 animate-pulse rounded-xl bg-ink-100" />
      <div className="mt-3 h-5 w-96 max-w-full animate-pulse rounded-lg bg-ink-100" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-3xl p-5 ring-1 ring-ink-100">
            <div className="aspect-[4/3] animate-pulse rounded-2xl bg-ink-50" />
            <div className="h-5 w-2/3 animate-pulse rounded-lg bg-ink-100" />
            <div className="h-4 w-1/2 animate-pulse rounded-lg bg-ink-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
