// Wspólne narzędzia list w SQL: sortowanie z allowlisty, wyszukiwanie, paginacja page/limit.
// Do tekstu zapytania trafiają tylko stałe z kodu repozytoriów - wartości od klienta
// zawsze idą jako parametry `?`.
import { db } from '../db/connection.js';

// sort: 'pole' (rosnąco) lub '-pole' (malejąco); columns: allowlista pole -> wyrażenie SQL.
// Wartość sort jest już sprawdzona schematem Zod, więc pole na pewno jest w allowliście.
// Tie-breaker (np. id) daje deterministyczną kolejność.
export function orderBy(sort, columns, tieBreaker) {
  const desc = sort.startsWith('-');
  const column = columns[desc ? sort.slice(1) : sort];
  const direction = desc ? 'DESC' : 'ASC';
  return `ORDER BY ${column} ${direction}, ${tieBreaker} ${direction}`;
}

// Wyszukiwanie bez rozróżniania wielkości liter (także ą/Ą - funkcja lower_pl z connection.js).
// %, _ i \ z zapytania są escapowane, żeby działały jak zwykłe znaki.
// Zwraca null dla pustego q, więc warunek można przekazać wprost do where().
export function searchCondition(q, ...columns) {
  if (!q) return null;
  const pattern = `%${q.toLocaleLowerCase('pl').replace(/[\\%_]/g, '\\$&')}%`;
  return {
    sql: `(${columns.map((c) => `lower_pl(${c}) LIKE ? ESCAPE '\\'`).join(' OR ')})`,
    params: columns.map(() => pattern),
  };
}

// Buduje WHERE z warunków { sql, params }; null/undefined są pomijane
export function where(...conditions) {
  const used = conditions.filter(Boolean);
  return {
    sql: used.length ? `WHERE ${used.map((c) => c.sql).join(' AND ')}` : '',
    params: used.flatMap((c) => c.params ?? []),
  };
}

// Strona listy + meta; strona poza zakresem daje pustą tablicę i poprawne meta
export function paginate({ select, from, filter, order }, { page, limit }, mapRow) {
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM ${from} ${filter.sql}`).get(...filter.params);
  const rows = db.prepare(`SELECT ${select} FROM ${from} ${filter.sql} ${order} LIMIT ? OFFSET ?`)
    .all(...filter.params, limit, (page - 1) * limit);
  return {
    data: rows.map(mapRow),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}
