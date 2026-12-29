import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { SubmitButton } from "@/components/SubmitButton";
import { Icon } from "@/components/Icon";
import { sendMessage } from "../../actions";

type Conn = { id: string; status: string; other_name: string; other_faculty: string | null; other_year: number | null; other_contact: string | null };
type Msg = { id: string; sender: string | null; body: string; created_at: string };

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });

export default async function ChatPage({ params }: PageProps<"/roommates/chat/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await getCurrentUser();
  if (!user) {
    if (demoMode) notFound();
    redirect(`/login?next=/roommates/chat/${id}`);
  }
  const sb = await createClient();
  const [{ data: cs }, { data: ms }] = await Promise.all([
    sb.rpc("my_roommate_connections"),
    sb.from("roommate_messages").select("id, sender, body, created_at").eq("request_id", id).order("created_at"),
  ]);
  const conn = ((Array.isArray(cs) ? cs : []) as Conn[]).find((c) => c.id === id);
  if (!conn) notFound();
  const messages = (ms ?? []) as Msg[];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
      <Link href="/roommates#connections" className="text-sm font-semibold text-brand-700 underline underline-offset-2">← Roommates</Link>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 ring-1 ring-ink-200">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-800">{conn.other_name.slice(0, 1).toUpperCase()}</span>
          <div>
            <h1 className="text-xl font-bold">{conn.other_name}</h1>
            <p className="text-sm text-ink-600">{conn.other_faculty ?? "KMITL"}{conn.other_year ? ` · Year ${conn.other_year}` : ""}</p>
          </div>
        </div>
        {conn.status === "accepted" && conn.other_contact && (
          <p role="status" className="flex items-center gap-2 rounded-full bg-ok-50 px-4 py-2 text-sm text-ok-700"><Icon name="chat" size={16} />LINE: <b>{conn.other_contact}</b></p>
        )}
      </div>

      {conn.status !== "accepted" ? (
        <p className="rounded-2xl bg-ink-50 p-6 text-ink-700">
          {conn.status === "pending" ? `Waiting for ${conn.other_name} to accept. You can chat once both of you accept.` : "This request was declined."}
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-3xl bg-ink-50 p-4 sm:p-6" aria-live="polite">
            {messages.length === 0 && <p className="text-center text-sm text-ink-600">You’re connected. Say hi and ask about the room.</p>}
            {messages.map((m) => {
              const mine = m.sender === user.id;
              return (
                <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                  <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md bg-white text-ink-900 ring-1 ring-ink-200"}`}>{m.body}</p>
                  <span className="mt-1 text-xs text-ink-500">{mine ? "You" : conn.other_name} · {time(m.created_at)}</span>
                </div>
              );
            })}
            <span id="end" />
          </div>
          <form action={sendMessage} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <input type="hidden" name="id" value={id} />
            <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">Message
              <textarea name="body" required maxLength={1000} rows={2} className="rounded-xl border border-ink-300 p-3 font-normal" placeholder="e.g. Can I see the room on Saturday?" />
            </label>
            <SubmitButton pendingText="Sending…" className="h-12 rounded-full bg-brand-600 px-8 font-semibold text-white hover:bg-brand-700">Send</SubmitButton>
          </form>
          <p className="text-xs text-ink-600">Meet in a public place first. Never send money before seeing the room. Report anything unsafe to an admin.</p>
        </>
      )}
    </div>
  );
}
