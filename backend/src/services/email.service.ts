import { codeMessage } from './email-template.js';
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
  const link = env.publicOrigin ? `${env.publicOrigin}/auth/verify?token=${encodeURIComponent(linkToken)}` : undefined;
  await sendEmail({ from: env.emailFrom, to, subject: 'Verify your ThreadTile email',
    ...codeMessage('Verify your email', 'Enter this code in ThreadTile to verify your email address.', otp, 10, link) });
}

export async function sendPasswordResetEmail(to: string, code: string): Promise<void> {
  await sendEmail({ from: env.emailFrom, to, subject: 'Your ThreadTile password reset code',
    ...codeMessage('Reset your password', 'Enter this code in ThreadTile to reset your password.', code) });
}

export async function sendPasswordChangeCode(to: string, code: string): Promise<void> {
  await sendEmail({ from: env.emailFrom, to, subject: 'Your ThreadTile password change code',
    ...codeMessage('Confirm your password change', 'Enter this code in ThreadTile to change your password.', code) });
}
