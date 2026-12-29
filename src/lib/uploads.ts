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
