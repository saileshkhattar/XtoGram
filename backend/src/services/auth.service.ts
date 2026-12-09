import { OAuth2Client } from "google-auth-library";
import { type Types } from "mongoose";
import { User, type UserDocument } from "../models/User.js";
import {
  VerificationToken,
  type VerificationPurpose,
} from "../models/VerificationToken.js";
import {
  hashPassword,
  comparePassword,
  sha256,
  randomToken,
} from "../utils/hash.js";
import { generateOtp } from "../utils/otp.js";
import { issueTokenPair, revokeAllUserTokens } from "./token.service.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "./email.service.js";
import { AppError } from "../utils/appError.js";
import { env } from "../config/env.js";
import { type TokenMeta } from "./token.service.js";

const googleClient = new OAuth2Client(env.googleClientId);

type PublicUser = {
  id: Types.ObjectId;
  email: string;
  name: string;
  emailVerified: boolean;
  provider: 'password' | 'google';
};

type SignupInput = {
  email: string;
  password: string;
  name?: string;
};

type LoginInput = {
  email: string;
  password: string;
};

type GoogleLoginInput = {
  idToken: string;
};

type EmailInput = {
  email: string;
};

type VerifyEmailOtpInput = EmailInput & {
  otp: string;
};

type VerifyEmailLinkInput = {
  token: string;
};

type ResetPasswordInput = VerifyEmailOtpInput & {
  newPassword: string;
};

function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    provider: user.provider,
  };
}

async function createVerificationToken(
  userId: Types.ObjectId,
  purpose: VerificationPurpose,
  ttlMinutes: number,
): Promise<{ otp: string; linkTokenRaw: string }> {
  const otp = generateOtp();
  const linkTokenRaw = randomToken(24);

  await VerificationToken.deleteMany({ userId, purpose }); // clear any old pending ones first

  await VerificationToken.create({
    userId,
    purpose,
    otpHash: sha256(otp),
    linkTokenHash: sha256(linkTokenRaw),
    expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000),
  });

  return { otp, linkTokenRaw };
}

export async function signupUser(
  { email, password, name }: SignupInput,
  meta: TokenMeta,
): Promise<{ accessToken: string; refreshToken: string; user: PublicUser }> {
  const existing = await User.findOne({ email });
  if (existing)
    throw new AppError("An account with this email already exists", 409);

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    email,
    passwordHash,
    name,
    provider: "password",
  });

  const { otp, linkTokenRaw } = await createVerificationToken(
    user._id,
    "email_verify",
    10,
  );

  try {
    await sendVerificationEmail({ to: email, otp, linkToken: linkTokenRaw });
  } catch {
    throw new AppError("Account created, but the verification email could not be sent. Log in and choose Resend.", 503);
  }

  const tokens = await issueTokenPair(user._id, meta);
  return { ...tokens, user: toPublicUser(user) };
}

export async function loginUser(
  { email, password }: LoginInput,
  meta: TokenMeta,
): Promise<{ accessToken: string; refreshToken: string; user: PublicUser }> {
  const user = await User.findOne({ email });
  if (!user || user.provider !== "password" || !user.passwordHash) {
    throw new AppError("Invalid email or password", 401);
  }
  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) throw new AppError("Invalid email or password", 401);

  const tokens = await issueTokenPair(user._id, meta);
  return { ...tokens, user: toPublicUser(user) };
}

export async function loginWithGoogle(
  { idToken }: GoogleLoginInput,
  meta: TokenMeta,
): Promise<{ accessToken: string; refreshToken: string; user: PublicUser }> {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: env.googleClientId,
  }).catch(() => { throw new AppError("Google sign-in could not be verified. Check the configured Web client ID.", 401); });
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError("Invalid Google token", 401);
  }

  const email = payload.email.trim().toLowerCase();
  let user = await User.findOne({ googleId: payload.sub });
  if (!user) {
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.provider === "password") {
        if (!existing.emailVerified) throw new AppError("Sign in with your password and verify your email before using Google.", 409);
        if (!email.endsWith("@gmail.com") && !payload.hd) throw new AppError("Use your password for this email. Google cannot confirm current ownership of this mailbox.", 409);
      }
      user = await User.findOneAndUpdate(
        { _id: existing._id, $or: [{ googleId: { $exists: false } }, { googleId: payload.sub }] },
        { $set: { googleId: payload.sub } }, { new: true },
      );
      if (!user) throw new AppError("This account is linked to a different Google account.", 409);
    } else {
      user = await User.create({ email, googleId: payload.sub, name: payload.name || "", provider: "google", emailVerified: true });
    }
  }

  const tokens = await issueTokenPair(user._id, meta);
  return { ...tokens, user: toPublicUser(user) };
}

