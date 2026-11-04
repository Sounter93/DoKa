import { randomBytes } from 'node:crypto';
import { db, now } from '../data/store.js';

// 6 losowych bajtów -> 8 znaków base64url (A-Z, a-z, 0-9, -, _)
const newCode = () => randomBytes(6).toString('base64url');

export function findByCode(code) {
  const invite = db.invites.find((i) => i.code === code);
  return invite && { ...invite };
}

export function create({ serverId, createdBy, expiresAt, maxUses }) {
  const invite = { code: newCode(), serverId, createdBy, createdAt: now(), expiresAt, maxUses, uses: 0 };
  db.invites.push(invite);
  return { ...invite };
}

export function incrementUses(code) {
  db.invites.find((i) => i.code === code).uses += 1;
}
