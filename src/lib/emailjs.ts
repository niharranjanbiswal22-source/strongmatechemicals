import emailjs from "@emailjs/browser";

interface SendOtpEmailParams {
  toEmail: string;
  toName: string;
  otpCode: string;
  purpose: "REGISTER" | "RESET_PASSWORD";
}

export async function sendOtpWithEmailJS({
  toEmail,
  toName,
  otpCode,
  purpose,
}: SendOtpEmailParams): Promise<void> {
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    throw new Error(
      "EmailJS keys not configured. Please add NEXT_PUBLIC_EMAILJS_SERVICE_ID, NEXT_PUBLIC_EMAILJS_TEMPLATE_ID, and NEXT_PUBLIC_EMAILJS_PUBLIC_KEY to .env and restart the server."
    );
  }

  const purposeText =
    purpose === "REGISTER"
      ? "Email Verification for Candidate Registration"
      : "Password Reset Verification";

  await emailjs.send(
    serviceId,
    templateId,
    {
      email: toEmail,
      to_email: toEmail,
      user_email: toEmail,
      to_name: toName || "Candidate",
      passcode: otpCode,
      otp_code: otpCode,
      otp: otpCode,
      purpose: purposeText,
      time: "10 minutes",
      company_name: "Strongmate Chemicals Pvt. Ltd.",
    },
    { publicKey }
  );
}
