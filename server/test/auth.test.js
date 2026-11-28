import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, bearer, refreshCookie, login } from './setup.js';

describe('Rejestracja', () => {
  it('201 - zwraca użytkownika bez hasła i hasha', async () => {
    const res = await api().post('/api/auth/register')
      .send({ username: 'ewa', password: 'tajnehaslo1', displayName: 'Ewa' });
    assert.equal(res.status, 201);
    assert.equal(res.body.username, 'ewa');
    assert.equal(res.body.displayName, 'Ewa');
    assert.equal(res.body.password, undefined);
    assert.equal(res.body.passwordHash, undefined);
  });

  it('409 - login zajęty (bez względu na wielkość liter)', async () => {
    const res = await api().post('/api/auth/register').send({ username: 'KAROL', password: 'tajnehaslo1' });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'USERNAME_TAKEN');
  });

  it('400 - za krótkie hasło i niedozwolone znaki w loginie', async () => {
    const res = await api().post('/api/auth/register').send({ username: 'zły login', password: 'abc' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    const fields = res.body.error.details.map((d) => d.field);
    assert.ok(fields.includes('username') && fields.includes('password'));
  });
});

describe('Logowanie', () => {
  it('200 - access token w body, refresh token w httpOnly cookie', async () => {
    const res = await api().post('/api/auth/login').send({ username: 'karol', password: 'haslo123' });
    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken);
    assert.equal(res.body.user.username, 'karol');
    assert.equal(res.body.user.passwordHash, undefined);
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('refreshToken='));
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.match(cookie, /Path=\/api\/auth/);
  });

  it('401 - ten sam komunikat dla złego hasła i nieznanego loginu', async () => {
    const wrongPassword = await api().post('/api/auth/login').send({ username: 'karol', password: 'zlehaslo' });
    const unknownUser = await api().post('/api/auth/login').send({ username: 'nieistnieje', password: 'haslo123' });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownUser.status, 401);
    assert.deepEqual(wrongPassword.body, unknownUser.body);
    assert.equal(wrongPassword.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('400 - brak hasła', async () => {
    const res = await api().post('/api/auth/login').send({ username: 'karol' });
    assert.equal(res.status, 400);
  });

  it('nowe konto może się zalogować', async () => {
    await api().post('/api/auth/register').send({ username: 'nowy', password: 'tajnehaslo1' });
    assert.ok(await login('nowy', 'tajnehaslo1'));
  });
});

describe('Ochrona tras (authenticateToken)', () => {
  it('401 - brak tokenu', async () => {
    const res = await api().get('/api/servers');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHENTICATED');
  });

  it('401 - podrobiony token', async () => {
    const res = await api().get('/api/auth/me').set(bearer('to.nie.jest-token'));
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'INVALID_TOKEN');
  });

  it('401 - stary nagłówek X-User-Id już nie działa', async () => {
    const res = await api().get('/api/servers').set('X-User-Id', '11111111-1111-4111-8111-111111111111');
    assert.equal(res.status, 401);
  });

  it('200 - GET /api/auth/me z poprawnym tokenem', async () => {
    const token = await login('dominika');
    const res = await api().get('/api/auth/me').set(bearer(token));
    assert.equal(res.status, 200);
    assert.equal(res.body.username, 'dominika');
  });
});

describe('Refresh token i wylogowanie', () => {
  it('rotacja: nowy access i nowy refresh; ponowne użycie starego unieważnia sesję', async () => {
    const loginRes = await api().post('/api/auth/login').send({ username: 'ola', password: 'haslo123' });
    const first = refreshCookie(loginRes);

    const refreshed = await api().post('/api/auth/refresh').set('Cookie', first);
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.body.accessToken);
    assert.equal(refreshed.body.user.username, 'ola');
    const second = refreshCookie(refreshed);
    assert.notEqual(second, first);

    // Stary token był już wymieniony -> 401 i unieważnienie wszystkich sesji użytkownika
    const reused = await api().post('/api/auth/refresh').set('Cookie', first);
    assert.equal(reused.status, 401);
    assert.equal(reused.body.error.code, 'INVALID_REFRESH_TOKEN');
    const afterReuse = await api().post('/api/auth/refresh').set('Cookie', second);
    assert.equal(afterReuse.status, 401);
  });

  it('401 - brak ciasteczka', async () => {
    const res = await api().post('/api/auth/refresh');
    assert.equal(res.status, 401);
  });

  it('wylogowanie: 204, usunięte ciasteczko, refresh już nie działa', async () => {
    const loginRes = await api().post('/api/auth/login').send({ username: 'karol', password: 'haslo123' });
    const cookie = refreshCookie(loginRes);

    const logout = await api().post('/api/auth/logout').set('Cookie', cookie);
    assert.equal(logout.status, 204);
    assert.match(logout.headers['set-cookie'][0], /refreshToken=;/);

    const res = await api().post('/api/auth/refresh').set('Cookie', cookie);
    assert.equal(res.status, 401);
  });
});
