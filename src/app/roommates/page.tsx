import Link from "next/link";
import { CleanText } from "@/components/CleanText";
import { SubmitButton } from "@/components/SubmitButton";
import { FilterForm } from "@/components/FilterForm";
import { getCurrentUser, getFaculties, getMyTenantDorms, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/Badge";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/PageHero";
import { baht } from "@/lib/labels";
import { ReportButton, ReportNotice } from "@/components/ReportButton";
import { RUDE_MESSAGE } from "@/lib/moderation";
import { answerRequest, askToConnect, endChat, closeRoommatePost, createRoommatePost } from "./actions";

type Post = {
  id: string; display_name: string; gender: "female" | "male" | "other"; room_with: "same" | "any";
  faculty: string | null; year: number | null; budget_max: number; move_in: string | null;
  sleep: string | null; clean: string | null; about: string | null; is_sample: boolean;
  kind?: "looking" | "has_room"; dorm_id?: string | null; room_rent?: number | null; dorm_name?: string | null; mine?: boolean;
};
type Conn = {
  id: string; post_id: string; direction: "in" | "out"; status: "pending" | "accepted" | "declined" | "closed";
  other_name: string; other_gender: string | null; other_faculty: string | null; other_year: number | null;
  other_kind: string | null; message: string | null; other_contact: string | null; created_at: string;
  other_user?: string | null;
};

const GENDER = { female: "Woman", male: "Man", other: "Other" } as const;
const SLEEP: Record<string, string> = { early: "Sleeps early", late: "Night owl", flexible: "Flexible bedtime" };
const CLEAN: Record<string, string> = { very: "Very tidy", normal: "Normal tidy", relaxed: "Relaxed" };
const ERRORS: Record<string, string> = {
  form: "Please fill in name, gender, budget and LINE ID.",
  room: "For a room to share, choose the dorm and the room's monthly rent.",
  denied: "Only verified students can post.",
  room_denied: "You can only post a room at a dorm where your stay is verified.",
  ask: "Could not send the request. The post may be closed.",
  rude: RUDE_MESSAGE,
  rude_ask: RUDE_MESSAGE,
  demo: "Demo mode: connect the database first.",
};
const field = "h-12 rounded-xl border border-ink-300 bg-white px-3 font-normal";

function Seg({ name, value, options, id }: { name: string; value: string; options: [string, string, boolean?][]; id?: string }) {
  return (
    <div className="grid rounded-2xl bg-ink-50 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, t, off]) => (
        <label key={v} className={off ? "cursor-not-allowed opacity-50" : "cursor-pointer"}>
          <input type="radio" name={name} value={v} id={id ? `${id}_${v}` : undefined} defaultChecked={value === v} disabled={off} className="peer sr-only" />
          <span className="flex h-10 items-center justify-center rounded-xl px-2 text-center text-sm font-semibold text-ink-700 peer-checked:bg-white peer-checked:text-brand-800 peer-checked:shadow">{t}</span>
        </label>
      ))}
    </div>
  );
}

