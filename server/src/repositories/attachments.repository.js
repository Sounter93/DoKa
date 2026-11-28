import { db } from '../db/connection.js';
import { newId, now } from '../utils/ids.js';

// Plik leży w katalogu uploads/ pod losową nazwą i jest serwowany jako /uploads/<filename>
const toAttachment = (row) => ({
  id: row.id,
  url: `/uploads/${row.filename}`,
  name: row.name,
  mimeType: row.mime_type,
  size: row.size,
});

export function create({ uploaderId, filename, name, mimeType, size }) {
  const id = newId();
  db.prepare(`INSERT INTO attachments (id, uploader_id, message_id, filename, name, mime_type, size, created_at)
              VALUES (?, ?, NULL, ?, ?, ?, ?, ?)`)
    .run(id, uploaderId, filename, name, mimeType, size, now());
  return toAttachment(db.prepare('SELECT * FROM attachments WHERE id = ?').get(id));
}

// Lista id jako jeden parametr JSON - json_each zamienia ją na wiersze (bez sklejania SQL)
const IN_IDS = 'IN (SELECT value FROM json_each(?))';

// Ile z podanych załączników wgrał ten użytkownik i nie są jeszcze w żadnej wiadomości
export function countAssignable(ids, uploaderId) {
  return db.prepare(`SELECT COUNT(*) AS count FROM attachments
    WHERE id ${IN_IDS} AND uploader_id = ? AND message_id IS NULL`).get(JSON.stringify(ids), uploaderId).count;
}

export function assignToMessage(ids, messageId) {
  db.prepare(`UPDATE attachments SET message_id = ? WHERE id ${IN_IDS}`).run(messageId, JSON.stringify(ids));
}

// Załączniki wielu wiadomości jednym zapytaniem: Map(messageId -> [załączniki])
export function listByMessages(messageIds) {
  const byMessage = new Map(messageIds.map((id) => [id, []]));
  if (messageIds.length === 0) return byMessage;
  const rows = db.prepare(`SELECT * FROM attachments WHERE message_id ${IN_IDS} ORDER BY rowid`)
    .all(JSON.stringify(messageIds));
  for (const row of rows) byMessage.get(row.message_id).push(toAttachment(row));
  return byMessage;
}
