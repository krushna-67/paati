import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revokeSession, sessionCookieOptions } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const cookieStore = await cookies();
  await revokeSession(cookieStore.get(sessionCookieOptions().name)?.value);
  const response = NextResponse.json({ ok: true });
  response.cookies.set({ ...sessionCookieOptions(0), value: "" });
  return response;
}
