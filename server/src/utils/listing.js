// Wspólne narzędzia list: sortowanie z allowlisty, paginacja page/limit i kursorem

// Porównanie wartości: napisy wg polskiego alfabetu bez rozróżniania wielkości liter, null na końcu
function compare(a, b) {
  if (a == null || b == null) return (a == null) - (b == null);
  if (typeof a === 'string') return a.localeCompare(b, 'pl', { sensitivity: 'base' });
  return a - b;
}

// sort: 'pole' (rosnąco) lub '-pole' (malejąco); fields: mapa pole -> funkcja pobierająca wartość.
// Wartość sort jest już sprawdzona schematem Zod, więc pole na pewno jest w allowliście.
// Tie-breaker po id daje deterministyczną kolejność.
export function sortBy(items, sort, fields) {
  const desc = sort.startsWith('-');
  const getValue = fields[desc ? sort.slice(1) : sort];
  const direction = desc ? -1 : 1;
  return items.toSorted((a, b) => (compare(getValue(a), getValue(b)) || compare(a.id, b.id)) * direction);
}

// Strona listy + meta; strona poza zakresem daje pustą tablicę i poprawne meta
export function paginate(items, { page, limit }) {
  const total = items.length;
  return {
    data: items.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

// Paginacja kursorem dla wiadomości: items posortowane od najstarszej,
// zwracamy `limit` wiadomości starszych niż `before` (id). null = nieznany kursor.
export function paginateBefore(items, { before, limit }) {
  let end = items.length;
  if (before) {
    end = items.findIndex((item) => item.id === before);
    if (end === -1) return null;
  }
  const start = Math.max(end - limit, 0);
  const data = items.slice(start, end);
  const hasMore = start > 0;
  return { data, meta: { limit, hasMore, nextCursor: hasMore ? data[0].id : null } };
}

// Wyszukiwanie tekstowe po kilku polach (bez rozróżniania wielkości liter)
export function matchesQuery(q, ...values) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return values.some((value) => value?.toLowerCase().includes(needle));
}
