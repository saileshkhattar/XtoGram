import { Router } from 'express';
import { changePassword, requestPasswordCode, getAccount } from '../controllers/account.controller.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { z } from 'zod';

import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.get('/', getAccount);
router.post('/password/code', authRateLimiter, validateRequest(z.object({ body: z.object({ currentPassword: z.string().min(1) }) })), requestPasswordCode);
router.put('/password', authRateLimiter, validateRequest(z.object({ body: z.object({ currentPassword: z.string().min(1), otp: z.string().regex(/^\d{6}$/), newPassword: z.string().min(8, 'Password must be at least 8 characters') }) })), changePassword);
export default router;
