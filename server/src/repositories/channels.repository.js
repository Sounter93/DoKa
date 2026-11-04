import { db, newId, now } from '../data/store.js';
import { sortBy, paginate, matchesQuery } from '../utils/listing.js';

const SORT_FIELDS = {
  name: (c) => c.name,
  type: (c) => c.type,
  createdAt: (c) => c.createdAt,
};

export function findById(id) {
  const channel = db.channels.find((c) => c.id === id);
  return channel && { ...channel };
}

// Kanał o tej samej nazwie i typie w serwerze (poza kanałem exceptId)
export function nameTaken(serverId, name, type, exceptId) {
  return db.channels.some((c) => c.serverId === serverId && c.name === name
    && c.type === type && c.id !== exceptId);
}

// Wszystkie kanały serwera (osadzane w GET /servers/:id)
export function allByServer(serverId) {
  return sortBy(db.channels.filter((c) => c.serverId === serverId), 'name', SORT_FIELDS);
}

export function listByServer(serverId, { type, q, sort, page, limit }) {
  const channels = db.channels.filter((c) => c.serverId === serverId
    && (!type || c.type === type) && matchesQuery(q, c.name));
  return paginate(sortBy(channels, sort, SORT_FIELDS), { page, limit });
}

export function create({ serverId, name, type }) {
  const t = now();
  const channel = { id: newId(), serverId, name, type, createdAt: t, updatedAt: t };
  db.channels.push(channel);
  return { ...channel };
}

export function update(id, changes) {
  const channel = db.channels.find((c) => c.id === id);
  Object.assign(channel, changes, { updatedAt: now() });
  return { ...channel };
}

export function remove(id) {
  db.messages = db.messages.filter((m) => m.channelId !== id);
  db.channels = db.channels.filter((c) => c.id !== id);
}
