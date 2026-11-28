import { db } from '../db/connection.js';
import { newId, now } from '../utils/ids.js';
import { orderBy, searchCondition, where, paginate } from '../utils/listing.js';

const SORT_COLUMNS = {
  name: 'name COLLATE NOCASE',
  type: 'type',
  createdAt: 'created_at',
};

const COLUMNS = 'id, server_id, name, type, created_at, updated_at';

const toChannel = (row) => row && ({
  id: row.id,
  serverId: row.server_id,
  name: row.name,
  type: row.type,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function findById(id) {
  return toChannel(db.prepare(`SELECT ${COLUMNS} FROM channels WHERE id = ?`).get(id));
}

// Kanał o tej samej nazwie i typie w serwerze (poza kanałem exceptId)
export function nameTaken(serverId, name, type, exceptId = null) {
  return Boolean(db.prepare(`SELECT 1 FROM channels
    WHERE server_id = ? AND name = ? AND type = ? AND id IS NOT ?`).get(serverId, name, type, exceptId));
}

// Wszystkie kanały serwera (osadzane w GET /servers/:id)
export function allByServer(serverId) {
  return db.prepare(`SELECT ${COLUMNS} FROM channels WHERE server_id = ? ORDER BY name COLLATE NOCASE, id`)
    .all(serverId).map(toChannel);
}

export function listByServer(serverId, { type, q, sort, page, limit }) {
  return paginate({
    select: COLUMNS,
    from: 'channels',
    filter: where(
      { sql: 'server_id = ?', params: [serverId] },
      type && { sql: 'type = ?', params: [type] },
      searchCondition(q, 'name'),
    ),
    order: orderBy(sort, SORT_COLUMNS, 'id'),
  }, { page, limit }, toChannel);
}

export function create({ serverId, name, type }) {
  const id = newId();
  const t = now();
  db.prepare('INSERT INTO channels (id, server_id, name, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, serverId, name, type, t, t);
  return findById(id);
}

export function update(id, { name }) {
  db.prepare('UPDATE channels SET name = ?, updated_at = ? WHERE id = ?').run(name, now(), id);
  return findById(id);
}

// Wiadomości kanału znikają przez ON DELETE CASCADE
export function remove(id) {
  db.prepare('DELETE FROM channels WHERE id = ?').run(id);
}
