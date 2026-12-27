import { NextResponse, type NextRequest } from "next/server";
import { createClient, hasSupabase } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (hasSupabase) await (await createClient()).auth.signOut();
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
