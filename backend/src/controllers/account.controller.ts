import { generateOtp } from '../utils/otp.js';
import { sendPasswordChangeCode } from '../services/email.service.js';
import { type NextFunction, type Request, type Response } from 'express';
import { User } from '../models/User.js';
import { comparePassword, hashPassword } from '../utils/hash.js';
import { revokeAllUserTokens } from '../services/token.service.js';

export async function getAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.userId || req.isGuest) { res.status(403).json({ error: 'Sign in to view your profile.' }); return; }
  try {
    const user = await User.findById(req.userId).select('email name emailVerified provider').lean();
    if (!user) { res.status(404).json({ error: 'Account not found.' }); return; }
    res.json({ id: user._id, email: user.email, name: user.name, emailVerified: user.emailVerified, provider: user.provider });
  } catch (error) { next(error); }
}

async function passwordAccount(req: Request, res: Response) {
  if (!req.userId || req.isGuest) {
    res.status(403).json({ error: 'Sign in to update your password.' });
    return null;
  }
  const user = await User.findById(req.userId).select('+passwordChangeCode');
  if (!user?.passwordHash || user.provider !== 'password') {
    res.status(400).json({ error: 'Password changes require a password account.' });
    return null;
  }
  if (!await comparePassword(req.body.currentPassword, user.passwordHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return null;
  }
  return user;
}

export async function requestPasswordCode(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await passwordAccount(req, res);
    if (!user) return;
    const code = generateOtp();
    const hash = await hashPassword(code);
    const issued = await User.updateOne({ _id: user._id, passwordHash: user.passwordHash }, {
      $set: { passwordChangeCode: hash, passwordChangeExpires: new Date(Date.now() + 600000), passwordChangeAttempts: 0 },
    });
    if (!issued.matchedCount) { res.status(409).json({ error: 'Sign in again to request a code.' }); return; }
    await sendPasswordChangeCode(user.email, code);
    res.sendStatus(204);
  } catch (error) { next(error); }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await passwordAccount(req, res);
    if (!user) return;
    const filter = { _id: user._id, passwordHash: user.passwordHash, passwordChangeCode: user.passwordChangeCode,
      passwordChangeExpires: { $gt: new Date() }, passwordChangeAttempts: { $lt: 5 } };
    const correct = user.passwordChangeCode && await comparePassword(req.body.otp, user.passwordChangeCode);
    if (!correct) {
      if (user.passwordChangeCode) await User.updateOne(filter, { $inc: { passwordChangeAttempts: 1 } });
    } else {
      const passwordHash = await hashPassword(req.body.newPassword);
      const result = await User.updateOne({ ...filter, passwordChangeExpires: { $gt: new Date() } }, {
        $set: { passwordHash }, $unset: { passwordResetCode: 1, passwordResetExpires: 1, passwordResetAttempts: 1, passwordChangeCode: 1, passwordChangeExpires: 1, passwordChangeAttempts: 1 },
      });
      if (result.modifiedCount) {
        await revokeAllUserTokens(user._id);
        res.json({ success: true });
        return;
      }
    }
    res.status(400).json({ error: 'Invalid or expired code. Check the latest email or request a new code.' });
  } catch (error) { next(error); }
}
