import crypto from "crypto";
import { db } from "@/lib/db";

function getOtpSecret(): string {
  return process.env.JWT_SECRET || "strongmate-otp-secret-key-2026";
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(email: string, purpose: string, otp: string): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`${email.trim().toLowerCase()}:${purpose}:${otp.trim()}`)
    .digest("hex");
}

export async function verifyEmailOtp(
  email: string,
  purpose: "REGISTER" | "RESET_PASSWORD",
  otp: string
): Promise<{ valid: boolean; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otp.trim();

  if (!/^\d{6}$/.test(cleanOtp)) {
    return { valid: false, error: "Please enter a valid 6-digit OTP code." };
  }

  const record = await db.emailOtp.findFirst({
    where: {
      email: cleanEmail,
      purpose,
      used: false,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    return { valid: false, error: "OTP not found or already used. Please request a new OTP." };
  }

  if (new Date() > record.expiresAt) {
    return { valid: false, error: "OTP has expired. Please request a new OTP." };
  }

  if (record.attempts >= 5) {
    return { valid: false, error: "Too many invalid OTP attempts. Please request a new OTP." };
  }

  const expectedHash = hashOtp(cleanEmail, purpose, cleanOtp);
  const actualBuf = Buffer.from(record.otpHash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");

  const isMatch =
    actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);

  if (!isMatch) {
    await db.emailOtp.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    return { valid: false, error: "Incorrect OTP code. Please check your email and try again." };
  }

  // Mark matching OTP and any older OTPs for this email+purpose as used
  await db.emailOtp.updateMany({
    where: {
      email: cleanEmail,
      purpose,
      used: false,
    },
    data: { used: true },
  });

  return { valid: true };
}
