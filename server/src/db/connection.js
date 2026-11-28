import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config, SERVER_ROOT } from '../config.js';

const readSql = (file) => readFileSync(path.join(SERVER_ROOT, 'db', file), 'utf8');

// Tworzy tabele i (gdy baza jest pusta) wstawia dane startowe.
// Odczyt synchroniczny jest tu OK - wykonuje się raz, przy starcie, a nie w handlerze.
export function initDatabase(database, { seed = true } = {}) {
  const isEmpty = !database.prepare(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'",
  ).get();
  database.exec(readSql('schema.sql'));
  if (isEmpty && seed) database.exec(readSql('seed.sql'));
}

if (config.dbPath !== ':memory:') mkdirSync(path.dirname(config.dbPath), { recursive: true });

// Jedno połączenie na całą aplikację; better-sqlite3 ma API synchroniczne
export const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON'); // relacje i ON DELETE CASCADE (domyślnie wyłączone!)

// Małe litery także dla polskich znaków - wbudowane LIKE/LOWER w SQLite znają tylko ASCII
db.function('lower_pl', { deterministic: true }, (value) => value?.toLocaleLowerCase('pl') ?? null);

initDatabase(db);

// Kilka zapisów naraz: albo wszystkie, albo żaden
export const inTransaction = (fn) => db.transaction(fn)();
