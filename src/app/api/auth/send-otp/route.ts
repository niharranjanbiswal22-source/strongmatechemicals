import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateSixDigitOtp, hashOtp } from "@/lib/otp";

export async function POST(req: NextRequest) {
  try {
    const { email, name, purpose } = await req.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Valid email address is required." }, { status: 400 });
    }

    if (purpose !== "REGISTER" && purpose !== "RESET_PASSWORD") {
      return NextResponse.json({ error: "Invalid OTP purpose." }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const existingUser = await db.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true, name: true, status: true },
    });

    if (purpose === "REGISTER" && existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please Sign In instead." },
        { status: 400 }
      );
    }

    if (purpose === "RESET_PASSWORD" && !existingUser) {
      return NextResponse.json(
        { error: "No registered account found with this email address." },
        { status: 404 }
      );
    }

    if (purpose === "RESET_PASSWORD" && existingUser?.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Account is suspended. Please contact administrator." },
        { status: 403 }
      );
    }

    // Prevent rapid OTP resend spam (30-second cooldown)
    const latestOtp = await db.emailOtp.findFirst({
      where: {
        email: cleanEmail,
        purpose,
        used: false,
      },
      orderBy: { createdAt: "desc" },
    });

    if (latestOtp) {
      const elapsedSeconds = (Date.now() - latestOtp.createdAt.getTime()) / 1000;
      if (elapsedSeconds < 30) {
        const waitSeconds = Math.ceil(30 - elapsedSeconds);
        return NextResponse.json(
          { error: `Please wait ${waitSeconds}s before requesting another OTP.` },
          { status: 429 }
        );
      }
    }

    // Invalidate previous unused OTPs for this email & purpose
    await db.emailOtp.updateMany({
      where: {
        email: cleanEmail,
        purpose,
        used: false,
      },
      data: { used: true },
    });

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp(cleanEmail, purpose, otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db.emailOtp.create({
      data: {
        email: cleanEmail,
        purpose,
        otpHash,
        expiresAt,
      },
    });

    const recipientName =
      (typeof name === "string" && name.trim()) ||
      existingUser?.name ||
      "Candidate";

    return NextResponse.json({
      success: true,
      otp,
      email: cleanEmail,
      recipientName,
      expiresInMinutes: 10,
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json({ error: "Failed to generate OTP. Please try again." }, { status: 500 });
  }
}
