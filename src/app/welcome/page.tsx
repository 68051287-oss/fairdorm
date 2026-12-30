import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { initLang, t } from "@/lib/i18n";
import { PageHero } from "@/components/PageHero";
import { Icon } from "@/components/Icon";
import { SubmitButton } from "@/components/SubmitButton";
import { setAccountType } from "./actions";

// Asked once, right after the first login (university emails skip it)
export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  await initLang();
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/welcome");
  const next = typeof sp.next === "string" ? sp.next : "/";
  const choices: [string, string, string, string, string][] = [
    ["student", "search", t("I'm a student looking for a dorm"), t("Find dorms, see real costs, find a roommate. To review or post in Roommates, verify with your university email or your lease."), t("Continue as a student")],
    ["owner", "home", t("I own or manage a dorm"), t("List your dorm for free. You verify your phone and send ownership papers, then an admin approves you."), t("Continue as an owner")],
    ["other", "user", t("Just looking (parent, relative, other)"), t("Browse dorms, costs and reviews. You can change this later in Your account."), t("Continue")],
  ];
  return (
    <>
      <PageHero narrow crumb={t("Welcome to FairDorm")} title={t("Who are you?")}>
        {t("Hi {0}. Pick the one that fits, so we show you the right things.", user.name)}
      </PageHero>
      <div className="mx-auto grid max-w-4xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3">
        {choices.map(([kind, icon, title, text, button]) => (
          <form key={kind} action={setAccountType} className="fd-card flex flex-col gap-3 bg-white p-6">
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="next" value={next} />
            <span className="grid size-12 place-items-center bg-brand-50 text-brand-700"><Icon name={icon} size={22} /></span>
            <h2 className="text-lg font-semibold leading-snug">{title}</h2>
            <p className="flex-1 text-[15px] text-ink-700">{text}</p>
            <SubmitButton pendingText={t("Saving…")} className={`fd-btn mt-2 h-11 rounded-[3px] font-semibold ${kind === "student" ? "bg-brand-600 text-white hover:bg-brand-700" : "text-brand-700 ring-1 ring-inset ring-brand-600 hover:bg-brand-50"}`}>{button}</SubmitButton>
          </form>
        ))}
      </div>
    </>
  );
}
