import { resend } from "../config/resend.js";
import { env } from "../config/env.js";

import { AppError } from "../utils/appError.js";

async function sendEmail(message: Parameters<typeof resend.emails.send>[0]) {
  const { error } = await resend.emails.send(message);
  if (error) {
    console.error("Resend rejected authentication email");
    throw new AppError("Email could not be sent. Please try again later.", 503);
  }
}

type EmailPayload = {
  to: string;
  linkToken: string;
};

type VerificationEmailPayload = EmailPayload & {
  otp: string;
};

export async function sendVerificationEmail({
  to,
  otp,
  linkToken,
}: VerificationEmailPayload): Promise<void> {
  const link = `${env.appScheme}://verify-email?token=${linkToken}`;
  await sendEmail({
    from: env.emailFrom,
    to,
    subject: "Verify your email — ThreadTile",
    html: `
      <div style="font-family: sans-serif; background:#0B0E13; color:#F0F5FF; padding:32px;">
        <h2 style="color:#F0F5FF;">Verify your email</h2>
        <p style="color:#B3BCC9;">Enter this code in the app:</p>
        <p style="font-size:32px; letter-spacing:8px; font-weight:700;">${otp}</p>
        <p style="color:#B3BCC9;">Or tap the button below:</p>
        <a href="${link}" style="display:inline-block; background:#84B8FF; color:#152238; padding:12px 24px; border-radius:10px; text-decoration:none;">Verify Email</a>
        <p style="color:#909CAB; font-size:12px;">This code expires in 10 minutes.</p>
      </div>
    `,
  });

}

export async function sendPasswordResetEmail(to: string, code: string): Promise<void> {
  await sendEmail({
    from: env.emailFrom, to, subject: "Your ThreadTile password reset code",
    text: `Enter ${code} in ThreadTile to reset your password. The code expires in 10 minutes. If you did not request this, ignore this email.`,
  });
}

export async function sendPasswordChangeCode(to: string, code: string): Promise<void> {
  await sendEmail({
    from: env.emailFrom, to, subject: 'Your ThreadTile password change code',
    text: `Enter ${code} in ThreadTile to change your password. This code expires in 10 minutes.`,
  });
}