function ConnRow({ c }: { c: Conn }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-white p-2 pr-3 ring-1 ring-ink-200 focus-within:ring-brand-600 hover:ring-brand-600">
      <Link href={`/roommates/chat/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ok-50 text-ok-700"><Icon name="chat" size={18} /></span>
        <span className="min-w-0 flex-1"><b>{c.other_name}</b><span className="block truncate text-sm text-ink-600">Connected{c.other_contact ? ` · LINE: ${c.other_contact}` : ""}</span></span>
        <span className="shrink-0 text-sm font-semibold text-brand-700">Open chat</span>
      </Link>
      <form action={endChat}>
        <input type="hidden" name="id" value={c.id} />
        <SubmitButton pendingText="" title={`End chat with ${c.other_name}`} className="grid size-9 place-items-center rounded-full text-ink-500 hover:bg-alert-50 hover:text-alert-700">
          <Icon name="x" size={16} /><span className="sr-only">End chat with {c.other_name}</span>
        </SubmitButton>
      </form>
    </div>
  );
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function RoommatesPage({ searchParams }: PageProps<"/roommates">) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const show = sp.show === "female" || sp.show === "male" ? sp.show : "all";
  const budget = Number(sp.budget) || 0;
  const faculty = str(sp.faculty);
  const sleep = ["early", "late", "flexible"].includes(str(sp.sleep)) ? str(sp.sleep) : "any";
  const type = ["looking", "has_room"].includes(str(sp.type)) ? str(sp.type) : "all";

  let posts: Post[] = [];
  let conns: Conn[] = [];
  let mine: { id: string; display_name: string }[] = [];
  let tenantDorms: { id: string; name: string }[] = [];
  if (user) {
    const sb = await createClient();
    let q = sb.from("roommate_board").select("*").eq("university_id", "kmitl").order("created_at", { ascending: false });
    if (show !== "all") q = q.eq("gender", show);
    if (budget) q = q.lte("budget_max", budget);
    if (faculty) q = q.eq("faculty", faculty);
    if (sleep !== "any") q = q.eq("sleep", sleep);
    if (type !== "all") q = q.eq("kind", type);
    const [{ data: ps }, { data: cs }, { data: own }, td] = await Promise.all([
      q,
      sb.rpc("my_roommate_connections"),
      sb.from("roommate_posts").select("id, display_name").eq("user_id", user.id).eq("status", "active"),
      getMyTenantDorms(user.id),
    ]);
    posts = (ps ?? []) as Post[];
    conns = (Array.isArray(cs) ? cs : []) as Conn[];
    mine = own ?? [];
    tenantDorms = td;
  }
  const faculties = await getFaculties("kmitl");
  const err = ERRORS[str(sp.error)] ?? null;
  const outByPost = new Map(conns.filter((c) => c.direction === "out").map((c) => [c.post_id, c]));
  const incoming = conns.filter((c) => c.direction === "in" && c.status === "pending");
  // One row per person: two students who asked each other have two requests, but it's one chat
  const seen = new Set<string>();
  const connected = conns.filter((c) => {
    if (c.status !== "accepted") return false;
    const key = c.other_user ?? c.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <>
    <PageHero title="Find a roommate" right={user?.studentVerified ? <a href="#post" className="fd-btn inline-flex h-12 items-center gap-2 rounded-[3px] bg-white px-6 font-semibold text-brand-900 hover:bg-brand-100">Post my profile</a> : null}>
      Split a room for two and pay half. Everyone here is a verified KMITL student. You chat and see each other’s LINE ID only after both of you accept.
    </PageHero>
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-2 sm:px-6">
      <ReportNotice value={sp.report} />

      {!user ? (
        <div className="mt-8 rounded-3xl bg-brand-50 p-8 text-center">
          <h2 className="text-xl font-bold">Log in to see roommate posts</h2>
          <p className="mt-2 text-ink-700">Posts are only visible to signed-in students, to keep everyone safe.</p>
          <Link href="/login?next=/roommates" className="fd-btn mt-5 inline-flex h-12 items-center rounded-[3px] bg-brand-600 px-8 font-semibold text-white">{demoMode ? "Log in (needs database)" : "Log in"}</Link>
        </div>
      ) : (
        <>
          {(incoming.length > 0 || connected.length > 0 || sp.asked === "1" || sp.declined === "1" || sp.ended === "1" || sp.error === "ask" || sp.error === "rude_ask") && (
            <section id="connections" className="mt-8 scroll-mt-6 rounded-3xl bg-brand-50 p-6">
              <h2 className="text-xl font-bold">Your connections</h2>
              {sp.asked === "1" && <p className="mt-2 text-sm text-ok-700">Request sent. You can chat once they accept.</p>}
              {sp.declined === "1" && <p className="mt-2 text-sm text-ink-700">Request declined. They won’t see your details.</p>}
              {sp.ended === "1" && <p role="status" className="mt-2 text-sm text-ink-700">Chat ended. You no longer see each other’s LINE ID. Either of you can ask to connect again.</p>}
              {(sp.error === "ask" || sp.error === "rude_ask") && <p className="mt-2 text-sm text-alert-700">{err}</p>}
              <div className="mt-4 flex flex-col gap-3">
                {incoming.map((c) => (
                  <div key={c.id} className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-brand-200 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <b>{c.other_name}</b> <span className="text-sm text-ink-600">wants to connect{c.other_faculty ? ` · ${c.other_faculty}` : ""}{c.other_year ? ` · Year ${c.other_year}` : ""}</span>
                      {c.message && <p className="mt-1 text-sm text-ink-700">“{c.message}”</p>}
                    </div>
                    <form action={answerRequest} className="flex gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <SubmitButton name="accept" value="1" pendingText="Accepting…" className="fd-btn h-10 rounded-[3px] bg-ok-600 px-5 text-sm font-semibold text-white">Accept</SubmitButton>
                      <SubmitButton name="accept" value="0" pendingText="Declining…" className="fd-btn h-10 rounded-[3px] px-5 text-sm font-semibold ring-1 ring-ink-300">Decline</SubmitButton>
                    </form>
                  </div>
                ))}
                {connected.slice(0, 3).map((c) => <ConnRow key={c.id} c={c} />)}
                {connected.length > 3 && (
                  <details className="group">
                    <summary className="flex h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-2xl bg-white/60 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-white [&::-webkit-details-marker]:hidden">
                      <span className="group-open:hidden">Show {connected.length - 3} more {connected.length - 3 === 1 ? "chat" : "chats"}</span>
                      <span className="hidden group-open:inline">Show fewer</span>
                    </summary>
                    <div className="mt-3 flex flex-col gap-3">{connected.slice(3).map((c) => <ConnRow key={c.id} c={c} />)}</div>
                  </details>
                )}
              </div>
            </section>
          )}

          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
            <FilterForm action="/roommates" className="flex flex-col gap-5 rounded-3xl p-6 ring-1 ring-ink-200 lg:sticky lg:top-6">
              <b className="text-lg">Filters</b>
              <div className="flex flex-col gap-2 text-sm font-semibold">Posts
                <Seg name="type" value={type} options={[["all", "All"], ["looking", "Looking"], ["has_room", "Has a room"]]} />
              </div>
              <div className="flex flex-col gap-2 text-sm font-semibold">Show
                <Seg name="show" value={show} options={[["all", "Everyone"], ["female", "Women"], ["male", "Men"]]} />
              </div>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Faculty
                <select name="faculty" defaultValue={faculty} className={field}>
                  <option value="">Any faculty</option>
                  {faculties.map((f) => <option key={f}>{f}</option>)}
                </select>
              </label>
              <div className="flex flex-col gap-2 text-sm font-semibold">Bedtime
                <Seg name="sleep" value={sleep} options={[["any", "Any"], ["early", "Early"], ["late", "Late"], ["flexible", "Flexible"]]} />
              </div>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Their budget up to (฿ / month)
                <input type="number" name="budget" min={0} step={100} defaultValue={budget || ""} placeholder="e.g. 3500" className={field} />
              </label>
              <button className="fd-btn h-11 rounded-[3px] bg-ink-900 font-semibold text-white">Apply</button>
              <Link href="/roommates" className="text-center text-sm text-brand-700 underline underline-offset-2">Clear filters</Link>
              <p className="text-xs text-ink-600">No match scores. You decide who fits by reading their profile.</p>
            </FilterForm>

            <div className="flex flex-col gap-4">
              {sp.posted === "1" && <p role="status" className="rounded-2xl bg-ok-50 p-4 text-sm text-ok-700">Your profile is posted.</p>}
              {mine.map((m) => (
                <form key={m.id} action={closeRoommatePost} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink-50 p-4 text-sm">
                  <input type="hidden" name="id" value={m.id} />
                  <span>Your post <b>{m.display_name}</b> is live.</span>
                  <SubmitButton pendingText="Closing…" className="fd-btn h-9 rounded-[3px] bg-white px-4 font-semibold ring-1 ring-ink-300">Found one · close post</SubmitButton>
                </form>
              ))}
              <p className="text-sm text-ink-600">
                {posts.length} {posts.length === 1 ? "post" : "posts"}
                {type === "has_room" ? " with a room" : type === "looking" ? " looking" : ""}
                {show !== "all" ? ` · ${show === "female" ? "women" : "men"} only` : ""}
                {faculty ? ` · ${faculty}` : ""}
                {sleep !== "any" ? ` · ${SLEEP[sleep].toLowerCase()}` : ""}
                {budget ? ` · budget up to ${baht(budget)}` : ""}
              </p>
              {posts.length === 0 && <p className="rounded-2xl bg-ink-50 p-6 text-ink-700">No posts match these filters.</p>}
              <div className="fd-stagger grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
                {posts.map((p) => {
                  const req = outByPost.get(p.id);
                  const room = p.kind === "has_room";
                  return (
                    <article key={p.id} id={`p-${p.id.slice(0, 8)}`} className={`scroll-mt-24 fd-lift flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ${room ? "ring-brand-200" : "ring-ink-200"}`}>
                      <div className="flex items-start gap-3">
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-800">{p.display_name.slice(0, 1).toUpperCase()}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <b className="truncate text-lg">{p.display_name}</b>
                            <b className="shrink-0 whitespace-nowrap">{room && p.room_rent ? <>{baht(Math.round(p.room_rent / 2))}<span className="text-xs font-normal text-ink-600"> / mo each</span></> : <>≤ {baht(p.budget_max)}<span className="text-xs font-normal text-ink-600"> / mo</span></>}</b>
                          </div>
                          <div className="flex items-baseline justify-between gap-3 text-sm text-ink-600">
                            <span className="truncate" title={p.faculty ?? "KMITL"}>{p.faculty ?? "KMITL"}</span>
                            <span className="shrink-0 whitespace-nowrap">{p.year ? `Year ${p.year}` : ""}</span>
                          </div>
                        </div>
                      </div>
                      {room && (
                        <Link href={p.dorm_id ? `/dorms/${p.dorm_id}` : "#"} className="flex flex-col gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 hover:bg-brand-100">
                          <span className="flex min-w-0 items-center gap-2"><Icon name="home" size={16} className="shrink-0" /><span className="min-w-0 truncate"><b>Has a room</b> at {p.dorm_name ?? "a verified dorm"}</span></span>
                          {p.room_rent ? (
                            <span className="flex overflow-hidden rounded-lg text-xs font-semibold" aria-label={`${baht(p.room_rent)} a month, split into two halves of ${baht(Math.round(p.room_rent / 2))}`}>
                              <span className="fd-split-a flex-1 bg-brand-600 px-2 py-1.5 text-white">{p.display_name} · {baht(Math.round(p.room_rent / 2))}</span>
                              <span className="fd-split-b flex-1 border-l-2 border-dashed border-white bg-white px-2 py-1.5 text-brand-700 ring-1 ring-inset ring-brand-200">You · {baht(Math.round(p.room_rent / 2))}</span>
                            </span>
                          ) : null}
                        </Link>
                      )}
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <Badge small>{room ? "Verified tenant" : "Verified student"}</Badge>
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
                      <div className="mt-auto">
                        {p.mine ? (
                          <p className="rounded-2xl bg-ink-50 p-3 text-sm text-ink-600">This is your post.</p>
                        ) : req?.status === "accepted" ? (
                          <Link href={`/roommates/chat/${req.id}`} className="fd-btn flex h-11 items-center justify-center gap-2 rounded-[3px] bg-ok-600 text-sm font-semibold text-white"><Icon name="chat" size={16} />Connected · open chat</Link>
                        ) : req?.status === "pending" ? (
                          <p className="fd-btn flex h-11 items-center justify-center gap-2 rounded-[3px] bg-ink-50 text-sm font-semibold text-ink-600"><Icon name="dot" size={14} />Request sent · waiting for {p.display_name}</p>
                        ) : req?.status === "declined" ? (
                          <p className="flex h-11 items-center justify-center rounded-[3px] bg-ink-50 text-sm text-ink-600">Not available</p>
                        ) : user.studentVerified ? (
                          <form action={askToConnect} className="flex flex-col gap-2">
                            <input type="hidden" name="post_id" value={p.id} />
                            <CleanText as="input" name="message" maxLength={300} placeholder={`Say hi to ${p.display_name} (optional)`} aria-label={`Message to ${p.display_name}`} className="h-11 rounded-xl border border-ink-300 px-3 text-sm" />
                            <SubmitButton pendingText="Sending…" className="fd-btn h-11 rounded-[3px] bg-brand-600 text-sm font-semibold text-white hover:bg-brand-700">Ask to connect</SubmitButton>
                          </form>
                        ) : (
                          <p className="rounded-2xl bg-ink-50 p-3 text-sm text-ink-600">Verify as a student to connect</p>
                        )}
                      </div>
                      {!p.mine && <ReportButton kind="roommate_post" target={p.id} back={`/roommates#p-${p.id.slice(0, 8)}`} label="Report post" />}
                    </article>
                  );
                })}
              </div>

              <section id="post" className="mt-6 scroll-mt-6 rounded-3xl p-6 ring-1 ring-ink-200">
                <h2 className="text-xl font-bold">Post my profile</h2>
                {err && sp.error !== "ask" && sp.error !== "rude_ask" && <p className="mt-3 rounded-xl bg-alert-50 p-3 text-sm text-alert-700">{err}</p>}
                {!user.studentVerified ? (
                  <div className="mt-3 rounded-2xl bg-check-50 p-4 text-sm text-check-700">
                    <b>Who can post:</b> verified students only. Log in with your @kmitl.ac.th email, or verify your stay at a dorm in <Link href="/account" className="underline">Your account</Link>.
                  </div>
                ) : (
                  <form action={createRoommatePost} className="group mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2 text-sm font-semibold sm:col-span-2">I am
                      <Seg name="kind" id="kind" value="looking" options={[["looking", "Looking for a room and roommate"], ["has_room", tenantDorms.length ? "I have a room to share" : "I have a room (verify your stay first)", !tenantDorms.length]]} />
                    </div>
                    <div className="hidden gap-4 rounded-2xl bg-brand-50 p-4 group-has-[#kind_has_room:checked]:grid sm:col-span-2 sm:grid-cols-2">
                      <label className="flex flex-col gap-1.5 text-sm font-semibold">Dorm (your verified stay)
                        <select name="dorm_id" className={field} defaultValue={tenantDorms[0]?.id ?? ""}>
                          {tenantDorms.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </label>
                      <label className="flex flex-col gap-1.5 text-sm font-semibold">Room rent per month (฿, whole room)
                        <input type="number" name="room_rent" min={500} step={100} placeholder="e.g. 4800" className={field} />
                      </label>
                      <p className="text-xs font-normal text-ink-600 sm:col-span-2">Students see the half each of you would pay.</p>
                    </div>
                    <label className="flex flex-col gap-1.5 text-sm font-semibold">Nickname
                      <CleanText as="input" name="display_name" required maxLength={30} defaultValue={user.name.split(" ")[0]} className={field} />
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm font-semibold">LINE ID (shared only after you both accept)
                      <input name="contact" required maxLength={40} className={field} />
                    </label>
                    <div className="flex flex-col gap-2 text-sm font-semibold">Gender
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
                      <CleanText name="about" rows={3} maxLength={400} className="rounded-xl border border-ink-300 p-3 font-normal" placeholder="Habits, what you are looking for" />
                    </label>
                    <SubmitButton pendingText="Posting…" className="fd-btn h-12 rounded-[3px] bg-brand-600 font-semibold text-white hover:bg-brand-700 sm:w-fit sm:px-10">Post</SubmitButton>
                  </form>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
    </>
  );
}
