import { db, newId, now } from '../data/store.js';
import { sortBy, paginate, matchesQuery } from '../utils/listing.js';

const SORT_FIELDS = {
  name: (s) => s.name,
  createdAt: (s) => s.createdAt,
};

export function findById(id) {
  const server = db.servers.find((s) => s.id === id);
  return server && { ...server };
}

// Serwery, do których należy użytkownik; do każdego dokładamy jego rolę
export function listForUser(rolesByServer, { q, sort, page, limit }) {
  const servers = db.servers
    .filter((s) => rolesByServer.has(s.id) && matchesQuery(q, s.name))
    .map((s) => ({ ...s, role: rolesByServer.get(s.id) }));
  return paginate(sortBy(servers, sort, SORT_FIELDS), { page, limit });
}

export function create({ name, ownerId }) {
  const t = now();
  const server = { id: newId(), name, ownerId, createdAt: t, updatedAt: t };
  db.servers.push(server);
  return { ...server };
}

export function update(id, changes) {
  const server = db.servers.find((s) => s.id === id);
  Object.assign(server, changes, { updatedAt: now() });
  return { ...server };
}

// Usuwanie kaskadowe: wiadomości -> kanały -> zaproszenia, członkowie -> serwer
// (w SQLite zrobi to ON DELETE CASCADE)
export function remove(id) {
  const channelIds = new Set(db.channels.filter((c) => c.serverId === id).map((c) => c.id));
  db.messages = db.messages.filter((m) => !channelIds.has(m.channelId));
  db.channels = db.channels.filter((c) => c.serverId !== id);
  db.invites = db.invites.filter((i) => i.serverId !== id);
  db.members = db.members.filter((m) => m.serverId !== id);
  db.servers = db.servers.filter((s) => s.id !== id);
}
