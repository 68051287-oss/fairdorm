"use client";
import Form from "next/form";
import { useRef } from "react";

// Filters apply as soon as you change them: taps on options right away,
// typed numbers after a short pause. The button still works too.
export function FilterForm({ action, className, children, id }: { action: string; className?: string; children: React.ReactNode; id?: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function onChange(e: React.FormEvent<HTMLFormElement>) {
    const el = e.target as HTMLInputElement;
    if (timer.current) clearTimeout(timer.current);
    const typed = el.type === "number" || el.type === "text" || el.type === "search";
    timer.current = setTimeout(() => ref.current?.requestSubmit(), typed ? 700 : 0);
  }

  return (
    <Form ref={ref} id={id} action={action} onChange={onChange} className={className}>
      {children}
    </Form>
  );
}
