import { db } from '../db/connection.js';
import { newId, now } from '../utils/ids.js';
import { orderBy, searchCondition, where, paginate } from '../utils/listing.js';
import { publicUserColumns, publicUserFromRow } from './users.repository.js';

// Kolejność ról przy sortowaniu i sprawdzaniu uprawnień
export const ROLE_RANK = { member: 1, admin: 2, owner: 3 };

const SORT_COLUMNS = {
  joinedAt: 'm.joined_at',
  role: "CASE m.role WHEN 'member' THEN 1 WHEN 'admin' THEN 2 ELSE 3 END",
  username: 'u.username COLLATE NOCASE',
};

const COLUMNS = `m.id, m.server_id, m.user_id, m.role, m.joined_at, ${publicUserColumns('u', 'user_')}`;
const FROM = 'members m JOIN users u ON u.id = m.user_id';

const toMember = (row) => row && ({
  id: row.id,
  serverId: row.server_id,
  userId: row.user_id,
  role: row.role,
  joinedAt: row.joined_at,
  user: publicUserFromRow(row, 'user_'),
});

export function find(serverId, userId) {
  return toMember(db.prepare(`SELECT ${COLUMNS} FROM ${FROM} WHERE m.server_id = ? AND m.user_id = ?`)
    .get(serverId, userId));
}

export function listByServer(serverId, { q, sort, page, limit }) {
  return paginate({
    select: COLUMNS,
    from: FROM,
    filter: where({ sql: 'm.server_id = ?', params: [serverId] }, searchCondition(q, 'u.username', 'u.display_name')),
    order: orderBy(sort, SORT_COLUMNS, 'm.id'),
  }, { page, limit }, toMember);
}

export function create({ serverId, userId, role }) {
  db.prepare('INSERT INTO members (id, server_id, user_id, role, joined_at) VALUES (?, ?, ?, ?, ?)')
    .run(newId(), serverId, userId, role, now());
  return find(serverId, userId);
}

export function updateRole(serverId, userId, role) {
  db.prepare('UPDATE members SET role = ? WHERE server_id = ? AND user_id = ?').run(role, serverId, userId);
  return find(serverId, userId);
}

export function remove(serverId, userId) {
  db.prepare('DELETE FROM members WHERE server_id = ? AND user_id = ?').run(serverId, userId);
}
