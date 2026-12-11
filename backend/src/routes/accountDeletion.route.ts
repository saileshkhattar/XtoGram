import { codeMessage } from '../services/email-template.js';
import { randomToken, sha256 } from '../utils/hash.js';
import express, { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { resend } from '../config/resend.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { UserTemplate } from '../models/UserTemplate.js';
import { VerificationToken } from '../models/VerificationToken.js';

const router = Router();
router.use(express.urlencoded({ extended: false, limit: '4kb' }));
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  next();
});

function page(content: string) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Delete your ThreadTile account</title><style>
body{background:#0B0E13;color:#F0F5FF;font:1.1rem/1.55 system-ui;margin:3rem auto;padding:0 1rem;max-width:32rem}input,button{font:inherit;padding:.5rem;margin:.5rem 0;display:block;max-width:95%}
button{background:#84B8FF;color:#152238;border:0;border-radius:.4rem}a{color:#84B8FF}
</style><main><h1>Delete your ThreadTile account</h1>${content}</main></html>`;
}
const confirmation = `<p>If your email matches an account, check your inbox for a deletion code. It expires in 15 minutes.</p>
<form method="post" action="/delete-account/confirm"><label>Deletion code<input name="code" required autocomplete="one-time-code" autocapitalize="none" spellcheck="false"></label>
<p>Confirming permanently deletes your profile, saved templates, preferences and sign-in sessions immediately.</p>
<button>Permanently delete my account</button></form>`;
router.get('/', (_req, res) => {
  res.send(page(`<p>Enter the email you use for ThreadTile, including for Google sign-in. We will email you a code to confirm deletion.</p>
<p>This permanently removes your ThreadTile profile, saved templates, preferences and sign-in sessions. Images exported to your device stay on your device.</p>
<form method="post" action="/delete-account/request"><label>Account email<input type="email" name="email" required autocomplete="email"></label><button>Email me a deletion code</button></form>`));
});
router.post('/request', authRateLimiter, async (req, res, next) => {
  try {
    const email = z.string().trim().email().safeParse(req.body?.email);
    if (!email.success) { res.status(400).send(page('Enter a valid email address.')); return; }
    const user = await User.findOne({ email: email.data.toLowerCase() }).select('_id email').lean();
    if (user) {
      const code = randomToken(12);
      await VerificationToken.create({ userId: user._id, purpose: 'account_delete',
        linkTokenHash: sha256(code), expiresAt: new Date(Date.now() + 900000) });
      const { error } = await resend.emails.send({ from: env.emailFrom, to: user.email,
        subject: 'Confirm deletion of your ThreadTile account',
        ...codeMessage('Confirm account deletion', 'Enter this code on the deletion page to permanently delete your account.', code, 15) });
      if (error) { res.status(503).send(page('Email delivery failed. Please try again later.')); return; }
    }
    res.send(page(confirmation));
  } catch (error) { next(error); }
});
router.post('/confirm', authRateLimiter, async (req, res, next) => {
  try {
    const code = z.string().trim().regex(/^[a-f0-9]{24}$/i).safeParse(req.body?.code);
    const deleted = code.success && await User.db.transaction(async session => {
      const token = await VerificationToken.findOne({ purpose: 'account_delete', used: false,
        linkTokenHash: sha256(code.data.toLowerCase()),
        expiresAt: { $gt: new Date() } }).session(session);
      if (!token) return false;
      const { userId } = token;
      await User.deleteOne({ _id: userId }, { session });
      await UserTemplate.deleteMany({ ownerId: userId }, { session });
      await RefreshToken.deleteMany({ userId }, { session });
      await VerificationToken.deleteMany({ userId }, { session });
      return true;
    });
    if (!deleted) { res.status(400).send(page('Invalid or expired code. <a href="/delete-account">Request a new code</a>.')); return; }
    res.send(page('<p>Your ThreadTile account has been deleted.</p>'));
  } catch (error) { next(error); }
});
export default router;
