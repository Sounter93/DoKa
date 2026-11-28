import { randomBytes } from 'node:crypto';
import { db } from '../db/connection.js';
import { now } from '../utils/ids.js';

// 6 losowych bajtów -> 8 znaków base64url (A-Z, a-z, 0-9, -, _)
const newCode = () => randomBytes(6).toString('base64url');

const toInvite = (row) => row && ({
  code: row.code,
  serverId: row.server_id,
  createdBy: row.created_by,
  createdAt: row.created_at,
  expiresAt: row.expires_at,
  maxUses: row.max_uses,
  uses: row.uses,
});

export function findByCode(code) {
  return toInvite(db.prepare('SELECT * FROM invites WHERE code = ?').get(code));
}

export function create({ serverId, createdBy, expiresAt, maxUses }) {
  const code = newCode();
  db.prepare(`INSERT INTO invites (code, server_id, created_by, created_at, expires_at, max_uses, uses)
              VALUES (?, ?, ?, ?, ?, ?, 0)`)
    .run(code, serverId, createdBy, now(), expiresAt, maxUses);
  return findByCode(code);
}

export function incrementUses(code) {
  db.prepare('UPDATE invites SET uses = uses + 1 WHERE code = ?').run(code);
}
