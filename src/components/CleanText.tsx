"use client";
import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { isRude } from "@/lib/moderation";

const MSG = "Please remove the swear words before posting.";

// A text box that warns as soon as a swear word is typed and stops the form from being sent.
// The server checks again, so this is only for a friendly, early message.
export function CleanText(
  props: ({ as?: "textarea" } & TextareaHTMLAttributes<HTMLTextAreaElement>) | ({ as: "input" } & InputHTMLAttributes<HTMLInputElement>)
) {
  const [bad, setBad] = useState(false);
  const id = useId();
  const check = (el: HTMLInputElement | HTMLTextAreaElement) => {
    const rude = isRude(el.value);
    el.setCustomValidity(rude ? MSG : "");
    setBad(rude);
  };
  const { as, className, ...rest } = props as { as?: string; className?: string } & Record<string, unknown>;
  const cls = `${className ?? ""} ${bad ? "border-alert-600 ring-2 ring-alert-600/30" : ""}`;
  const common = { ...rest, className: cls, "aria-invalid": bad || undefined, "aria-describedby": bad ? id : undefined };
  return (
    <>
      {as === "input" ? (
        <input {...(common as InputHTMLAttributes<HTMLInputElement>)} onInput={(e) => check(e.currentTarget)} />
      ) : (
        <textarea {...(common as TextareaHTMLAttributes<HTMLTextAreaElement>)} onInput={(e) => check(e.currentTarget)} />
      )}
      {bad && <span id={id} className="text-xs font-semibold text-alert-700">{MSG}</span>}
    </>
  );
}
