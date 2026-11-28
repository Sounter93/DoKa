// Główny scenariusz MVP: rejestracja -> logowanie -> serwer -> zaproszenie -> kanał ->
// wiadomości z załącznikiem -> uprawnienia (401/403/404) -> rozmowa prywatna -> usunięcie serwera
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { api, bearer, login, SEED } from './setup.js';

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'); // nagłówek pliku PNG

describe('Scenariusz: serwer, zaproszenie, kanał, wiadomości', () => {
  let owner; // nowy użytkownik "marek" - właściciel serwera
  let ola; // dołącza przez zaproszenie
  let karol; // spoza serwera
  let serverId;
  let inviteCode;
  let channelId;
  let olaMessageId;

  before(async () => {
    const reg = await api().post('/api/auth/register').send({ username: 'marek', password: 'bezpieczne1' });
    assert.equal(reg.status, 201);
    owner = await login('marek', 'bezpieczne1');
    ola = await login('ola');
    karol = await login('karol');
  });

  it('tworzy serwer (właściciel = zalogowany, nie pole z body)', async () => {
    const res = await api().post('/api/servers').set(bearer(owner))
      .send({ name: 'Grupa projektowa', ownerId: SEED.karolId });
    assert.equal(res.status, 201);
    assert.equal(res.body.role, 'owner');
    assert.notEqual(res.body.ownerId, SEED.karolId);
    serverId = res.body.id;

    const mine = await api().get('/api/servers').set(bearer(owner));
    assert.deepEqual(mine.body.data.map((s) => s.name), ['Grupa projektowa']);
  });

  it('nowy serwer ma domyślny kanał "ogolny"', async () => {
    const res = await api().get(`/api/servers/${serverId}`).set(bearer(owner));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.channels.map((c) => c.name), ['ogolny']);
  });

  it('osoba spoza serwera dostaje 404 (nie zdradzamy, że serwer istnieje)', async () => {
    const res = await api().get(`/api/servers/${serverId}`).set(bearer(karol));
    assert.equal(res.status, 404);
  });

  it('zaproszenie: tworzy admin+, dołączenie 201, ponowne 409', async () => {
    const invite = await api().post(`/api/servers/${serverId}/invites`).set(bearer(owner)).send({ maxUses: 5 });
    assert.equal(invite.status, 201);
    inviteCode = invite.body.code;

    const join = await api().post(`/api/invites/${inviteCode}/join`).set(bearer(ola));
    assert.equal(join.status, 201);
    assert.equal(join.body.role, 'member');
    assert.equal(join.body.server.id, serverId);

    const again = await api().post(`/api/invites/${inviteCode}/join`).set(bearer(ola));
    assert.equal(again.status, 409);
  });

  it('członek nie może tworzyć zaproszeń ani kanałów (403)', async () => {
    const invite = await api().post(`/api/servers/${serverId}/invites`).set(bearer(ola)).send({});
    assert.equal(invite.status, 403);
    const channel = await api().post(`/api/servers/${serverId}/channels`).set(bearer(ola)).send({ name: 'nowy' });
    assert.equal(channel.status, 403);
  });

  it('właściciel tworzy kanał; duplikat nazwy -> 409', async () => {
    const res = await api().post(`/api/servers/${serverId}/channels`).set(bearer(owner)).send({ name: 'projekt' });
    assert.equal(res.status, 201);
    channelId = res.body.id;

    const dup = await api().post(`/api/servers/${serverId}/channels`).set(bearer(owner)).send({ name: 'projekt' });
    assert.equal(dup.status, 409);
  });

  it('upload załącznika i wiadomość z attachmentIds', async () => {
    const upload = await api().post('/api/attachments').set(bearer(ola))
      .attach('file', PNG, { filename: 'zdjęcie.png', contentType: 'image/png' });
    assert.equal(upload.status, 201);
    assert.equal(upload.body.name, 'zdjęcie.png');
    assert.equal(upload.body.mimeType, 'image/png');
    assert.match(upload.body.url, /^\/uploads\/[0-9a-f-]{36}\.png$/);

    const file = await api().get(upload.body.url);
    assert.equal(file.status, 200);
    assert.equal(file.headers['content-type'], 'image/png');

    const message = await api().post(`/api/channels/${channelId}/messages`).set(bearer(ola))
      .send({ content: 'Zrzut ekranu', attachmentIds: [upload.body.id] });
    assert.equal(message.status, 201);
    assert.equal(message.body.author.username, 'ola');
    assert.deepEqual(message.body.attachments, [upload.body]);
    olaMessageId = message.body.id;

    // Ten sam załącznik drugi raz albo cudzy -> 400
    const reused = await api().post(`/api/channels/${channelId}/messages`).set(bearer(ola))
      .send({ attachmentIds: [upload.body.id] });
    assert.equal(reused.status, 400);
    assert.equal(reused.body.error.code, 'INVALID_ATTACHMENT');
  });

  it('upload: niedozwolony typ pliku -> 400, brak pliku -> 400, bez logowania -> 401', async () => {
    const badType = await api().post('/api/attachments').set(bearer(ola))
      .attach('file', Buffer.from('MZ'), { filename: 'program.exe', contentType: 'application/x-msdownload' });
    assert.equal(badType.status, 400);
    assert.equal(badType.body.error.code, 'INVALID_FILE_TYPE');

    const noFile = await api().post('/api/attachments').set(bearer(ola));
    assert.equal(noFile.status, 400);

    const anonymous = await api().post('/api/attachments')
      .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' });
    assert.equal(anonymous.status, 401);
  });

  it('edycja cudzej wiadomości -> 403, usunięcie przez właściciela serwera -> 204', async () => {
    const edit = await api().patch(`/api/messages/${olaMessageId}`).set(bearer(owner)).send({ content: 'zmiana' });
    assert.equal(edit.status, 403);

    const ownEdit = await api().patch(`/api/messages/${olaMessageId}`).set(bearer(ola)).send({ content: 'Poprawione' });
    assert.equal(ownEdit.status, 200);
    assert.ok(ownEdit.body.editedAt);

    const remove = await api().delete(`/api/messages/${olaMessageId}`).set(bearer(owner));
    assert.equal(remove.status, 204);
    const gone = await api().patch(`/api/messages/${olaMessageId}`).set(bearer(ola)).send({ content: 'x' });
    assert.equal(gone.status, 404);
  });

  it('wiadomości: paginacja kursorem i wyszukiwanie', async () => {
    for (const content of ['pierwsza', 'druga', 'trzecia ŻÓŁW']) {
      await api().post(`/api/channels/${channelId}/messages`).set(bearer(owner)).send({ content });
    }
    const page1 = await api().get(`/api/channels/${channelId}/messages?limit=2`).set(bearer(ola));
    assert.deepEqual(page1.body.data.map((m) => m.content), ['druga', 'trzecia ŻÓŁW']);
    assert.equal(page1.body.meta.hasMore, true);

    const page2 = await api().get(`/api/channels/${channelId}/messages?limit=2&before=${page1.body.meta.nextCursor}`)
      .set(bearer(ola));
    assert.deepEqual(page2.body.data.map((m) => m.content), ['pierwsza']);
    assert.equal(page2.body.meta.hasMore, false);

    // Wyszukiwanie bez rozróżniania wielkości liter, także polskich znaków
    const search = await api().get(`/api/channels/${channelId}/messages?q=żółw`).set(bearer(ola));
    assert.deepEqual(search.body.data.map((m) => m.content), ['trzecia ŻÓŁW']);

    // % w zapytaniu to zwykły znak, a nie "dowolny tekst"
    const percent = await api().get(`/api/channels/${channelId}/messages?q=%25`).set(bearer(ola));
    assert.equal(percent.body.data.length, 0);
  });

  it('walidacja query: limit poza zakresem i nieznane pole sortowania -> 400', async () => {
    const limit = await api().get(`/api/servers/${serverId}/members?limit=-5`).set(bearer(owner));
    assert.equal(limit.status, 400);
    const sort = await api().get('/api/users?sort=password_hash').set(bearer(owner));
    assert.equal(sort.status, 400);
  });

  it('członkowie: sortowanie po roli i zmiana roli przez właściciela', async () => {
    const promote = await api().patch(`/api/servers/${serverId}/members/${SEED.olaId}`).set(bearer(owner))
      .send({ role: 'admin' });
    assert.equal(promote.status, 200);
    assert.equal(promote.body.role, 'admin');

    const members = await api().get(`/api/servers/${serverId}/members?sort=-role`).set(bearer(ola));
    assert.deepEqual(members.body.data.map((m) => m.role), ['owner', 'admin']);
  });

  it('tylko właściciel usuwa serwer; usunięcie kasuje kanały kaskadowo', async () => {
    const byAdmin = await api().delete(`/api/servers/${serverId}`).set(bearer(ola));
    assert.equal(byAdmin.status, 403);

    const byOwner = await api().delete(`/api/servers/${serverId}`).set(bearer(owner));
    assert.equal(byOwner.status, 204);

    const channel = await api().get(`/api/channels/${channelId}/messages`).set(bearer(owner));
    assert.equal(channel.status, 404);
    const join = await api().post(`/api/invites/${inviteCode}/join`).set(bearer(karol));
    assert.equal(join.status, 404);
  });
});

