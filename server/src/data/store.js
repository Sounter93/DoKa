import { randomUUID } from 'node:crypto';

// Dane w pamięci - znikają po restarcie serwera.
// Dostęp do nich mają tylko repozytoria (src/repositories/).
export const db = {
  users: [],
  servers: [],
  members: [],
  channels: [],
  messages: [],
  invites: [],
  conversations: [],
};

export const newId = () => randomUUID();
export const now = () => new Date().toISOString();

// Stałe id danych startowych - dzięki nim requests/doka.http działa bez kopiowania id
export const SEED = {
  karolId: '11111111-1111-4111-8111-111111111111',
  dominikaId: '22222222-2222-4222-8222-222222222222',
  olaId: '33333333-3333-4333-8333-333333333333',
  serverId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  textChannelId: 'cccccccc-cccc-4ccc-8ccc-000000000001',
  voiceChannelId: 'cccccccc-cccc-4ccc-8ccc-000000000002',
  messageId: 'eeeeeeee-eeee-4eee-8eee-000000000001',
  conversationId: 'dddddddd-dddd-4ddd-8ddd-000000000001',
  inviteCode: 'WITAJPB1',
};

function seed() {
  const t = now();
  const user = (id, username, displayName) => ({
    id, username, displayName, avatarUrl: null, status: 'available', createdAt: t, updatedAt: t,
  });
  db.users.push(
    user(SEED.karolId, 'karol', 'Karol'),
    user(SEED.dominikaId, 'dominika', 'Dominika'),
    // Ola nie należy do serwera - do testów 403/404
    user(SEED.olaId, 'ola', 'Ola'),
  );

  db.servers.push({ id: SEED.serverId, name: 'Projekt PB', ownerId: SEED.karolId, createdAt: t, updatedAt: t });
  db.members.push(
    { id: newId(), serverId: SEED.serverId, userId: SEED.karolId, role: 'owner', joinedAt: t },
    { id: newId(), serverId: SEED.serverId, userId: SEED.dominikaId, role: 'member', joinedAt: t },
  );
  db.invites.push({
    code: SEED.inviteCode, serverId: SEED.serverId, createdBy: SEED.karolId,
    createdAt: t, expiresAt: null, maxUses: null, uses: 0,
  });

  db.channels.push(
    { id: SEED.textChannelId, serverId: SEED.serverId, name: 'ogolny', type: 'text', createdAt: t, updatedAt: t },
    { id: SEED.voiceChannelId, serverId: SEED.serverId, name: 'lobby', type: 'voice', createdAt: t, updatedAt: t },
  );

  db.conversations.push({
    id: SEED.conversationId, participantIds: [SEED.karolId, SEED.dominikaId],
    createdAt: t, updatedAt: t, lastMessageAt: t,
  });

  const message = (id, fields) => ({
    id, channelId: null, conversationId: null, attachments: [],
    createdAt: t, updatedAt: t, editedAt: null, ...fields,
  });
  db.messages.push(
    message(SEED.messageId, { channelId: SEED.textChannelId, authorId: SEED.dominikaId, content: 'Witajcie w DoKa!' }),
    message(newId(), { conversationId: SEED.conversationId, authorId: SEED.karolId, content: 'Hej, robimy dziś etap 4?' }),
  );
}

seed();
