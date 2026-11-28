// Wspólne przygotowanie testów. Zmienne środowiskowe ustawiamy PRZED importem aplikacji,
// dlatego app.js wczytujemy dynamicznie. Każdy plik testów działa w osobnym procesie,
// więc dostaje własną, świeżą bazę w pamięci z danymi startowymi (db/seed.sql).
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.DB_PATH = ':memory:'; // nigdy nie dotykamy bazy deweloperskiej
process.env.UPLOADS_DIR = mkdtempSync(path.join(tmpdir(), 'doka-test-uploads-'));
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.AUTH_RATE_LIMIT ??= '1000';

const { default: app } = await import('../src/app.js');

export const api = () => request(app);

// Dane startowe (hasło wszystkich kont: haslo123)
export const SEED = {
  karolId: '11111111-1111-4111-8111-111111111111',
  dominikaId: '22222222-2222-4222-8222-222222222222',
  olaId: '33333333-3333-4333-8333-333333333333',
  serverId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  textChannelId: 'cccccccc-cccc-4ccc-8ccc-000000000001',
  voiceChannelId: 'cccccccc-cccc-4ccc-8ccc-000000000002',
  conversationId: 'dddddddd-dddd-4ddd-8ddd-000000000001',
  inviteCode: 'WITAJPB1',
};

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// Ciasteczko refreshToken z odpowiedzi (do wysłania w nagłówku Cookie)
export const refreshCookie = (res) =>
  res.headers['set-cookie']?.find((c) => c.startsWith('refreshToken='))?.split(';')[0];

export async function login(username, password = 'haslo123') {
  const res = await api().post('/api/auth/login').send({ username, password });
  if (res.status !== 200) throw new Error(`Logowanie ${username} nie powiodło się: ${res.status}`);
  return res.body.accessToken;
}
