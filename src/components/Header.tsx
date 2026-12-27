import Link from "next/link";
import { getCurrentUser, demoMode } from "@/lib/data";
import { Logo } from "./Logo";
import { Icon } from "./Icon";

const NAV: { href: string; label: string; soon?: boolean }[] = [
  { href: "/dorms", label: "Find dorms" },
  { href: "/roommates", label: "Roommates" },
  { href: "/account", label: "Write a review" },
  { href: "/owners", label: "For dorm owners" },
];

export async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-ink-100 bg-white">
      <div className="bg-ink-900 px-4 py-1.5 text-center text-xs font-semibold text-white sm:text-sm">Pilot: dorms around KMITL · More universities coming soon</div>
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.soon ? "#" : n.href} aria-disabled={n.soon} className={`rounded-full px-4 py-2 text-[15px] font-medium hover:bg-brand-50 hover:text-brand-800 ${n.soon ? "text-ink-400" : ""}`} title={n.soon ? "Coming in the next update" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link href="/admin" className="hidden rounded-full px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 sm:inline-flex">Admin</Link>
              )}
              {user.role === "owner" && (
                <Link href="/owner" className="hidden rounded-full px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 sm:inline-flex">My dorms</Link>
              )}
              <Link href="/account" className="inline-flex items-center gap-2 rounded-full bg-ink-50 py-1.5 pl-1.5 pr-4 text-sm font-semibold" aria-label="Your account">
                <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-brand-800"><Icon name="user" size={16} /></span>
                <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
              </Link>
            </>
          ) : (
            <Link href="/login" className={`inline-flex h-11 items-center rounded-full bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 ${demoMode ? "opacity-90" : ""}`}>Log in</Link>
          )}
          <details className="relative md:hidden">
            <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-ink-200" aria-label="Open menu"><Icon name="menu" size={20} /></summary>
            <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-ink-100">
              {NAV.map((n) => (
                <Link key={n.href} href={n.soon ? "#" : n.href} className="flex items-center justify-between rounded-xl px-3 py-3 font-semibold hover:bg-ink-50">
                  {n.label}
                  {n.soon ? <span className="text-xs font-medium text-ink-500">Soon</span> : <Icon name="right" size={16} className="text-ink-400" />}
                </Link>
              ))}
              {user?.role === "admin" && <Link href="/admin" className="block rounded-xl px-3 py-3 font-semibold text-brand-700 hover:bg-ink-50">Admin</Link>}
              {user?.role === "owner" && <Link href="/owner" className="block rounded-xl px-3 py-3 font-semibold text-brand-700 hover:bg-ink-50">My dorms</Link>}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
