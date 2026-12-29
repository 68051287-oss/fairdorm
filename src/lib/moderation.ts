// Same swear-word list as fd_is_rude() in supabase/update-7.sql. The database blocks these too;
// checking here first lets us show a friendly message instead of a failed save.
const LATIN_ANY = /(fuck|\bshit(?!ake)|bitch|cunt|ashole|\bpusy|\bsluts?\b|whore|\bnig+a)/;
const LATIN_JOINED = /(fuck|cunt|bitch|whore)/;
const THAI = /(ควย|เหี้ย|เชี่ย|สัส|หี|เย็ด|แตด|ระยำ|ส้นตีน|อีดอก|ดอกทอง|ชาติหมา|ไอ้สัตว์|อีสัตว์|ไอ้ควาย)/;
const LEET: Record<string, string> = { "@": "a", $: "s", "0": "o", "1": "i", "!": "i" };

export function isRude(...texts: (string | null | undefined)[]): boolean {
  const t = texts.filter(Boolean).join(" ");
  if (!t) return false;
  const latin = t
    .toLowerCase()
    .replace(/[@$01!]/g, (c) => LEET[c])
    .replace(/[^a-z]+/g, " ")
    .replace(/([a-z])\1+/g, "$1");
  const thai = t
    .replace(/[^\u0E01-\u0E5B]/g, "")
    .replace(/(.)\1+/gu, "$1")
    .replace(/หีบ|สัสดี|เชี่ยว/g, "");
  return LATIN_ANY.test(latin) || LATIN_JOINED.test(latin.replace(/ /g, "")) || THAI.test(thai);
}

export const REPORT_REASONS = {
  rude: "Rude or offensive words",
  sexual: "Sexual or nude content",
  harassment: "Harassment or threats",
  personal_info: "Shares someone's personal data",
  spam: "Spam or a scam",
  other: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
export type ReportKind = "review" | "reply" | "dorm_photo" | "roommate_post" | "message";

export const RUDE_MESSAGE = "Please remove the swear words and try again. FairDorm doesn't allow rude or offensive language.";
