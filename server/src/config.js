import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Katalog server/ - względne ścieżki z .env liczymy od niego, a nie od miejsca uruchomienia
export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const fromRoot = (value) => (value === ':memory:' ? value : path.resolve(SERVER_ROOT, value));

// Bez sekretów JWT serwer nie startuje (nie ma bezpiecznej wartości domyślnej)
const REQUIRED = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  throw new Error(`Brak zmiennych środowiskowych: ${missing.join(', ')}. Skopiuj .env.example do .env i uzupełnij.`);
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  isProduction: process.env.NODE_ENV === 'production',
  dbPath: fromRoot(process.env.DB_PATH ?? './db/doka.sqlite'),
  uploadsDir: fromRoot(process.env.UPLOADS_DIR ?? './uploads'),
  // Lista originów frontendu oddzielona przecinkami (Vite: http://localhost:5173)
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((o) => o.trim()),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiresIn: '15m',
    refreshDays: 7,
  },
  // Maks. liczba prób logowania/rejestracji z jednego IP w oknie 15 minut
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT ?? 10),
};
