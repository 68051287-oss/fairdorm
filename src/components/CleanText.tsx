"use client";
import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { isRude } from "@/lib/moderation";
import { useT } from "@/lib/i18n/client";

const MSG = "Please remove the swear words before posting.";

// A text box that warns as soon as a swear word is typed and stops the form from being sent.
// The server checks again, so this is only for a friendly, early message.
export function CleanText(
  props:
    | ({ as?: "textarea"; enterToSend?: boolean } & TextareaHTMLAttributes<HTMLTextAreaElement>)
    | ({ as: "input"; enterToSend?: never } & InputHTMLAttributes<HTMLInputElement>)
) {
  const [bad, setBad] = useState(false);
  const t = useT();
  const id = useId();
  const check = (el: HTMLInputElement | HTMLTextAreaElement) => {
    const rude = isRude(el.value);
    el.setCustomValidity(rude ? t(MSG) : "");
    setBad(rude);
  };
  const { as, className, enterToSend, ...rest } = props as { as?: string; className?: string; enterToSend?: boolean } & Record<string, unknown>;
  // Chat: Enter sends, Shift+Enter starts a new line. Not while typing with an input method
  // that is still composing a character, and not on phones, where Enter is the new-line key.
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!enterToSend || e.key !== "Enter" || e.shiftKey || e.altKey || e.nativeEvent.isComposing) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    e.preventDefault();
    if (!e.currentTarget.value.trim()) return;
    e.currentTarget.form?.requestSubmit();
  };
  const cls = `${className ?? ""} ${bad ? "border-alert-600 ring-2 ring-alert-600/30" : ""}`;
  const common = { ...rest, className: cls, "aria-invalid": bad || undefined, "aria-describedby": bad ? id : undefined };
  return (
    <>
      {as === "input" ? (
        <input {...(common as InputHTMLAttributes<HTMLInputElement>)} onInput={(e) => check(e.currentTarget)} />
      ) : (
        <textarea {...(common as TextareaHTMLAttributes<HTMLTextAreaElement>)} onInput={(e) => check(e.currentTarget)} onKeyDown={onKeyDown} />
      )}
      {bad && <span id={id} className="text-xs font-semibold text-alert-700">{t(MSG)}</span>}
    </>
  );
}