describe('Scenariusz: wiadomości prywatne', () => {
  let dominika;
  let ola;
  let karol;
  let conversationId;

  before(async () => {
    [dominika, ola, karol] = await Promise.all([login('dominika'), login('ola'), login('karol')]);
  });

  it('otwarcie rozmowy: 201 nowa, 200 istniejąca (w obie strony)', async () => {
    const created = await api().post('/api/conversations').set(bearer(ola)).send({ userId: SEED.dominikaId });
    assert.equal(created.status, 201);
    conversationId = created.body.id;

    const existing = await api().post('/api/conversations').set(bearer(dominika)).send({ userId: SEED.olaId });
    assert.equal(existing.status, 200);
    assert.equal(existing.body.id, conversationId);
  });

  it('rozmowa z samym sobą -> 400', async () => {
    const res = await api().post('/api/conversations').set(bearer(ola)).send({ userId: SEED.olaId });
    assert.equal(res.status, 400);
  });

  it('wiadomość prywatna aktualizuje lastMessageAt; osoba trzecia dostaje 404', async () => {
    const message = await api().post(`/api/conversations/${conversationId}/messages`).set(bearer(ola))
      .send({ content: 'Cześć!' });
    assert.equal(message.status, 201);

    const conversation = await api().get(`/api/conversations/${conversationId}`).set(bearer(dominika));
    assert.equal(conversation.body.lastMessageAt, message.body.createdAt);

    const outsider = await api().get(`/api/conversations/${conversationId}/messages`).set(bearer(karol));
    assert.equal(outsider.status, 404);
  });

  it('lista rozmów posortowana od ostatniej wiadomości', async () => {
    const res = await api().get('/api/conversations').set(bearer(dominika));
    assert.equal(res.status, 200);
    assert.equal(res.body.data[0].id, conversationId);
    assert.equal(res.body.data.length, 2); // + rozmowa z danych startowych (z Karolem)
  });
});

describe('Profil użytkownika', () => {
  it('edycja własnego profilu 200, cudzego 403; wyszukiwanie użytkowników', async () => {
    const token = await login('dominika');
    const own = await api().patch(`/api/users/${SEED.dominikaId}`).set(bearer(token)).send({ status: 'busy' });
    assert.equal(own.status, 200);
    assert.equal(own.body.status, 'busy');

    const other = await api().patch(`/api/users/${SEED.karolId}`).set(bearer(token)).send({ status: 'away' });
    assert.equal(other.status, 403);

    const search = await api().get('/api/users?q=DOM').set(bearer(token));
    assert.deepEqual(search.body.data.map((u) => u.username), ['dominika']);
    assert.equal(search.body.data[0].passwordHash, undefined);
  });
});
