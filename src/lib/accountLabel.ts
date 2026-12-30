import { t } from "./i18n";
import type { CurrentUser } from "./data";

type Label = { text: string; kind: "ok" | "info" | "amb" | "neu"; icon?: string; soft?: boolean };

// What kind of account this is, for the badge on the account page and the account menu.
// Approved roles come first; until then, what the person said they are.
export function accountLabel(user: NonNullable<CurrentUser>): Label {
  if (user.role === "admin") return { text: t("Admin"), kind: "info", icon: "shield" };
  if (user.role === "owner") return { text: t("Dorm owner"), kind: "info", icon: "home" };
  if (user.role === "tenant") return { text: t("Verified tenant"), kind: "ok" };
  if (user.studentVerified) return { text: t("Verified student"), kind: "ok" };
  if (user.accountType === "owner") return { text: t("Dorm owner · waiting for approval"), kind: "amb", soft: true, icon: "home" };
  if (user.accountType === "student") return { text: t("Student · not verified yet"), kind: "amb", soft: true };
  if (user.accountType === "other") return { text: t("General user"), kind: "neu", soft: true };
  return { text: t("Account type not chosen"), kind: "neu", soft: true };
}
