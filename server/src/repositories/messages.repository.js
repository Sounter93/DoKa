import { db, newId, now } from '../data/store.js';
import { paginateBefore, matchesQuery } from '../utils/listing.js';
import { toPublicUser } from './users.repository.js';

// Wiadomość z osadzonym autorem i kopią załączników
const present = (message) => ({
  ...message,
  attachments: message.attachments.map((a) => ({ ...a })),
  author: toPublicUser(db.users.find((u) => u.id === message.authorId)),
});

// Kolejność czatu: od najstarszej. Sortowanie jest stabilne, więc wiadomości z tą samą
// milisekundą zostają w kolejności wysłania (losowe id nie nadaje się na tie-breaker).
// W SQLite: ORDER BY created_at, rowid.
const byCreatedAt = (a, b) => a.createdAt.localeCompare(b.createdAt);

export function findById(id) {
  const message = db.messages.find((m) => m.id === id);
  return message && present(message);
}

// target: { channelId } albo { conversationId }; null = nieznany kursor `before`
export function list(target, { before, limit, q }) {
  const [key, value] = Object.entries(target)[0];
  const messages = db.messages
    .filter((m) => m[key] === value && matchesQuery(q, m.content))
    .toSorted(byCreatedAt);
  const page = paginateBefore(messages, { before, limit });
  return page && { ...page, data: page.data.map(present) };
}

export function create({ channelId = null, conversationId = null, authorId, content, attachments }) {
  const t = now();
  const message = {
    id: newId(), channelId, conversationId, authorId, content, attachments,
    createdAt: t, updatedAt: t, editedAt: null,
  };
  db.messages.push(message);
  return present(message);
}

export function updateContent(id, content) {
  const message = db.messages.find((m) => m.id === id);
  const t = now();
  Object.assign(message, { content, updatedAt: t, editedAt: t });
  return present(message);
}

export function remove(id) {
  db.messages = db.messages.filter((m) => m.id !== id);
}
