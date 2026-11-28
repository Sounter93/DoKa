import { HttpError } from '../utils/HttpError.js';
import { verifyAccessToken } from '../utils/tokens.js';

// Authorization: Bearer <access token> -> req.user = { id, username }.
// Brak nagłówka, zły schemat albo nieważny token -> 401.
// TOKEN_EXPIRED mówi frontendowi, że wystarczy POST /api/auth/refresh.
export function authenticateToken(req, res, next) {
  const [scheme, token] = req.get('Authorization')?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Wymagane logowanie (nagłówek Authorization: Bearer <token>)');
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, username: payload.username };
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new HttpError(401, 'TOKEN_EXPIRED', 'Token wygasł');
    }
    throw new HttpError(401, 'INVALID_TOKEN', 'Nieprawidłowy token');
  }
  next();
}
