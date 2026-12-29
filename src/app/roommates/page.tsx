import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { FilterForm } from "@/components/FilterForm";
import { getCurrentUser, getFaculties, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/Badge";
import { Icon } from "@/components/Icon";
import { baht } from "@/lib/labels";
import { closeRoommatePost, createRoommatePost } from "./actions";

type Post = {
  id: string; display_name: string; gender: "female" | "male" | "other"; room_with: "same" | "any";
  faculty: string | null; year: number | null; budget_max: number; move_in: string | null;
  sleep: string | null; clean: string | null; about: string | null; is_sample: boolean;
};

const GENDER = { female: "Woman", male: "Man", other: "Other" } as const;
const SLEEP: Record<string, string> = { early: "Sleeps early", late: "Night owl", flexible: "Flexible bedtime" };
const CLEAN: Record<string, string> = { very: "Very tidy", normal: "Normal tidy", relaxed: "Relaxed" };
const ERRORS: Record<string, string> = { form: "Please fill in name, gender, budget and LINE ID.", denied: "Only verified students can post.", demo: "Demo mode: connect the database first." };
const field = "h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal";

function Seg({ name, value, options }: { name: string; value: string; options: [string, string][] }) {
  return (
    <div className="grid rounded-2xl bg-ink-50 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, t]) => (
        <label key={v} className="cursor-pointer">
          <input type="radio" name={name} value={v} defaultChecked={value === v} className="peer sr-only" />
          <span className="flex h-10 items-center justify-center rounded-xl px-2 text-center text-sm font-semibold text-ink-700 peer-checked:bg-white peer-checked:text-brand-800 peer-checked:shadow">{t}</span>
        </label>
      ))}
    </div>
  );
}

