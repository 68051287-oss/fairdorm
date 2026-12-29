"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

// A submit button that shows it was pressed: a spinner and "Saving…" on the
// button you clicked, and every button in the form is disabled until the save ends,
// so nothing gets sent twice.
export function SubmitButton({
  children,
  pendingText = "Saving…",
  className = "",
  name,
  value,
  disabled,
  title,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
  title?: string;
}) {
  const { pending } = useFormStatus();
  const [mine, setMine] = useState(false);
  useEffect(() => {
    if (!pending) setMine(false);
  }, [pending]);
  const busy = pending && mine;

  return (
    <button
      type="submit"
      name={name}
      value={value}
      title={title}
      disabled={disabled || pending}
      aria-busy={busy}
      style={busy ? { opacity: 1 } : undefined}
      onClick={() => setMine(true)}
      className={`inline-flex items-center justify-center gap-2 transition active:scale-95 disabled:cursor-wait ${pending && !busy ? "opacity-50" : ""} ${className}`}
    >
      {busy ? (
        <>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" className="animate-spin">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.3" />
            <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
