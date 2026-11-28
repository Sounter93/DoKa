import { db } from '../db/connection.js';
import { now } from '../utils/ids.js';

// Allowlista refresh tokenów. id = jti z tokenu JWT.

const toToken = (row) => row && ({
  id: row.id,
  userId: row.user_id,
  expiresAt: row.expires_at,
  revokedAt: row.revoked_at,
});

export function findById(id) {
  return toToken(db.prepare('SELECT * FROM refresh_tokens WHERE id = ?').get(id));
}

export function create({ id, userId, expiresAt }) {
  db.prepare('INSERT INTO refresh_tokens (id, user_id, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, NULL)')
    .run(id, userId, now(), expiresAt);
}

export function revoke(id) {
  db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(now(), id);
}

// Ponowne użycie unieważnionego tokenu = możliwa kradzież -> wylogowanie ze wszystkich urządzeń
export function revokeAllForUser(userId) {
  db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now(), userId);
}

// Sprzątanie przy logowaniu: wygasłe tokeny nie są już potrzebne
export function deleteExpired() {
  db.prepare('DELETE FROM refresh_tokens WHERE expires_at <= ?').run(now());
}
