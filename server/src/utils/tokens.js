import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { newId } from './ids.js';
import * as refreshTokensRepository from '../repositories/refreshTokens.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Nazwa i ustawienia ciasteczka z refresh tokenem.
// httpOnly - niedostępne dla JS (XSS), sameSite strict - nie leci z cudzych stron (CSRF),
// path - przeglądarka wysyła je tylko do /api/auth/*.
export const REFRESH_COOKIE = 'refreshToken';
export const refreshCookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.isProduction,
  path: '/api/auth',
};

// Access token: krótki, w body odpowiedzi, klient trzyma go w pamięci.
// W payloadzie tylko id i nazwa - JWT jest podpisany, ale nie szyfrowany.
// Ról nie zapisujemy, bo w DoKa zależą od serwera (sprawdza je baza przy każdym żądaniu).
export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.accessSecret);
}

// Refresh token: długi, osobny sekret, jti zapisany w bazie (allowlista)
export function issueRefreshToken(userId) {
  const jti = newId();
  const expiresAt = new Date(Date.now() + config.jwt.refreshDays * DAY_MS);
  refreshTokensRepository.create({ id: jti, userId, expiresAt: expiresAt.toISOString() });
  const token = jwt.sign({ sub: userId }, config.jwt.refreshSecret, {
    jwtid: jti,
    expiresIn: `${config.jwt.refreshDays}d`,
  });
  return { token, maxAge: config.jwt.refreshDays * DAY_MS };
}

// Zwraca payload albo null (zły podpis, wygasł, uszkodzony)
export function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, config.jwt.refreshSecret);
  } catch {
    return null;
  }
}