export async function verifyEmailWithOtp({
  email,
  otp,
}: VerifyEmailOtpInput): Promise<void> {
  const user = await User.findOne({ email });
  if (!user) throw new AppError("Invalid request", 400);

  const record = await VerificationToken.findOne({
    userId: user._id,
    purpose: "email_verify",
    used: false,
  });
  if (!record || record.expiresAt < new Date()) {
    throw new AppError("Code expired, please request a new one", 400);
  }
  if (record.attempts >= 5) {
    throw new AppError("Too many attempts, please request a new code", 429);
  }
  if (sha256(otp) !== record.otpHash) {
    record.attempts += 1;
    await record.save();
    throw new AppError("Incorrect code", 400);
  }

  user.emailVerified = true;
  await user.save();
  record.used = true;
  await record.save();
}

export async function verifyEmailWithLink({
  token,
}: VerifyEmailLinkInput): Promise<void> {
  const tokenHash = sha256(token);
  const record = await VerificationToken.findOne({
    linkTokenHash: tokenHash,
    purpose: "email_verify",
    used: false,
  });
  if (!record || record.expiresAt < new Date()) {
    throw new AppError("Link expired or invalid", 400);
  }

  const user = await User.findById(record.userId);
  if (!user) throw new AppError("Invalid request", 400);

  user.emailVerified = true;
  await user.save();
  record.used = true;
  await record.save();
}

export async function resendVerification({ email }: EmailInput): Promise<void> {
  const user = await User.findOne({ email });
  if (!user || user.emailVerified) return; // stay silent either way

  const { otp, linkTokenRaw } = await createVerificationToken(
    user._id,
    "email_verify",
    10,
  );
  await sendVerificationEmail({ to: email, otp, linkToken: linkTokenRaw });
}

export async function requestPasswordReset({ email }: EmailInput): Promise<void> {
  const user = await User.findOne({ email });
  // Always behave the same whether or not the user exists — prevents
  // email enumeration attacks.
  if (!user || user.provider !== "password") return;

  const code = generateOtp();
  const hash = await hashPassword(code);
  const issued = await User.updateOne({ _id: user._id, passwordHash: user.passwordHash }, {
    $set: { passwordResetCode: hash, passwordResetAttempts: 0,
      passwordResetExpires: new Date(Date.now() + 10 * 60_000) },
  });
  if (issued.matchedCount) await sendPasswordResetEmail(user.email, code);
}

export async function resetPassword({ email, otp, newPassword }: ResetPasswordInput): Promise<void> {
  const invalid = () => new AppError("Invalid or expired reset code. Request a new code and try again.", 400);
  const user = await User.findOneAndUpdate({
    email, provider: "password", passwordResetExpires: { $gt: new Date() },
    passwordResetAttempts: { $lt: 5 },
  }, { $inc: { passwordResetAttempts: 1 } }).select("+passwordResetCode");
  if (!user?.passwordResetCode || !await comparePassword(otp, user.passwordResetCode)) throw invalid();

  const passwordHash = await hashPassword(newPassword);
  const changed = await User.updateOne({
    _id: user._id, passwordHash: user.passwordHash, passwordResetCode: user.passwordResetCode,
    passwordResetExpires: { $gt: new Date() },
  }, {
    $set: { passwordHash },
    $unset: { passwordResetCode: 1, passwordResetExpires: 1, passwordResetAttempts: 1,
      passwordChangeCode: 1, passwordChangeExpires: 1, passwordChangeAttempts: 1 },
  });
  if (!changed.modifiedCount) throw invalid();
  await revokeAllUserTokens(user._id);
}
