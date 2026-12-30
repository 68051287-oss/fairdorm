import { NextResponse, type NextRequest } from "next/server";
import { afterLoginPath, safeNext } from "@/lib/afterLogin";

// After typing the code from the email on the login page
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  return NextResponse.redirect(`${origin}${await afterLoginPath(safeNext(searchParams.get("next")))}`);
}
