"use client";
import { useT } from "@/lib/i18n/client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icon";

type Item = { key: string; name: string; preview: string | null; path: string | null; state: "uploading" | "done" | "error"; error?: string };

// Uploads each chosen file straight to Supabase Storage, into a folder named with
// the user's id (the storage rules only allow that folder). Shows a preview of each
// file with an × to take it out, and puts every uploaded path in a hidden input.
export function UploadField({
  bucket,
  name,
  label,
  hint,
  accept = "image/*,application/pdf",
  max = 5,
}: {
  bucket: "proofs" | "dorm-photos";
  name: string;
  label: string;
  hint?: string;
  accept?: string;
  max?: number;
}) {
  const t = useT();
  const [items, setItems] = useState<Item[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const update = (key: string, patch: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  async function upload(file: File, key: string) {
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error("Over 10 MB");
      const sb = createClient();
      const { data: auth } = await sb.auth.getUser();
      if (!auth.user) throw new Error("Log in first");
      const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
      const path = `${auth.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      update(key, { path, state: "done" });
    } catch (err) {
      update(key, { state: "error", error: err instanceof Error ? err.message : "Upload failed" });
    }
  }

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, Math.max(0, max - items.length));
    e.target.value = "";
    const added: Item[] = files.map((f) => {
      const preview = f.type.startsWith("image/") ? URL.createObjectURL(f) : null;
      if (preview) urls.current.push(preview);
      return { key: `${Date.now()}-${f.name}-${Math.random()}`, name: f.name, preview, path: null, state: "uploading" };
    });
    setItems((xs) => [...xs, ...added]);
    files.forEach((f, i) => upload(f, added[i].key));
  }

  async function remove(item: Item) {
    setItems((xs) => xs.filter((x) => x.key !== item.key));
    // The file is left out of the form either way; also delete it from storage when allowed.
    if (item.path) await createClient().storage.from(bucket).remove([item.path]).catch(() => undefined);
  }

  const full = items.length >= max;
  const uploading = items.some((x) => x.state === "uploading");

  return (
    <div className="flex flex-col gap-2 text-sm font-semibold">
      <span>{label}</span>
      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {items.map((it) => (
            <li key={it.key} className={`relative overflow-hidden rounded-xl ring-1 ${it.state === "error" ? "ring-alert-600" : "ring-ink-200"}`}>
              {it.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.preview} alt={it.name} className="aspect-[4/3] w-full bg-ink-50 object-cover" />
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 bg-ink-50 p-2 text-center font-normal text-ink-600">
                  <Icon name="flag" size={22} />
                  <span className="w-full truncate text-xs">{it.name}</span>
                </div>
              )}
              <span className={`absolute inset-x-0 bottom-0 truncate px-2 py-1 text-xs font-semibold text-white ${it.state === "done" ? "bg-ok-700" : it.state === "error" ? "bg-alert-700" : "bg-ink-800"}`}>
                {it.state === "done" ? t("Uploaded") : it.state === "error" ? it.error : t("Uploading…")}
              </span>
              <button
                type="button"
                onClick={() => remove(it)}
                aria-label={t("Remove {0}", it.name)}
                title={t("Remove")}
                className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-white text-ink-900 shadow ring-1 ring-ink-200 hover:bg-alert-50 hover:text-alert-700"
              >
                <Icon name="x" size={16} />
              </button>
              {it.path && <input type="hidden" name={name} value={it.path} />}
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ink-300 px-4 py-3 font-normal hover:bg-ink-50">
          <Icon name="flag" size={18} className="text-ink-500" />
          <span className="min-w-0 flex-1">{items.length ? t("Add more (up to {0})", max) : t("Choose photos{0} (up to {1})", accept.includes("pdf") ? " or PDFs" : "", max)}</span>
          <span className="shrink-0 font-semibold text-brand-700">{t("Browse")}</span>
          <input type="file" accept={accept} multiple onChange={onFiles} className="sr-only" />
        </label>
      )}
      {uploading && (
        // stops the form from being sent before every file is up; the browser shows the title as the reason
        <input aria-hidden="true" tabIndex={-1} required value="" onChange={() => undefined} title={t("Wait until every file says Uploaded")} className="sr-only" />
      )}
      {hint && <span className="text-xs font-normal text-ink-600">{hint}</span>}
    </div>
  );
}
