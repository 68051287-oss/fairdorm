import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link href="/dorms" className="mt-6 inline-block font-semibold text-brand-700 underline underline-offset-2">Find dorms</Link>
    </div>
  );
}
