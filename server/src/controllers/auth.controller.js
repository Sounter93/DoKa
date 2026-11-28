import bcrypt from 'bcrypt';
import * as usersRepository from '../repositories/users.repository.js';
import * as refreshTokensRepository from '../repositories/refreshTokens.repository.js';
import { inTransaction } from '../db/connection.js';
import { HttpError, notFoundError } from '../utils/HttpError.js';
import {
  REFRESH_COOKIE, refreshCookieOptions, signAccessToken, issueRefreshToken, verifyRefreshToken,
} from '../utils/tokens.js';

const BCRYPT_COST = 10;

// Hash do porównania, gdy użytkownika nie ma - logowanie trwa wtedy tyle samo,
// więc po czasie odpowiedzi nie da się odgadnąć, czy login istnieje
const DUMMY_HASH = bcrypt.hashSync('dummy-password', BCRYPT_COST);

const invalidCredentials = () => new HttpError(401, 'INVALID_CREDENTIALS', 'Błędny login lub hasło');
const invalidRefresh = () => new HttpError(401, 'INVALID_REFRESH_TOKEN', 'Sesja wygasła - zaloguj się ponownie');

// Odpowiedź z sesją: refresh token w httpOnly cookie, access token + użytkownik w body
function sendSession(res, user, refreshToken) {
  res.cookie(REFRESH_COOKIE, refreshToken.token, { ...refreshCookieOptions, maxAge: refreshToken.maxAge });
  res.json({ accessToken: signAccessToken(user), user });
}

// POST /api/auth/register - 201 z użytkownikiem (bez hasła i hasha)
export async function register(req, res) {
  const { username, password, displayName } = req.body;
  if (usersRepository.findByUsername(username)) {
    throw new HttpError(409, 'USERNAME_TAKEN', 'Ta nazwa użytkownika jest zajęta');
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  // W czasie haszowania (await) inne żądanie mogło zająć ten login - sprawdzamy jeszcze raz.
  // Dalej kod jest synchroniczny, więc między tym sprawdzeniem a INSERT nic się nie wciśnie.
  if (usersRepository.findByUsername(username)) {
    throw new HttpError(409, 'USERNAME_TAKEN', 'Ta nazwa użytkownika jest zajęta');
  }
  res.status(201).json(usersRepository.create({ username, passwordHash, displayName }));
}

// POST /api/auth/login - ten sam komunikat 401 dla złego loginu i złego hasła
export async function login(req, res) {
  const { username, password } = req.body;
  const credentials = usersRepository.findCredentials(username);
  const passwordOk = await bcrypt.compare(password, credentials?.passwordHash ?? DUMMY_HASH);
  if (!credentials || !passwordOk) throw invalidCredentials();

  refreshTokensRepository.deleteExpired();
  sendSession(res, credentials.user, issueRefreshToken(credentials.user.id));
}

// POST /api/auth/refresh - rotacja: stary refresh token jest unieważniany, klient dostaje nowy
export function refresh(req, res) {
  const payload = verifyRefreshToken(req.cookies[REFRESH_COOKIE]);
  const stored = payload && refreshTokensRepository.findById(payload.jti);
  if (!stored || stored.userId !== payload.sub) throw invalidRefresh();

  if (stored.revokedAt) {
    // Użyto tokenu, który był już wymieniony - ktoś mógł go przechwycić
    refreshTokensRepository.revokeAllForUser(stored.userId);
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
    throw invalidRefresh();
  }

  const user = usersRepository.findById(stored.userId);
  if (!user) throw invalidRefresh();

  // Unieważnienie starego i zapis nowego tokenu razem albo wcale
  const refreshToken = inTransaction(() => {
    refreshTokensRepository.revoke(stored.id);
    return issueRefreshToken(user.id);
  });
  sendSession(res, user, refreshToken);
}

// POST /api/auth/logout - unieważnia refresh token i usuwa ciasteczko (204 także bez sesji)
export function logout(req, res) {
  const payload = verifyRefreshToken(req.cookies[REFRESH_COOKIE]);
  if (payload) refreshTokensRepository.revoke(payload.jti);
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
  res.status(204).end();
}

// GET /api/auth/me - zalogowany użytkownik
export function me(req, res) {
  const user = usersRepository.findById(req.user.id);
  if (!user) throw notFoundError('Użytkownik');
  res.json(user);
}
