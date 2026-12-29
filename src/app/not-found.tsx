import Link from "next/link";
import { initLang, t } from "@/lib/i18n";
export default async function NotFound() {
  await initLang();
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{t("Page not found")}</h1>
      <Link href="/dorms" className="mt-6 inline-block font-semibold text-brand-700 underline underline-offset-2">{t("Find dorms")}</Link>
    </div>
  );
}
