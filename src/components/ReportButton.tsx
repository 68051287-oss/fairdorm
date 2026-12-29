import { reportContent } from "@/app/report/actions";
import { REPORT_REASONS, type ReportKind, type ReportReason } from "@/lib/moderation";
import { SubmitButton } from "./SubmitButton";
import { Icon } from "./Icon";
import { t } from "@/lib/i18n";

const REASONS_FOR: Record<ReportKind, ReportReason[]> = {
  review: ["rude", "sexual", "harassment", "personal_info", "spam", "other"],
  reply: ["rude", "harassment", "personal_info", "spam", "other"],
  dorm_photo: ["sexual", "personal_info", "spam", "other"],
  roommate_post: ["rude", "sexual", "harassment", "personal_info", "spam", "other"],
  message: ["harassment", "sexual", "rude", "spam", "other"],
};

const WHAT_HAPPENS: Record<ReportKind, string> = {
  review: "It's hidden once 3 people report it, until an admin checks. Bad ratings alone are not a reason.",
  reply: "It's hidden once 3 people report it, until an admin checks.",
  dorm_photo: "A photo reported as sexual or nude is hidden right away until an admin checks.",
  roommate_post: "It's hidden once 3 people report it, until an admin checks.",
  message: "The message is hidden right away, and an admin checks it. You can also stop replying.",
};

// A small "Report" link that opens a form in place. Works without JavaScript.
export function ReportButton({
  kind,
  target,
  back,
  photos,
  label = "Report",
  align = "end",
  tone = "light",
}: {
  kind: ReportKind;
  target: string;
  back: string;
  photos?: string[];
  label?: string;
  align?: "start" | "end";
  tone?: "light" | "dark";
}) {
  const reasons = REASONS_FOR[kind];
  const id = `${kind}-${target.slice(0, 8)}`;
  return (
    <details className={`fd-report group open:self-stretch ${align === "end" ? "self-end text-right" : "self-start"}`}>
      <summary
        className={`inline-flex cursor-pointer list-none items-center gap-1.5 rounded-[3px] px-2 py-1 text-xs font-semibold underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden ${
          tone === "dark" ? "text-white/80 hover:text-white" : "text-ink-500 hover:text-alert-700"
        }`}
      >
        <Icon name="flag" size={14} />
        <span className="group-open:hidden">{t(label)}</span>
        <span className="hidden group-open:inline">{t("Cancel")}</span>
      </summary>
      <form action={reportContent} className={`fd-report-panel mt-2 flex w-full max-w-[360px] flex-col ${align === "end" ? "ml-auto" : ""} gap-3 rounded-2xl bg-white p-4 text-left text-ink-900 shadow-lg ring-1 ring-ink-200`}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="target" value={target} />
        <input type="hidden" name="back" value={back} />
        {photos && photos.length > 0 && (
          <fieldset>
            <legend className="text-sm font-bold">{t("Which photo?")}</legend>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {photos.map((u, i) => (
                <label key={u} className="relative cursor-pointer">
                  <input type="radio" name="photo" value={u} required defaultChecked={photos.length === 1} className="peer sr-only" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt={t("Photo {0}", i + 1)} className="aspect-square w-full rounded-lg object-cover opacity-80 ring-2 ring-transparent peer-checked:opacity-100 peer-checked:ring-alert-700 peer-focus-visible:ring-brand-600" />
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend className="text-sm font-bold">{t("What's wrong?")}</legend>
          <div className="mt-2 flex flex-col gap-1">
            {reasons.map((r) => (
              <label key={r} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-ink-50 has-[:checked]:bg-alert-50 has-[:checked]:font-semibold">
                <input type="radio" name="reason" value={r} required className="size-4 accent-alert-700" id={`${id}-${r}`} />
                {t(REPORT_REASONS[r])}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1 text-sm font-bold">
          <span>{t("Details")} <span className="font-normal text-ink-500">{t("· optional")}</span></span>
          <textarea name="note" maxLength={300} rows={2} className="rounded-xl border border-ink-300 p-2.5 text-sm font-normal" placeholder={t("What should the admin look at?")} />
        </label>
        <p className="text-xs text-ink-600">{t(WHAT_HAPPENS[kind])}  {t("Your name is never shown to the person you report.")}</p>
        <SubmitButton pendingText={t("Sending…")} className="fd-btn h-10 rounded-[3px] bg-alert-700 text-sm font-semibold text-white hover:bg-alert-600">{t("Send report")}</SubmitButton>
      </form>
    </details>
  );
}

const NOTICE: Record<string, { text: string; tone: "ok" | "info" | "warn" }> = {
  sent: { text: "Thanks. Your report was sent, and an admin will check it.", tone: "ok" },
  hidden: { text: "Thanks. It's hidden now while an admin checks it.", tone: "ok" },
  demo: { text: "Demo mode: reports are saved once the database is connected.", tone: "warn" },
  reason: { text: "Choose what's wrong, then send the report.", tone: "warn" },
  photo: { text: "Choose which photo you're reporting.", tone: "warn" },
  error: { text: "We couldn't send that report. You may have reported it already, or it was already removed.", tone: "warn" },
};

export function ReportNotice({ value }: { value: unknown }) {
  const n = typeof value === "string" ? NOTICE[value] : null;
  if (!n) return null;
  const cls = n.tone === "ok" ? "bg-ok-50 text-ok-700 ring-ok-600" : n.tone === "warn" ? "bg-check-50 text-check-700 ring-check-500" : "bg-info-50 text-info-700 ring-info-600";
  return (
    <p role="status" className={`fixed bottom-4 left-1/2 z-50 flex w-[min(100vw-2rem,520px)] -translate-x-1/2 items-center gap-2 rounded-2xl p-4 text-sm font-semibold shadow-lg ring-1 ${cls} fd-toast`}>
      <Icon name={n.tone === "ok" ? "check" : "info"} size={18} className="shrink-0" />
      {t(n.text)}
    </p>
  );
}
