import { db } from '../db/connection.js';
import { newId, now } from '../utils/ids.js';
import { orderBy, searchCondition, where, paginate } from '../utils/listing.js';

const SORT_COLUMNS = {
  name: 's.name COLLATE NOCASE',
  createdAt: 's.created_at',
};

const COLUMNS = 's.id, s.name, s.owner_id, s.created_at, s.updated_at';

const toServer = (row) => row && ({
  id: row.id,
  name: row.name,
  ownerId: row.owner_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  // rola zalogowanego - tylko w liście "moich serwerów"
  ...(row.role && { role: row.role }),
});

export function findById(id) {
  return toServer(db.prepare(`SELECT ${COLUMNS} FROM servers s WHERE s.id = ?`).get(id));
}

// Serwery, do których należy użytkownik, razem z jego rolą
export function listForUser(userId, { q, sort, page, limit }) {
  return paginate({
    select: `${COLUMNS}, m.role`,
    from: 'servers s JOIN members m ON m.server_id = s.id',
    filter: where({ sql: 'm.user_id = ?', params: [userId] }, searchCondition(q, 's.name')),
    order: orderBy(sort, SORT_COLUMNS, 's.id'),
  }, { page, limit }, toServer);
}

export function create({ name, ownerId }) {
  const id = newId();
  const t = now();
  db.prepare('INSERT INTO servers (id, name, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(id, name, ownerId, t, t);
  return findById(id);
}

export function update(id, { name }) {
  db.prepare('UPDATE servers SET name = ?, updated_at = ? WHERE id = ?').run(name, now(), id);
  return findById(id);
}

// Członkowie, kanały, wiadomości kanałów, zaproszenia i załączniki znikają przez ON DELETE CASCADE
export function remove(id) {
  db.prepare('DELETE FROM servers WHERE id = ?').run(id);
}
