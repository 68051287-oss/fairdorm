import "server-only";
import type { createClient } from "./supabase/server";

type SB = Awaited<ReturnType<typeof createClient>>;

// Only files inside the user's own folder are accepted (the storage rules enforce this too).
export const ownPath = (uid: string, path: string) => (path && path.startsWith(`${uid}/`) && !path.includes("..") ? path.slice(0, 200) : null);

// Public URL of a dorm photo the user uploaded, or null
export function photoUrlFrom(sb: SB, uid: string, path: string) {
  const p = ownPath(uid, path);
  return p ? sb.storage.from("dorm-photos").getPublicUrl(p).data.publicUrl : null;
}

// Every uploaded path a form sent for this field, own folder only, at most `max`
export function ownPaths(uid: string, values: FormDataEntryValue[], max = 5) {
  return values.map((v) => ownPath(uid, String(v))).filter((p): p is string => Boolean(p)).slice(0, max);
}

export function photoUrlsFrom(sb: SB, uid: string, values: FormDataEntryValue[], max = 8) {
  return ownPaths(uid, values, max).map((p) => sb.storage.from("dorm-photos").getPublicUrl(p).data.publicUrl);
}
