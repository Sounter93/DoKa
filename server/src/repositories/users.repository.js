import { db, newId, now } from '../data/store.js';
import { sortBy, paginate, matchesQuery } from '../utils/listing.js';

// Allowlista sortowania: pole z ?sort= -> wartość
const SORT_FIELDS = {
  username: (u) => u.username,
  displayName: (u) => u.displayName,
  createdAt: (u) => u.createdAt,
};

// Dane użytkownika osadzane w innych zasobach (autor wiadomości, członek serwera)
export const toPublicUser = (user) => user && ({
  id: user.id, username: user.username, displayName: user.displayName,
  avatarUrl: user.avatarUrl, status: user.status,
});

export function findById(id) {
  const user = db.users.find((u) => u.id === id);
  return user && { ...user };
}

export function findByUsername(username) {
  const user = db.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  return user && { ...user };
}

export function list({ q, sort, page, limit }) {
  const users = db.users.filter((u) => matchesQuery(q, u.username, u.displayName));
  return paginate(sortBy(users, sort, SORT_FIELDS), { page, limit });
}

export function create({ username, displayName }) {
  const t = now();
  const user = {
    id: newId(), username, displayName: displayName ?? username,
    avatarUrl: null, status: 'available', createdAt: t, updatedAt: t,
  };
  db.users.push(user);
  return { ...user };
}

// changes zawiera tylko pola przepuszczone przez schemat Zod
export function update(id, changes) {
  const user = db.users.find((u) => u.id === id);
  Object.assign(user, changes, { updatedAt: now() });
  return { ...user };
}
