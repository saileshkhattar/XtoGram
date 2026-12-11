import express from 'express';
import { verifyEmailWithLink } from '../services/auth.service.js';
import { AppError } from '../utils/appError.js';
import { Router } from "express";
import {
  forgotPassword,
  googleLogin,
  login,
  logout,
  refresh,
  resendVerification,
  resetPassword,
  signup,
  verifyEmailLink,
  verifyEmailOtp,
  startGuest
} from "../controllers/auth.controller.js";
import { authRateLimiter } from "../middleware/rateLimiter.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  refreshSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailLinkSchema,
  verifyEmailOtpSchema,
  guestSchema
} from "../validators/auth.validator.js";


const router = Router();

function verificationPage(content: string) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ThreadTile verification</title><main style="max-width:30rem;margin:12vh auto;padding:24px;text-align:center;font:18px/1.5 system-ui"><h1>ThreadTile</h1>${content}</main></html>`;
}
router.use('/verify', (_req, res, next) => {
  res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' });
  next();
});
router.get('/verify', (req, res) => {
  const token = req.query.token;
  if (typeof token !== 'string' || !/^[a-f0-9]{48}$/.test(token)) {
    res.status(400).send(verificationPage('Invalid link. Request a fresh code in ThreadTile.')); return;
  }
  res.send(verificationPage(`<p>Confirm your email address to finish signing up.</p><form method="post" action="/auth/verify"><input type="hidden" name="token" value="${token}"><button style="font:inherit;padding:10px 20px">Verify my email</button></form>`));
});
router.post('/verify', authRateLimiter, express.urlencoded({ extended: false, limit: '2kb' }), validateRequest(verifyEmailLinkSchema), async (req, res, next) => {
  try {
    await verifyEmailWithLink(req.body);
    res.send(verificationPage('Email verified. Return to ThreadTile to continue.'));
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 400) res.status(400).send(verificationPage('This link is invalid, expired, or already used. Return to ThreadTile to sign in or request a fresh code.'));
    else next(error);
  }
});

router.post("/signup", authRateLimiter, validateRequest(signupSchema), signup);
router.post("/login", authRateLimiter, validateRequest(loginSchema), login);
router.post(
  "/google",
  authRateLimiter,
  validateRequest(googleLoginSchema),
  googleLogin,
);
router.post(
  "/verify-email/otp",
  authRateLimiter,
  validateRequest(verifyEmailOtpSchema),
  verifyEmailOtp,
);
router.post(
  "/verify-email/link",
  authRateLimiter,
  validateRequest(verifyEmailLinkSchema),
  verifyEmailLink,
);
router.post(
  "/resend-verification",
  authRateLimiter,
  validateRequest(forgotPasswordSchema),
  resendVerification,
);
router.post(
  "/forgot-password",
  authRateLimiter,
  validateRequest(forgotPasswordSchema),
  forgotPassword,
);
router.post(
  "/reset-password",
  authRateLimiter,
  validateRequest(resetPasswordSchema),
  resetPassword,
);
router.post("/refresh", validateRequest(refreshSchema), refresh);
router.post("/logout", validateRequest(refreshSchema), logout);
router.post("/guest", authRateLimiter, validateRequest(guestSchema), startGuest);

export default router;
