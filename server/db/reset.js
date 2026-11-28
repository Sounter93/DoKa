// npm run db:reset - usuwa plik bazy i tworzy go od nowa z danymi startowymi
import { rmSync } from 'node:fs';
import { config } from '../src/config.js';

if (config.dbPath !== ':memory:') {
  for (const suffix of ['', '-wal', '-shm']) rmSync(config.dbPath + suffix, { force: true });
}

// Import połączenia tworzy schemat i wstawia dane startowe do pustej bazy
const { db } = await import('../src/db/connection.js');
const { users } = db.prepare('SELECT COUNT(*) AS users FROM users').get();
db.close();
console.log(`Baza ${config.dbPath} utworzona od nowa (użytkownicy: ${users}).`);
