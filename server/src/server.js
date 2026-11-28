import app from './app.js';
import { config } from './config.js';
import { db } from './db/connection.js';

const server = app.listen(config.port, () => {
  console.log(`DoKa API działa na http://localhost:${config.port} (baza: ${config.dbPath})`);
});

// Łagodne zamknięcie: najpierw przestajemy przyjmować żądania, potem zamykamy bazę
function shutdown(signal) {
  console.log(`${signal} - zamykanie serwera...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
