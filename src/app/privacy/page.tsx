import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { initLang, t } from "@/lib/i18n";

export const metadata: Metadata = { title: "Privacy and terms · FairDorm" };

const sections: [string, string[]][] = [
  ["Who we are", ["FairDorm is a student class project by Studio Nakhon Pathom, piloted with dorms around KMITL. It is not a commercial service yet."]],
  [
    "What we collect",
    [
      "When you log in with Google or email: your name and email address.",
      "What you add yourself: reviews, monthly costs, roommate posts, dorm details, and an owner's phone number.",
      "Verification requests: the dorm and the kind of proof you say you will send. Documents are checked and then deleted.",
    ],
  ],
  [
    "How we use it",
    [
      "To let you log in, and to show only verified tenants' reviews and costs.",
      "Reviews are anonymous: your name and email are never shown to other users or to dorm owners.",
      "Costs are shown only as the median of all tenants, never one person's bill.",
      "Roommate LINE IDs are shown only to verified students.",
      "We do not sell your data or show ads.",
    ],
  ],
  ["Where it is stored", ["In a Supabase (PostgreSQL) database in Singapore, protected by row level security so each user can only change their own data."]],
  ["Delete your data", ["Ask any member of Studio Nakhon Pathom and we will delete your account and everything you posted."]],
  [
    "Terms",
    [
      "Post only true information about places you actually lived or own.",
      "Do not post personal data about other people, threats or spam. Admins may hide posts that break these rules.",
      "Cost labels compare prices with utility costs. They are not legal rulings. For legal help, call the OCPB hotline 1166.",
    ],
  ],
];

export default async function PrivacyPage() {
  await initLang();
  return (
<>
    <PageHero narrow title={t("Privacy and terms")}>{t("Last updated 27 December 2026")}</PageHero>
    <div className="mx-auto max-w-3xl px-4 pb-12 pt-2 sm:px-6">
      <div className="mt-8 flex flex-col gap-8">
        {sections.map(([title, items]) => (
          <section key={title}>
            <h2 className="text-xl font-bold">{t(title)}</h2>
            <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-ink-700">
              {items.map((i) => <li key={i}>{t(i)}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </div>
    </>
  );
}
