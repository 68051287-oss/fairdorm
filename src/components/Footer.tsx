import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto rounded-t-[28px] bg-ink-800 text-ink-200">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-7 text-sm sm:flex-row sm:items-center">
        <span>Prices are compared with utility costs. FairDorm does not make legal rulings.</span>
        <span className="sm:ml-auto"><Link href="/privacy" className="underline underline-offset-2">Privacy and terms</Link> · OCPB hotline 1166 · Studio Nakhon Pathom</span>
      </div>
    </footer>
  );
}
