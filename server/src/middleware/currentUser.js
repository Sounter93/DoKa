import { HttpError } from '../utils/HttpError.js';
import * as usersRepository from '../repositories/users.repository.js';

// TYMCZASOWE (do etapu 5): tożsamość z nagłówka X-User-Id zamiast tokenu JWT.
// Dzięki temu autora, właściciela i uprawnienia ustala serwer, a nie body żądania.
export function currentUser(req, res, next) {
  if (req.user) return next();

  const userId = req.get('X-User-Id');
  const user = userId && usersRepository.findById(userId);
  if (!user) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Brak lub nieznany nagłówek X-User-Id');
  }
  req.user = user;
  next();
}
