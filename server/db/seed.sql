-- Dane startowe DoKa. Stałe id pozwalają używać requests/doka.http bez kopiowania id.
-- Hasło wszystkich kont: haslo123 (hashe bcrypt, koszt 10)

INSERT INTO users (id, username, password_hash, display_name, status, created_at, updated_at) VALUES
  ('11111111-1111-4111-8111-111111111111', 'karol',
   '$2b$10$YP2A04lHhhrqhUpCRswFKu2Qq5ZyQYpeeNZb.YESfLS1RdVvZrcgu', 'Karol', 'available',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('22222222-2222-4222-8222-222222222222', 'dominika',
   '$2b$10$AtwpLK8MGI95x6XVHVtd4eOTnu.tTh7cDG3Se4jMFhIN9mZFJkXEW', 'Dominika', 'available',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- Ola nie należy do serwera - do testów 403/404
  ('33333333-3333-4333-8333-333333333333', 'ola',
   '$2b$10$EISB4v64KbpopWOcip6fHuKI018J22KsOpQfqfB8.Al12rECJf78m', 'Ola', 'available',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO servers (id, name, owner_id, created_at, updated_at) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Projekt PB', '11111111-1111-4111-8111-111111111111',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO members (id, server_id, user_id, role, joined_at) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   '11111111-1111-4111-8111-111111111111', 'owner', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   '22222222-2222-4222-8222-222222222222', 'member', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO invites (code, server_id, created_by, created_at, expires_at, max_uses, uses) VALUES
  ('WITAJPB1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), NULL, NULL, 0);

INSERT INTO channels (id, server_id, name, type, created_at, updated_at) VALUES
  ('cccccccc-cccc-4ccc-8ccc-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'ogolny', 'text',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('cccccccc-cccc-4ccc-8ccc-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'lobby', 'voice',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO conversations (id, user_a_id, user_b_id, created_at, updated_at, last_message_at) VALUES
  ('dddddddd-dddd-4ddd-8ddd-000000000001', '11111111-1111-4111-8111-111111111111',
   '22222222-2222-4222-8222-222222222222', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO messages (id, channel_id, conversation_id, author_id, content, created_at, updated_at) VALUES
  ('eeeeeeee-eeee-4eee-8eee-000000000001', 'cccccccc-cccc-4ccc-8ccc-000000000001', NULL,
   '22222222-2222-4222-8222-222222222222', 'Witajcie w DoKa!',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('eeeeeeee-eeee-4eee-8eee-000000000002', NULL, 'dddddddd-dddd-4ddd-8ddd-000000000001',
   '11111111-1111-4111-8111-111111111111', 'Hej, robimy dziś etap 5?',
   strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
