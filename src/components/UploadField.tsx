"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icon";

// Uploads the chosen file straight to Supabase Storage, into a folder named with
// the user's id (the storage rules only allow that folder), then puts the file's
// path in a hidden input so the form can send it.
export function UploadField({
  bucket,
  name,
  label,
  hint,
  accept = "image/*,application/pdf",
}: {
  bucket: "proofs" | "dorm-photos";
  name: string;
  label: string;
  hint?: string;
  accept?: string;
}) {
  const [path, setPath] = useState("");
  const [state, setState] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setState("error");
      setMsg("File is over 10 MB. Try a smaller photo.");
      return;
    }
    setState("uploading");
    setMsg(file.name);
    try {
      const sb = createClient();
      const { data: auth } = await sb.auth.getUser();
      if (!auth.user) throw new Error("Log in first");
      const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
      const p = `${auth.user.id}/${Date.now()}.${ext}`;
      const { error } = await sb.storage.from(bucket).upload(p, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      setPath(p);
      setState("done");
    } catch (err) {
      setState("error");
      setMsg(err instanceof Error ? err.message : "Upload failed");
    }
  }

  return (
    <div className="flex flex-col gap-1.5 text-sm font-semibold">
      <span>{label}</span>
      <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-3 font-normal ${state === "done" ? "border-ok-600 bg-ok-50" : state === "error" ? "border-alert-600 bg-alert-50" : "border-ink-300 hover:bg-ink-50"}`}>
        <Icon name={state === "done" ? "check" : "flag"} size={18} className={state === "done" ? "text-ok-700" : "text-ink-500"} />
        <span className="min-w-0 flex-1 truncate">
          {state === "idle" && "Choose a photo or PDF"}
          {state === "uploading" && `Uploading ${msg}…`}
          {state === "done" && `Uploaded · ${msg}`}
          {state === "error" && msg}
        </span>
        <span className="shrink-0 font-semibold text-brand-700">{state === "done" ? "Change" : "Browse"}</span>
        <input type="file" accept={accept} onChange={onFile} className="sr-only" />
      </label>
      <input type="hidden" name={name} value={path} />
      {hint && <span className="text-xs font-normal text-ink-600">{hint}</span>}
    </div>
  );
}
