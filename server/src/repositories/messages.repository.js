import { db, inTransaction } from '../db/connection.js';
import { newId, now } from '../utils/ids.js';
import { searchCondition, where } from '../utils/listing.js';
import { publicUserColumns, publicUserFromRow } from './users.repository.js';
import * as attachmentsRepository from './attachments.repository.js';

const COLUMNS = `m.id, m.channel_id, m.conversation_id, m.author_id, m.content,
  m.created_at, m.updated_at, m.edited_at, ${publicUserColumns('u', 'author_')}`;
const FROM = 'messages m JOIN users u ON u.id = m.author_id';

const toMessage = (row, attachments) => ({
  id: row.id,
  channelId: row.channel_id,
  conversationId: row.conversation_id,
  authorId: row.author_id,
  content: row.content,
  attachments,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  editedAt: row.edited_at,
  author: publicUserFromRow(row, 'author_'),
});

// Wiadomości z załącznikami (jedno dodatkowe zapytanie na całą listę)
function present(rows) {
  const attachments = attachmentsRepository.listByMessages(rows.map((row) => row.id));
  return rows.map((row) => toMessage(row, attachments.get(row.id)));
}

export function findById(id) {
  const row = db.prepare(`SELECT ${COLUMNS} FROM ${FROM} WHERE m.id = ?`).get(id);
  return row && present([row])[0];
}

// Kolumna z celu listy - nazwy pochodzą z kodu, nie od klienta
const TARGET_COLUMNS = { channelId: 'm.channel_id', conversationId: 'm.conversation_id' };

// target: { channelId } albo { conversationId }.
// Kolejność czatu: od najstarszej, ORDER BY created_at, rowid (rowid = kolejność zapisu,
// rozstrzyga wiadomości z tą samą milisekundą). Kursor `before` = id wiadomości z tej listy;
// zwraca null, gdy kursor jest nieznany.
export function list(target, { before, limit, q }) {
  const [key, value] = Object.entries(target)[0];
  const column = TARGET_COLUMNS[key];

  let cursor = null;
  if (before) {
    const position = db.prepare(`SELECT m.created_at, m.rowid AS row_id FROM messages m WHERE m.id = ? AND ${column} = ?`)
      .get(before, value);
    if (!position) return null;
    cursor = { sql: '(m.created_at, m.rowid) < (?, ?)', params: [position.created_at, position.row_id] };
  }

  const filter = where({ sql: `${column} = ?`, params: [value] }, cursor, searchCondition(q, 'm.content'));
  // Pobieramy o jedną więcej, żeby wiedzieć, czy są starsze wiadomości
  const rows = db.prepare(`SELECT ${COLUMNS} FROM ${FROM} ${filter.sql}
    ORDER BY m.created_at DESC, m.rowid DESC LIMIT ?`).all(...filter.params, limit + 1);

  const hasMore = rows.length > limit;
  const data = present(rows.slice(0, limit).reverse());
  return { data, meta: { limit, hasMore, nextCursor: hasMore ? data[0].id : null } };
}

// Wiadomość i przypięcie wcześniej wgranych załączników w jednej transakcji
export function create({ channelId = null, conversationId = null, authorId, content, attachmentIds = [] }) {
  const id = newId();
  const t = now();
  inTransaction(() => {
    db.prepare(`INSERT INTO messages (id, channel_id, conversation_id, author_id, content, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(id, channelId, conversationId, authorId, content, t, t);
    if (attachmentIds.length > 0) attachmentsRepository.assignToMessage(attachmentIds, id);
  });
  return findById(id);
}

export function updateContent(id, content) {
  const t = now();
  db.prepare('UPDATE messages SET content = ?, updated_at = ?, edited_at = ? WHERE id = ?').run(content, t, t, id);
  return findById(id);
}

// Rekordy załączników znikają przez ON DELETE CASCADE (pliki na dysku zostają - zob. README)
export function remove(id) {
  db.prepare('DELETE FROM messages WHERE id = ?').run(id);
}