export default async function RoommatesPage({ searchParams }: PageProps<"/roommates">) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const show = sp.show === "female" || sp.show === "male" ? sp.show : "all";
  const budget = Number(sp.budget) || 0;

  let posts: Post[] = [];
  let contacts: Record<string, string> = {};
  let mine: { id: string; display_name: string }[] = [];
  if (user) {
    const sb = await createClient();
    let q = sb.from("roommate_board").select("*").eq("university_id", "kmitl").order("created_at", { ascending: false });
    if (show !== "all") q = q.eq("gender", show);
    if (budget) q = q.lte("budget_max", budget);
    posts = ((await q).data ?? []) as Post[];
    if (user.studentVerified) {
      const { data } = await sb.from("roommate_posts").select("id, contact").in("id", posts.map((p) => p.id));
      contacts = Object.fromEntries((data ?? []).map((c) => [c.id, c.contact]));
    }
    const { data: own } = await sb.from("roommate_posts").select("id, display_name").eq("user_id", user.id).eq("status", "active");
    mine = own ?? [];
  }
  const faculties = user?.studentVerified ? await getFaculties("kmitl") : [];
  const err = typeof sp.error === "string" ? ERRORS[sp.error] : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Find a roommate</h1>
          <p className="mt-1 max-w-2xl text-ink-600">Split a room for two and pay half. Everyone posting here is a verified KMITL student. LINE IDs are shown only to verified students.</p>
        </div>
        {user?.studentVerified && <a href="#post" className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white hover:bg-brand-700">Post my profile</a>}
      </div>

      {!user ? (
        <div className="mt-8 rounded-3xl bg-brand-50 p-8 text-center">
          <h2 className="text-xl font-bold">Log in to see roommate posts</h2>
          <p className="mt-2 text-ink-700">Posts are only visible to signed-in students, to keep everyone safe.</p>
          <Link href="/login?next=/roommates" className="mt-5 inline-flex h-12 items-center rounded-full bg-brand-600 px-8 font-semibold text-white">{demoMode ? "Log in (needs database)" : "Log in"}</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
          <FilterForm action="/roommates" className="flex flex-col gap-5 rounded-3xl p-6 ring-1 ring-ink-200 lg:sticky lg:top-6">
            <b className="text-lg">Filters</b>
            <div className="flex flex-col gap-2 text-sm font-semibold">Show
              <Seg name="show" value={show} options={[["all", "Everyone"], ["female", "Women"], ["male", "Men"]]} />
            </div>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Their budget up to (฿ / month)
              <input type="number" name="budget" min={0} step={100} defaultValue={budget || ""} placeholder="e.g. 3500" className={field} />
            </label>
            <SubmitButton className="h-11 rounded-full bg-ink-900 font-semibold text-white">Apply</SubmitButton>
            <Link href="/roommates" className="text-center text-sm text-brand-700 underline underline-offset-2">Clear filters</Link>
            <p className="text-xs text-ink-600">No match scores. You decide who fits by reading their profile.</p>
          </FilterForm>

          <div className="flex flex-col gap-4">
            {sp.posted === "1" && <p className="rounded-2xl bg-ok-50 p-4 text-sm text-ok-700">Your profile is posted.</p>}
            {mine.map((m) => (
              <form key={m.id} action={closeRoommatePost} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-50 p-4 text-sm">
                <input type="hidden" name="id" value={m.id} />
                <span>Your post <b>{m.display_name}</b> is live.</span>
                <SubmitButton className="h-9 rounded-full bg-white px-4 font-semibold ring-1 ring-ink-300">Found one · close post</SubmitButton>
              </form>
            ))}
            <p className="text-sm text-ink-600">{posts.length} {posts.length === 1 ? "student" : "students"} looking{show !== "all" ? ` · ${show === "female" ? "women" : "men"} only` : ""}{budget ? ` · budget up to ${baht(budget)}` : ""}</p>
            {posts.length === 0 && <p className="rounded-2xl bg-ink-50 p-6 text-ink-700">No posts match these filters.</p>}
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
              {posts.map((p) => (
                <article key={p.id} className="flex flex-col gap-3 rounded-3xl p-5 ring-1 ring-ink-200">
                  <div className="flex items-start gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-800">{p.display_name.slice(0, 1).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <b className="truncate text-lg">{p.display_name}</b>
                        <b className="shrink-0 whitespace-nowrap">≤ {baht(p.budget_max)}<span className="text-xs font-normal text-ink-600"> / mo</span></b>
                      </div>
                      <div className="flex items-baseline justify-between gap-3 text-sm text-ink-600">
                        <span className="truncate" title={p.faculty ?? "KMITL"}>{p.faculty ?? "KMITL"}</span>
                        <span className="shrink-0 whitespace-nowrap">{p.year ? `Year ${p.year}` : ""}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <Badge small>Verified student</Badge>
                      {p.is_sample && <Badge small soft kind="amb">Sample</Badge>}
                    </div>
                    <div className="flex gap-2">
                      <Badge small soft kind="neu" icon="user">{GENDER[p.gender]}</Badge>
                      <Badge small soft kind="info" icon="home">{p.room_with === "same" ? "Same gender" : "Any gender"}</Badge>
                    </div>
                  </div>
                  <div className="flex gap-4 truncate text-sm text-ink-700">
                    {p.sleep && <span>{SLEEP[p.sleep]}</span>}
                    {p.clean && <span>{CLEAN[p.clean]}</span>}
                    {p.move_in && <span>From {new Date(p.move_in).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span>}
                  </div>
                  <p className="line-clamp-2 min-h-[3.25em] text-[15px] leading-relaxed text-ink-700" title={p.about ?? ""}>{p.about ?? "No intro yet."}</p>
                  <div className="mt-auto rounded-2xl bg-ink-50 p-3 text-sm">
                    {user.studentVerified ? (contacts[p.id] ? <span className="flex items-center gap-2"><Icon name="chat" size={16} />LINE: <b className="truncate">{contacts[p.id]}</b></span> : "No contact given") : <span className="text-ink-600">Verify as a student to see their LINE ID</span>}
                  </div>
                </article>
              ))}
            </div>

            <section id="post" className="mt-6 rounded-3xl p-6 ring-1 ring-ink-200">
              <h2 className="text-xl font-bold">Post my profile</h2>
              {err && <p className="mt-3 rounded-xl bg-alert-50 p-3 text-sm text-alert-700">{err}</p>}
              {!user.studentVerified ? (
                <div className="mt-3 rounded-2xl bg-check-50 p-4 text-sm text-check-700">
                  <b>Who can post:</b> verified students only. Log in with your @kmitl.ac.th email, or verify your stay at a dorm in <Link href="/account" className="underline">Your account</Link>.
                </div>
              ) : (
                <form action={createRoommatePost} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Nickname
                    <input name="display_name" required maxLength={30} defaultValue={user.name.split(" ")[0]} className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">LINE ID (only verified students see it)
                    <input name="contact" required maxLength={40} className={field} />
                  </label>
                  <div className="flex flex-col gap-2 text-sm font-semibold">I am
                    <Seg name="gender" value="female" options={[["female", "Woman"], ["male", "Man"], ["other", "Other"]]} />
                  </div>
                  <div className="flex flex-col gap-2 text-sm font-semibold">Room with
                    <Seg name="room_with" value="same" options={[["same", "Same gender only"], ["any", "Any gender"]]} />
                  </div>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Faculty
                    <select name="faculty" className={field} defaultValue="">
                      <option value="">Prefer not to say</option>
                      {faculties.map((f) => <option key={f}>{f}</option>)}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Year
                    <select name="year" className={field} defaultValue="1">{[1, 2, 3, 4, 5, 6].map((y) => <option key={y}>{y}</option>)}</select>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">My budget (฿ / month, my half)
                    <input type="number" name="budget_max" required min={500} step={100} placeholder="e.g. 3500" className={field} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Move in
                    <input type="month" name="move_in" className={field} />
                  </label>
                  <div className="flex flex-col gap-2 text-sm font-semibold">Usual bedtime
                    <Seg name="sleep" value="flexible" options={[["early", "Before 11 pm"], ["late", "After midnight"], ["flexible", "Flexible"]]} />
                  </div>
                  <div className="flex flex-col gap-2 text-sm font-semibold">Tidiness
                    <Seg name="clean" value="normal" options={[["very", "Very tidy"], ["normal", "Normal"], ["relaxed", "Relaxed"]]} />
                  </div>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">About me
                    <textarea name="about" rows={3} maxLength={400} className="rounded-xl border border-ink-300 p-3 font-normal" placeholder="Habits, what you are looking for" />
                  </label>
                  <SubmitButton pendingText="Posting…" className="h-12 rounded-full bg-brand-600 font-semibold text-white hover:bg-brand-700 sm:w-fit sm:px-10">Post</SubmitButton>
                </form>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
