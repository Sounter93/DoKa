import { db, newId, now } from '../data/store.js';
import { sortBy, paginate, matchesQuery } from '../utils/listing.js';
import { toPublicUser } from './users.repository.js';

// Kolejność ról przy sortowaniu i sprawdzaniu uprawnień
export const ROLE_RANK = { member: 1, admin: 2, owner: 3 };

const SORT_FIELDS = {
  joinedAt: (m) => m.joinedAt,
  role: (m) => ROLE_RANK[m.role],
  username: (m) => m.user.username,
};

const withUser = (member) => ({
  ...member, user: toPublicUser(db.users.find((u) => u.id === member.userId)),
});

export function find(serverId, userId) {
  const member = db.members.find((m) => m.serverId === serverId && m.userId === userId);
  return member && { ...member };
}

export function listByServer(serverId, { q, sort, page, limit }) {
  const members = db.members
    .filter((m) => m.serverId === serverId)
    .map(withUser)
    .filter((m) => matchesQuery(q, m.user.username, m.user.displayName));
  return paginate(sortBy(members, sort, SORT_FIELDS), { page, limit });
}

// Id serwerów, do których należy użytkownik, razem z jego rolą
export function rolesByUser(userId) {
  return new Map(db.members.filter((m) => m.userId === userId).map((m) => [m.serverId, m.role]));
}

export function create({ serverId, userId, role }) {
  const member = { id: newId(), serverId, userId, role, joinedAt: now() };
  db.members.push(member);
  return withUser(member);
}

export function updateRole(serverId, userId, role) {
  const member = db.members.find((m) => m.serverId === serverId && m.userId === userId);
  member.role = role;
  return withUser(member);
}

export function remove(serverId, userId) {
  db.members = db.members.filter((m) => !(m.serverId === serverId && m.userId === userId));
}
