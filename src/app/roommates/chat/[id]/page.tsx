import Link from "next/link";
import { CleanText } from "@/components/CleanText";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, demoMode } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { SubmitButton } from "@/components/SubmitButton";
import { Icon } from "@/components/Icon";
import { endChat, sendMessage } from "../../actions";
import { ReportButton, ReportNotice } from "@/components/ReportButton";
import { RUDE_MESSAGE } from "@/lib/moderation";
import { initLang, t } from "@/lib/i18n";

type Conn = { id: string; status: string; other_name: string; other_faculty: string | null; other_year: number | null; other_contact: string | null };
type Msg = { id: string; sender: string | null; body: string; created_at: string; hidden?: boolean };

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });

export default async function ChatPage({ params, searchParams }: PageProps<"/roommates/chat/[id]">) {
  await initLang();
  const { id } = await params;
  const sp = await searchParams;
  const draft = typeof sp.draft === "string" ? sp.draft : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await getCurrentUser();
  if (!user) {
    if (demoMode) notFound();
    redirect(`/login?next=/roommates/chat/${id}`);
  }
  const sb = await createClient();
  const [{ data: cs }, { data: ms }] = await Promise.all([
    sb.rpc("my_roommate_connections"),
    sb.from("roommate_messages").select("*").eq("request_id", id).order("created_at"),
  ]);
  const conn = ((Array.isArray(cs) ? cs : []) as Conn[]).find((c) => c.id === id);
  if (!conn) notFound();
  const messages = (ms ?? []) as Msg[];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
      <ReportNotice value={sp.report} />
      <Link href="/roommates#connections" className="text-sm font-semibold text-brand-700 underline underline-offset-2">{t("← Roommates")}</Link>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 ring-1 ring-ink-200">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-800">{conn.other_name.slice(0, 1).toUpperCase()}</span>
          <div>
            <h1 className="text-xl font-bold">{conn.other_name}</h1>
            <p className="text-sm text-ink-600">{conn.other_faculty ?? t("KMITL")}{conn.other_year ? t(" · Year {0}", conn.other_year) : ""}</p>
          </div>
        </div>
        {conn.status === "accepted" && (
          <div className="flex flex-wrap items-center gap-2">
            {conn.other_contact && <p className="flex items-center gap-2 rounded-[3px] bg-ok-50 px-4 py-2 text-sm text-ok-700"><Icon name="chat" size={16} />{t("LINE:")} <b>{conn.other_contact}</b></p>}
            <details className="group relative">
              <summary className="fd-btn flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-[3px] px-3 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 hover:text-alert-700 hover:ring-alert-600 [&::-webkit-details-marker]:hidden"><Icon name="x" size={14} />{t("End chat")}</summary>
              <form action={endChat} className="fd-report-panel absolute right-0 z-20 mt-2 flex w-72 flex-col gap-3 rounded-2xl bg-white p-4 text-sm shadow-lg ring-1 ring-ink-200">
                <input type="hidden" name="id" value={id} />
                <p>{t("End this chat with")} <b>{conn.other_name}</b>{t("? You both lose the chat and each other’s LINE ID. Either of you can ask to connect again later.")}</p>
                <SubmitButton pendingText={t("Ending…")} className="fd-btn h-10 rounded-[3px] bg-alert-700 font-semibold text-white hover:bg-alert-600">{t("End chat")}</SubmitButton>
              </form>
            </details>
          </div>
        )}
      </div>

      {conn.status !== "accepted" ? (
        <p className="rounded-2xl bg-ink-50 p-6 text-ink-700">
          {conn.status === "pending"
            ? t("Waiting for {0} to accept. You can chat once both of you accept.", conn.other_name)
            : conn.status === "closed"
              ? t("This chat was ended. You can ask to connect again from the roommate board.")
              : t("This request was declined.")}
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-3xl bg-ink-50 p-4 sm:p-6" aria-live="polite">
            {messages.length === 0 && <p className="text-center text-sm text-ink-600">{t("You’re connected. Say hi and ask about the room.")}</p>}
            {messages.map((m) => {
              const mine = m.sender === user.id;
              return (
                <div key={m.id} id={`m-${m.id.slice(0, 8)}`} className={`flex scroll-mt-24 flex-col ${mine ? "items-end" : "items-start"}`}>
                  {m.hidden ? (
                    <p className="max-w-[85%] rounded-2xl border border-dashed border-ink-300 px-4 py-3 text-sm italic text-ink-500">{t("This message was reported and is hidden while an admin checks it.")}</p>
                  ) : (
                    <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md bg-white text-ink-900 ring-1 ring-ink-200"}`}>{m.body}</p>
                  )}
                  <span className="mt-1 text-xs text-ink-500">{mine ? t("You") : conn.other_name} · {time(m.created_at)}</span>
                  {!mine && !m.hidden && <ReportButton kind="message" target={m.id} back={`/roommates/chat/${id}#m-${m.id.slice(0, 8)}`} align="start" />}
                </div>
              );
            })}
            <span id="end" />
          </div>
          {sp.error === "rude" && <p role="alert" className="rounded-xl bg-alert-50 p-3 text-sm text-alert-700">{t(RUDE_MESSAGE)}</p>}
          <form id="send" action={sendMessage} className="flex scroll-mt-24 flex-col gap-2 sm:flex-row sm:items-end">
            <input type="hidden" name="id" value={id} />
            <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">{t("Message")}
              <CleanText enterToSend autoFocus name="body" required maxLength={1000} rows={2} defaultValue={draft} className="rounded-xl border border-ink-300 p-3 font-normal" placeholder={t("e.g. Can I see the room on Saturday?")} />
            </label>
            <SubmitButton pendingText={t("Sending…")} className="fd-btn h-12 rounded-[3px] bg-brand-600 px-8 font-semibold text-white hover:bg-brand-700">{t("Send")}</SubmitButton>
          </form>
          <p className="-mt-3 hidden text-xs text-ink-500 [@media(pointer:fine)]:block">{t("Press Enter to send · Shift + Enter for a new line")}</p>
          <p className="text-xs text-ink-600">{t("Meet in a public place first. Never send money before seeing the room. Use Report under a message if anything makes you feel unsafe.")}</p>
        </>
      )}
    </div>
  );
}
