import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { register, login, refresh, logout, me } from '../controllers/auth.controller.js';
import { validateBody } from '../middleware/validate.js';
import { authenticateToken } from '../middleware/authenticateToken.js';
import { registerSchema, loginSchema } from '../validation/schemas.js';
import { HttpError } from '../utils/HttpError.js';
import { config } from '../config.js';

const router = Router();

// Ochrona przed zgadywaniem haseł: limit prób z jednego IP w oknie 15 minut
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.authRateLimit,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Za dużo prób - spróbuj ponownie za kilka minut'));
  },
});

router.post('/register', authLimiter, validateBody(registerSchema), register);
router.post('/login', authLimiter, validateBody(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticateToken, me);

export default router;
