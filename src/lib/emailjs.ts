import emailjs from "@emailjs/browser";

export interface SendOtpEmailParams {
  toEmail: string;
  toName: string;
  otpCode: string;
  purpose: "REGISTER" | "RESET_PASSWORD";
}

/**
 * Sends a 6-digit OTP email using EmailJS (@emailjs/browser).
 * Throws a descriptive Error if any required NEXT_PUBLIC_EMAILJS_* variable is missing
 * or if EmailJS rejects the request.
 */
export async function sendOtpWithEmailJS({
  toEmail,
  toName,
  otpCode,
  purpose,
}: SendOtpEmailParams): Promise<void> {
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID?.trim();
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID?.trim();
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY?.trim();

  const missing: string[] = [];
  if (!serviceId) missing.push("NEXT_PUBLIC_EMAILJS_SERVICE_ID");
  if (!templateId) missing.push("NEXT_PUBLIC_EMAILJS_TEMPLATE_ID");
  if (!publicKey) missing.push("NEXT_PUBLIC_EMAILJS_PUBLIC_KEY");

  if (missing.length > 0) {
    throw new Error(
      `Missing EmailJS configuration: ${missing.join(", ")}. Please set them in .env.local and Vercel Environment Variables, then restart the server.`
    );
  }

  const purposeText =
    purpose === "REGISTER"
      ? "Email Verification for Candidate Registration"
      : "Password Reset Verification";

  try {
    await emailjs.send(
      serviceId!,
      templateId!,
      {
        email: toEmail,
        to_email: toEmail,
        user_email: toEmail,
        to_name: toName || "Candidate",
        name: toName || "Candidate",
        otp: otpCode,
        OTP: otpCode,
        otp_code: otpCode,
        passcode: otpCode,
        code: otpCode,
        verification_code: otpCode,
        pin: otpCode,
        message: otpCode,
        purpose: purposeText,
        time: "10 minutes",
        company_name: "Strongmate Chemicals Pvt. Ltd.",
      },
      { publicKey: publicKey! }
    );
  } catch (err: any) {
    const message =
      err?.text || err?.message || "Failed to deliver OTP email via EmailJS.";
    throw new Error(message);
  }
}
