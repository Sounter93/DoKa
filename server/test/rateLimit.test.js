import { it } from 'node:test';
import assert from 'node:assert/strict';

// Niski limit tylko w tym pliku (własny proces) - ustawiony przed importem aplikacji
process.env.AUTH_RATE_LIMIT = '3';
const { api } = await import('./setup.js');

it('429 - za dużo prób logowania z jednego IP', async () => {
  const attempt = () => api().post('/api/auth/login').send({ username: 'karol', password: 'zlehaslo' });
  for (let i = 0; i < 3; i += 1) assert.equal((await attempt()).status, 401);

  const blocked = await attempt();
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error.code, 'TOO_MANY_REQUESTS');
});
