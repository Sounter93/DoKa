import { randomUUID } from 'node:crypto';

// Id zasobów (UUID v4) i znaczniki czasu ISO 8601 nadaje aplikacja
export const newId = () => randomUUID();
export const now = () => new Date().toISOString();
