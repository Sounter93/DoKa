import { db } from '../db/connection.js';
import { newId, now } from '../utils/ids.js';
import { orderBy, searchCondition, where, paginate } from '../utils/listing.js';

// Allowlista sortowania: pole z ?sort= -> kolumna
const SORT_COLUMNS = {
  username: 'username COLLATE NOCASE',
  displayName: 'display_name COLLATE NOCASE',
  createdAt: 'created_at',
};

// Kolumny bez password_hash - hash nigdy nie opuszcza repozytorium (poza findCredentials)
const COLUMNS = 'id, username, display_name, avatar_url, status, created_at, updated_at';

const toUser = (row) => row && ({
  id: row.id,
  username: row.username,
  displayName: row.display_name,
  avatarUrl: row.avatar_url,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

// --- Dane użytkownika osadzane w innych zasobach (autor wiadomości, członek serwera) ---

const PUBLIC_FIELDS = ['id', 'username', 'display_name', 'avatar_url', 'status'];

// Kolumny do SELECT z JOIN users, np. publicUserColumns('u', 'author_') -> u.id AS author_id, ...
export const publicUserColumns = (alias, prefix) =>
  PUBLIC_FIELDS.map((field) => `${alias}.${field} AS ${prefix}${field}`).join(', ');

export const publicUserFromRow = (row, prefix) => ({
  id: row[`${prefix}id`],
  username: row[`${prefix}username`],
  displayName: row[`${prefix}display_name`],
  avatarUrl: row[`${prefix}avatar_url`],
  status: row[`${prefix}status`],
});

// --- Zapytania ---

export function findById(id) {
  return toUser(db.prepare(`SELECT ${COLUMNS} FROM users WHERE id = ?`).get(id));
}

// Nazwa użytkownika bez rozróżniania wielkości liter (kolumna ma COLLATE NOCASE)
export function findByUsername(username) {
  return toUser(db.prepare(`SELECT ${COLUMNS} FROM users WHERE username = ?`).get(username));
}

// Tylko do logowania: użytkownik razem z hashem hasła
export function findCredentials(username) {
  const row = db.prepare(`SELECT ${COLUMNS}, password_hash FROM users WHERE username = ?`).get(username);
  return row && { user: toUser(row), passwordHash: row.password_hash };
}

export function list({ q, sort, page, limit }) {
  return paginate({
    select: COLUMNS,
    from: 'users',
    filter: where(searchCondition(q, 'username', 'display_name')),
    order: orderBy(sort, SORT_COLUMNS, 'id'),
  }, { page, limit }, toUser);
}

export function create({ username, passwordHash, displayName }) {
  const id = newId();
  const t = now();
  db.prepare(`INSERT INTO users (id, username, password_hash, display_name, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, 'available', ?, ?)`)
    .run(id, username, passwordHash, displayName ?? username, t, t);
  return findById(id);
}

// Pola profilu, które można zmienić -> kolumny (allowlista, ochrona przed mass assignment)
const UPDATABLE = { displayName: 'display_name', avatarUrl: 'avatar_url', status: 'status' };

export function update(id, changes) {
  const fields = Object.keys(UPDATABLE).filter((key) => changes[key] !== undefined);
  const set = fields.map((key) => `${UPDATABLE[key]} = ?`).join(', ');
  db.prepare(`UPDATE users SET ${set}, updated_at = ? WHERE id = ?`)
    .run(...fields.map((key) => changes[key]), now(), id);
  return findById(id);
}
