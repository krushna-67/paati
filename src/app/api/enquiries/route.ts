import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enquirySchema } from "@/lib/validate";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/csrf";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`enquiry:${ip}`, { limit: 5, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries submitted. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry input." },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.create({
      data: parsed.data,
      select: { id: true, createdAt: true }
    });

    return NextResponse.json(
      {
        enquiry,
        message: "Thank you for reaching out to पाटी. We have received your enquiry."
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Enquiry creation error:", err);
    return NextResponse.json({ error: "Unable to submit enquiry." }, { status: 500 });
  }
}
