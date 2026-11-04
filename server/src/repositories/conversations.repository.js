import { db, newId, now } from '../data/store.js';
import { sortBy, paginate } from '../utils/listing.js';
import { toPublicUser } from './users.repository.js';

const SORT_FIELDS = {
  // Rozmowa bez wiadomości sortuje się wg daty utworzenia
  lastMessageAt: (c) => c.lastMessageAt ?? c.createdAt,
  createdAt: (c) => c.createdAt,
};

const present = (conversation) => ({
  ...conversation,
  participantIds: [...conversation.participantIds],
  participants: conversation.participantIds.map((id) => toPublicUser(db.users.find((u) => u.id === id))),
});

export function findById(id) {
  const conversation = db.conversations.find((c) => c.id === id);
  return conversation && present(conversation);
}

export function findBetween(userA, userB) {
  const conversation = db.conversations.find((c) => c.participantIds.includes(userA)
    && c.participantIds.includes(userB));
  return conversation && present(conversation);
}

export function listForUser(userId, { sort, page, limit }) {
  const conversations = db.conversations.filter((c) => c.participantIds.includes(userId));
  const result = paginate(sortBy(conversations, sort, SORT_FIELDS), { page, limit });
  return { ...result, data: result.data.map(present) };
}

export function create(userA, userB) {
  const t = now();
  const conversation = {
    id: newId(), participantIds: [userA, userB].toSorted(), createdAt: t, updatedAt: t, lastMessageAt: null,
  };
  db.conversations.push(conversation);
  return present(conversation);
}

export function touch(id, lastMessageAt) {
  const conversation = db.conversations.find((c) => c.id === id);
  Object.assign(conversation, { lastMessageAt, updatedAt: lastMessageAt });
}
