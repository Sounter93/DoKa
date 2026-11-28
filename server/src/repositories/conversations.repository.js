import { db } from '../db/connection.js';
import { newId, now } from '../utils/ids.js';
import { orderBy, where, paginate } from '../utils/listing.js';
import { publicUserColumns, publicUserFromRow } from './users.repository.js';

const SORT_COLUMNS = {
  // Rozmowa bez wiadomości sortuje się wg daty utworzenia
  lastMessageAt: 'COALESCE(c.last_message_at, c.created_at)',
  createdAt: 'c.created_at',
};

const COLUMNS = `c.id, c.user_a_id, c.user_b_id, c.created_at, c.updated_at, c.last_message_at,
  ${publicUserColumns('a', 'a_')}, ${publicUserColumns('b', 'b_')}`;
const FROM = 'conversations c JOIN users a ON a.id = c.user_a_id JOIN users b ON b.id = c.user_b_id';

const toConversation = (row) => row && ({
  id: row.id,
  participantIds: [row.user_a_id, row.user_b_id],
  participants: [publicUserFromRow(row, 'a_'), publicUserFromRow(row, 'b_')],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lastMessageAt: row.last_message_at,
});

// Para zapisana zawsze w tej samej kolejności (CHECK user_a_id < user_b_id w schemacie)
const ordered = (userA, userB) => (userA < userB ? [userA, userB] : [userB, userA]);

export function findById(id) {
  return toConversation(db.prepare(`SELECT ${COLUMNS} FROM ${FROM} WHERE c.id = ?`).get(id));
}

export function findBetween(userA, userB) {
  return toConversation(db.prepare(`SELECT ${COLUMNS} FROM ${FROM} WHERE c.user_a_id = ? AND c.user_b_id = ?`)
    .get(...ordered(userA, userB)));
}

export function listForUser(userId, { sort, page, limit }) {
  return paginate({
    select: COLUMNS,
    from: FROM,
    filter: where({ sql: '(c.user_a_id = ? OR c.user_b_id = ?)', params: [userId, userId] }),
    order: orderBy(sort, SORT_COLUMNS, 'c.id'),
  }, { page, limit }, toConversation);
}

export function create(userA, userB) {
  const id = newId();
  const t = now();
  db.prepare(`INSERT INTO conversations (id, user_a_id, user_b_id, created_at, updated_at, last_message_at)
              VALUES (?, ?, ?, ?, ?, NULL)`)
    .run(id, ...ordered(userA, userB), t, t);
  return findById(id);
}

export function touch(id, lastMessageAt) {
  db.prepare('UPDATE conversations SET last_message_at = ?, updated_at = ? WHERE id = ?')
    .run(lastMessageAt, lastMessageAt, id);
}
