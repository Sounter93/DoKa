import { z } from 'zod';

// Domyślne komunikaty Zod po polsku (te, których nie nadpisujemy własnymi)
z.config(z.locales.pl());

// --- Wspólne elementy ---

const id = z.uuid('Niepoprawny identyfikator');
const inviteCode = z.string().regex(/^[A-Za-z0-9_-]{8}$/, 'Niepoprawny kod zaproszenia');

// Wszystkie parametry ścieżek w API; każda trasa sprawdza te, które ma
export const paramsSchema = z.object({
  id: id.optional(),
  serverId: id.optional(),
  channelId: id.optional(),
  userId: id.optional(),
  code: inviteCode.optional(),
});

const page = z.coerce.number().int().min(1).default(1);
const limit = (byDefault) => z.coerce.number().int().min(1).max(100).default(byDefault);
const q = z.string().trim().max(100).optional();

// ?sort=pole albo ?sort=-pole, tylko pola z allowlisty
const sortParam = (fields, byDefault) => z.enum(fields.flatMap((f) => [f, `-${f}`])).default(byDefault);

const listQuery = (sortFields, defaultSort) => z.object({
  q, sort: sortParam(sortFields, defaultSort), page, limit: limit(20),
});

// --- Query list ---

export const usersQuerySchema = listQuery(['username', 'displayName', 'createdAt'], 'username');
export const serversQuerySchema = listQuery(['name', 'createdAt'], 'name');
export const membersQuerySchema = listQuery(['joinedAt', 'role', 'username'], 'joinedAt');
export const channelsQuerySchema = listQuery(['name', 'type', 'createdAt'], 'name').extend({
  type: z.enum(['text', 'voice']).optional(),
});
export const conversationsQuerySchema = z.object({
  sort: sortParam(['lastMessageAt', 'createdAt'], '-lastMessageAt'), page, limit: limit(20),
});
// Wiadomości: kursor `before` (id wiadomości), najnowsze na końcu
export const messagesQuerySchema = z.object({
  before: id.optional(), limit: limit(50), q,
});

// --- Rejestracja i logowanie ---

export const registerSchema = z.object({
  username: z.string({ error: 'username jest wymagany' }).trim().min(3, 'Min. 3 znaki').max(32, 'Max. 32 znaki')
    .regex(/^[a-zA-Z0-9_]+$/, 'Tylko litery, cyfry i _'),
  // bcrypt bierze pod uwagę tylko 72 bajty hasła - dłuższe odrzucamy, zamiast po cichu obcinać
  password: z.string({ error: 'password jest wymagane' }).min(8, 'Min. 8 znaków')
    .refine((p) => Buffer.byteLength(p) <= 72, 'Max. 72 bajty'),
  displayName: z.string().trim().min(1).max(50).optional(),
});

// Przy logowaniu tylko obecność pól (400) - reguły formatu zdradzałyby, czy konto może istnieć
export const loginSchema = z.object({
  username: z.string({ error: 'username jest wymagany' }).trim().min(1, 'username jest wymagany'),
  password: z.string({ error: 'password jest wymagane' }).min(1, 'password jest wymagane'),
});

// --- Użytkownicy ---

// status = dostępność wybrana przez użytkownika; online/offline dojdzie z WebSocketem (etap 7)
export const updateUserSchema = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
  avatarUrl: z.url({ protocol: /^https?$/, error: 'Podaj adres http(s)' }).max(500).nullable().optional(),
  status: z.enum(['available', 'away', 'busy']).optional(),
}).refine((d) => Object.keys(d).length > 0, 'Podaj co najmniej jedno pole');

// --- Serwery, członkowie, zaproszenia ---

export const createServerSchema = z.object({
  name: z.string({ error: 'name jest wymagane' }).trim().min(2, 'Min. 2 znaki').max(50, 'Max. 50 znaków'),
});

export const updateServerSchema = z.object({
  name: z.string().trim().min(2).max(50),
});

// Rolę owner ma tylko twórca serwera - nie da się jej nadać
export const updateMemberSchema = z.object({
  role: z.enum(['admin', 'member'], { error: 'role: admin albo member' }),
});

export const createInviteSchema = z.object({
  expiresInHours: z.number().int().min(1).max(24 * 30).nullable().default(24 * 7),
  maxUses: z.number().int().min(1).max(1000).nullable().default(null),
});

// --- Kanały ---

const channelName = z.string().trim().min(1).max(32).regex(/^[a-z0-9-]+$/, 'Tylko małe litery, cyfry i -');

export const createChannelSchema = z.object({
  name: channelName,
  type: z.enum(['text', 'voice']).default('text'),
});

export const updateChannelSchema = z.object({
  name: channelName.optional(),
}).refine((d) => Object.keys(d).length > 0, 'Podaj co najmniej jedno pole');

// --- Wiadomości ---

// Załączniki: najpierw POST /api/attachments (plik), potem tu tylko ich id.
// Dzięki temu klient nie poda dowolnego URL-a ani fałszywego rozmiaru/typu pliku.
export const createMessageSchema = z.object({
  content: z.string().trim().max(2000).default(''),
  attachmentIds: z.array(id).max(10, 'Max. 10 załączników')
    .refine((ids) => new Set(ids).size === ids.length, 'Załączniki nie mogą się powtarzać')
    .default([]),
}).refine((d) => d.content.length > 0 || d.attachmentIds.length > 0, {
  error: 'Wiadomość musi mieć treść lub załącznik', path: ['content'],
});

export const updateMessageSchema = z.object({
  content: z.string({ error: 'content jest wymagany' }).trim().min(1, 'Wiadomość nie może być pusta').max(2000),
});

// --- Rozmowy prywatne ---

export const createConversationSchema = z.object({
  userId: id,
});
