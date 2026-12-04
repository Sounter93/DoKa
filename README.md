# DoKa

Aplikacja do komunikacji grupowej w stylu Discorda, z interfejsem inspirowanym TeamSpeakiem. Serwery z kanałami tekstowymi i głosowymi, wiadomości, obrazki i rozmowy prywatne.

## Zespół

- Karol Paszkowski
- Dominika Redźko

Kod przygotowujemy wspólnie, bez podziału na role i obszary.

## Funkcje (MVP)

- [x] Rejestracja i logowanie *(API + UI: bcrypt, JWT access + refresh token, przywrócenie sesji po odświeżeniu strony)*
- [x] Serwery i dołączanie przez kod zaproszenia *(API + UI, także link `/invite/:kod`)*
- [x] Kanały tekstowe: tworzenie, edycja, usuwanie *(API + UI)*
- [x] Wiadomości: wysyłanie, edycja, usuwanie *(API + UI)*
- [x] Obrazki i pliki w wiadomościach *(API: upload `multer`, max 5 MB; UI: wybór plików, podgląd obrazków w wiadomości)*
- [x] Wiadomości prywatne *(API + UI)*
- [x] Wyszukiwanie wiadomości, serwerów, użytkowników i członków *(UI: wiadomości, członkowie, użytkownicy)*
- [x] Role w serwerze: właściciel, admin, członek *(API + UI)*
- [ ] Lista członków ze statusem online *(lista i status dostępności są, online/offline z WebSocketem w etapie 7)*

**Rozszerzenie techniczne:** wiadomości na żywo (WebSocket / Socket.IO) i kanały głosowe (WebRTC).

## Technologie

- Backend: Node.js 22.9+ (testowane na 24), Express 5, Zod (walidacja), helmet, express-rate-limit, Swagger UI (`swagger-ui-express` + `yaml`)
- Baza danych: SQLite (`better-sqlite3`)
- Uwierzytelnianie: `bcrypt` (hasła), `jsonwebtoken` (JWT), `cookie-parser` (refresh token w ciasteczku)
- Upload plików: `multer` *(spoza wykładów – standardowe rozwiązanie dla `multipart/form-data` w Express)*
- Testy: `node:test` + `supertest`
- Frontend: Vue 3 (`<script setup>`), Vite, Vue Router, Pinia, własne style CSS (bez biblioteki UI), oxlint + ESLint

## Uruchomienie

```bash
cd server
npm install
cp .env.example .env      # w PowerShell: Copy-Item .env.example .env
```

W pliku `.env` uzupełnij **dwa różne** sekrety `JWT_ACCESS_SECRET` i `JWT_REFRESH_SECRET`. Bez nich serwer nie wystartuje. Każdy sekret wygenerujesz poleceniem:

```bash
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

```bash
npm run dev        # serwer z automatycznym restartem; przy pierwszym starcie tworzy bazę z danymi startowymi
npm test           # automatyczne testy scenariuszy API (baza w pamięci, nie rusza db/doka.sqlite)
npm run db:reset   # usuwa bazę i tworzy ją od nowa z danymi startowymi
```

- API: `http://localhost:3000/api`, sprawdzenie: `http://localhost:3000/api/health`
- Dokumentacja Swagger: `http://localhost:3000/api/docs` (token z `POST /auth/login` wklej w *Authorize*)
- Testy ręczne: `server/requests/doka.http` (VS Code + REST Client; najpierw zapytania „Logowanie”)

Frontend (w drugim terminalu, backend musi działać):

```bash
cd client
npm install
npm run dev        # aplikacja: http://localhost:5173
npm run lint       # oxlint + ESLint
npm run build      # wersja produkcyjna w client/dist
```

Serwer Vite przekierowuje (proxy) `/api` i `/uploads` na `http://localhost:3000`. Dzięki temu przeglądarka widzi frontend i API pod jednym adresem: ciasteczko z refresh tokenem działa bez dodatkowej konfiguracji, a obrazków z `/uploads` nie blokuje nagłówek `Cross-Origin-Resource-Policy` z `helmet()`. Frontend wymaga Node `^22.18` lub `>=24.12` (wymaganie Vite 8).

`.env` jest wczytywany przez wbudowaną opcję Node `--env-file-if-exists` (bez pakietu `dotenv`).

| Zmienna | Domyślnie | Opis |
| --- | --- | --- |
| `PORT` | `3000` | port API |
| `NODE_ENV` | – | `production` ukrywa szczegóły błędów 500 i włącza `secure` dla ciasteczka |
| `DB_PATH` | `./db/doka.sqlite` | plik bazy (względem `server/`) |
| `UPLOADS_DIR` | `./uploads` | katalog na załączniki |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | – (wymagane) | sekrety podpisu tokenów |
| `CORS_ORIGIN` | `http://localhost:5173` | adres(y) frontendu, oddzielone przecinkami |
| `AUTH_RATE_LIMIT` | `10` | prób logowania/rejestracji z jednego IP na 15 min |

### Konta startowe

Hasło wszystkich kont: `haslo123` (dane z `server/db/seed.sql`).

| Użytkownik | id | Rola w serwerze „Projekt PB” |
| --- | --- | --- |
| karol | `11111111-1111-4111-8111-111111111111` | owner |
| dominika | `22222222-2222-4222-8222-222222222222` | member |
| ola | `33333333-3333-4333-8333-333333333333` | – (może dołączyć kodem `WITAJPB1`) |

### Logowanie (JWT)

1. `POST /api/auth/login` zwraca `{ accessToken, user }` i ustawia ciasteczko `refreshToken` (`httpOnly`, `SameSite=Strict`, ścieżka `/api/auth`, 7 dni).
2. Chronione trasy wymagają nagłówka `Authorization: Bearer <accessToken>`. Access token jest ważny 15 min.
3. Po `401 TOKEN_EXPIRED` klient wywołuje `POST /api/auth/refresh`. Dostaje nowy access token i nowy refresh token (rotacja). Ponowne użycie starego refresh tokenu unieważnia wszystkie sesje użytkownika.
4. `POST /api/auth/logout` unieważnia refresh token w bazie i usuwa ciasteczko.

## Struktura projektu

```
DoKa/
├─ server/
│  ├─ .env.example         # wzór zmiennych środowiskowych (bez sekretów)
│  ├─ db/
│  │  ├─ schema.sql        # tabele, klucze obce, indeksy
│  │  ├─ seed.sql          # dane startowe
│  │  └─ reset.js          # npm run db:reset
│  ├─ docs/openapi.yaml    # specyfikacja API (Swagger)
│  ├─ src/
│  │  ├─ app.js            # konfiguracja Express, middleware, trasy
│  │  ├─ server.js         # start i łagodne zamknięcie serwera
│  │  ├─ config.js         # zmienne środowiskowe (sprawdzenie sekretów)
│  │  ├─ db/connection.js  # jedno połączenie SQLite, foreign_keys = ON, transakcje
│  │  ├─ routes/           # mapowanie endpointów na middleware i kontrolery
│  │  ├─ controllers/      # logika żądań i reguły biznesowe (bez SQL)
│  │  ├─ repositories/     # jedyne miejsce z SQL
│  │  ├─ middleware/       # logowanie, walidacja, JWT, uprawnienia, upload, 404, błędy
│  │  ├─ validation/       # schematy Zod (body, query, params)
│  │  └─ utils/            # HttpError, tokeny JWT, sortowanie/wyszukiwanie/paginacja w SQL
│  ├─ test/                # testy automatyczne (node:test + supertest)
│  └─ requests/doka.http   # testy ręczne API
├─ client/                 # frontend Vue 3 (Vite)
│  ├─ vite.config.js       # proxy /api i /uploads -> localhost:3000
│  └─ src/
│     ├─ main.js           # createApp + Pinia + Router
│     ├─ App.vue           # przekierowanie na logowanie po utracie sesji
│     ├─ api/              # fetch: http.js (token, res.ok, ApiError, auto-refresh) + moduły zasobów
│     ├─ stores/           # Pinia: auth (użytkownik, access token w pamięci), servers (serwery, kanały, rola)
│     ├─ composables/      # useMessages - lista, kursor, wyszukiwanie, wysyłanie, edycja, usuwanie
│     ├─ router/           # trasy nazwane, meta.requiresAuth/guestOnly, beforeEach
│     ├─ layouts/          # AppLayout - pasek serwerów + widok trasy
│     ├─ views/            # Login, Register, Home, Server, Channel, Dm, Profile, Invite, NotFound
│     ├─ components/       # ServerList, ChannelTree, ChatPanel, MessageList/Item/Input, MemberList, dialogi
│     ├─ utils/            # formatowanie dat/rozmiarów, bezpieczny ?redirect=
│     └─ assets/main.css   # zmienne CSS (ciemny motyw) i wspólne klasy
└─ README.md
```

## API

Wszystkie odpowiedzi w JSON. Błędy mają jeden format:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Niepoprawne dane", "details": [{ "field": "name", "message": "Min. 2 znaki" }] } }
```

Listy zwracają `{ data, meta }`:
- **strony** (`?page=1&limit=20`, limit 1–100): `meta: { page, limit, total, pages }`;
- **wiadomości** (kursor `?before=<id>&limit=50`, najnowsze na końcu): `meta: { limit, hasMore, nextCursor }`.

Sortowanie: `?sort=pole` (rosnąco) lub `?sort=-pole` (malejąco), tylko pola z listy przy danym endpoincie. Wyszukiwanie: `?q=`.

| Metoda | Ścieżka | Opis | Kto |
| --- | --- | --- | --- |
| GET | /api/health | Status serwera | każdy |
| GET | /api/docs | Dokumentacja Swagger | każdy |
| POST | /api/auth/register | Rejestracja (`username`, `password` min. 8 znaków, `displayName`) | każdy |
| POST | /api/auth/login | Logowanie → `{ accessToken, user }` + ciasteczko `refreshToken` | każdy |
| POST | /api/auth/refresh | Nowy access token (rotacja refresh tokenu) | ciasteczko |
| POST | /api/auth/logout | Wylogowanie (unieważnia refresh token) | ciasteczko |
| GET | /api/auth/me | Zalogowany użytkownik | zalogowany |
| GET | /api/users | Lista (`?q=&sort=username\|displayName\|createdAt&page=&limit=`) | zalogowany |
| GET, PATCH | /api/users/:id | Użytkownik / edycja profilu (displayName, avatarUrl, status) | zalogowany / tylko on sam |
| GET, POST | /api/servers | Moje serwery (`?q=&sort=name\|createdAt`) / nowy serwer | zalogowany |
| GET | /api/servers/:id | Serwer z kanałami i moją rolą | członek |
| PATCH, DELETE | /api/servers/:id | Zmiana nazwy / usunięcie | admin+ / owner |
| GET | /api/servers/:id/members | Członkowie (`?q=&sort=joinedAt\|role\|username`) | członek |
| PATCH | /api/servers/:id/members/:userId | Zmiana roli (`admin\|member`) | owner |
| DELETE | /api/servers/:id/members/:userId | Wyjście z serwera / wyrzucenie | sam siebie / admin+ |
| POST | /api/servers/:id/invites | Nowy kod (`expiresInHours`, `maxUses`) | admin+ |
| POST | /api/invites/:code/join | Dołączenie przez kod | zalogowany |
| GET, POST | /api/servers/:serverId/channels | Kanały (`?type=text\|voice&q=&sort=name\|type\|createdAt`) / nowy kanał | członek / admin+ |
| PATCH, DELETE | /api/channels/:id | Zmiana nazwy / usunięcie kanału | admin+ |
| POST | /api/attachments | Upload pliku (`multipart/form-data`, pole `file`, max 5 MB: png, jpg, gif, webp, pdf, txt) | zalogowany |
| GET | /uploads/:plik | Wgrany plik (adres z pola `url` załącznika) | każdy z adresem |
| GET, POST | /api/channels/:channelId/messages | Wiadomości (`?before=&limit=&q=`) / nowa wiadomość (`content`, `attachmentIds`) | członek |
| PATCH | /api/messages/:id | Edycja treści | autor |
| DELETE | /api/messages/:id | Usunięcie | autor; w kanale także admin+ |
| GET, POST | /api/conversations | Moje rozmowy (`?sort=lastMessageAt\|createdAt`) / otwarcie rozmowy `{ userId }` | zalogowany |
| GET | /api/conversations/:id | Rozmowa | uczestnik |
| GET, POST | /api/conversations/:id/messages | Wiadomości prywatne / nowa wiadomość | uczestnik |

Kody odpowiedzi: 200, 201 (utworzono), 204 (usunięto), 400 (walidacja), 401 (brak/nieważny/wygasły token, błędny login lub hasło), 403 (brak uprawnień), 404 (brak zasobu lub brak dostępu), 409 (konflikt), 410 (zaproszenie wygasło), 413 (za duże body lub plik), 429 (za dużo prób logowania), 500.

**Znane ograniczenia (do etapu 7/8):** pliki z `/uploads` są dostępne dla każdego, kto zna losowy adres (tak działają `<img src>` bez nagłówka `Authorization`). Pliki usuniętych wiadomości oraz pliki wgrane, ale niedołączone do wiadomości, zostają na dysku. Sortowanie po nazwach w SQLite nie zna polskiego alfabetu (np. „ą” po „z”).

## Dziennik postępów

### Etap 6 – Frontend Vue + integracja z API (20.12.2026, prace 4.12.2026)
- Projekt `client/` z `create-vue` (Vue 3, Vue Router, Pinia, ESLint + oxlint), proxy Vite dla `/api` i `/uploads`. Backend bez zmian.
- Warstwa API `src/api/http.js`: nagłówek `Authorization`, sprawdzanie `res.ok`, `ApiError` z `code/message/details` (błędy przypisane do pól formularza), po `401 TOKEN_EXPIRED` jedno wspólne `POST /auth/refresh` i ponowienie żądania, `FormData` bez `Content-Type`. Osobne moduły dla każdego zasobu.
- Pinia: store `auth` (użytkownik i access token tylko w pamięci, `init()` przywraca sesję z ciasteczka po F5, logowanie, rejestracja z automatycznym zalogowaniem, wylogowanie, edycja profilu) i store `servers` (moje serwery, otwarty serwer z kanałami i rolą, CRUD kanałów, zaproszenia, wyjście i usunięcie serwera).
- Router: trasy nazwane `login`, `register`, `home`, `server` → `channel`, `dm`, `profile`, `invite`, `notFound`. `beforeEach` czeka na `auth.init()` i obsługuje `meta.requiresAuth`/`guestOnly`, a `?redirect=` po logowaniu przyjmuje tylko ścieżki wewnętrzne. Zmianę `:serverId` i `:conversationId` obsługuje `watch`.
- Layout w stylu TeamSpeaka: pasek serwerów, drzewo kanałów (tekstowe/głosowe), panel czatu i lista członków pogrupowana według ról.
- Scenariusze w UI: rejestracja i logowanie, tworzenie serwera, zaproszenia (kod + link z kopiowaniem), dołączanie kodem lub linkiem, kanały CRUD (tylko admin+), wiadomości (wysyłanie z załącznikami, edycja przez autora, usuwanie przez autora lub admina, „Załaduj starsze” kursorem, wyszukiwanie z debounce 300 ms), zmiana ról i wyrzucanie członków, rozmowy prywatne (wyszukiwanie użytkownika), profil (nazwa, awatar, status).
- UX: `isLoading`/`error` w każdym widoku, walidacja formularzy według reguł backendu, komunikaty z API, treść wiadomości tylko przez `{{ }}`.
- Weryfikacja: `npm run lint` i `npm run build` bez błędów, backend `npm test` 33/33. Scenariusz 36 żądań przez proxy Vite (osobna baza tymczasowa) potwierdził kontrakt API używany przez frontend.
- **Odstępstwa od planu:**
  - wiadomości w composable `useMessages`, a nie w store (zgodnie z decyzją: store'y `messages`/`dm` w etapie 7);
  - nowe wiadomości innych osób pojawiają się po przycisku „Odśwież” lub zmianie kanału, bez pollingu (na żywo z WebSocketem w etapie 7);
  - załączniki już teraz przez `<input type="file">`; podgląd przed wysłaniem, przeciąganie i wklejanie w etapie 7;
  - dodatkowe komponenty spoza listy planu: `AppSidebar`, `AuthCard`, `FormField`, `UserAvatar`, `ChatPanel` (wspólny dla kanału i DM), `AddServerDialog`, `ServerSettingsDialog`, `NewConversationDialog`; formularz serwera jest w `AddServerDialog` (zamiast osobnego `ServerForm`);
  - potwierdzenia usuwania przez `window.confirm` (własne okna w etapie 7);
  - create-vue dodał `oxlint` obok ESLint i wymaga Node `^22.18 || >=24.12`;
  - kanały głosowe w UI pokazują tylko informację (WebRTC opcjonalnie w etapie 7); lista członków chowa się poniżej 900 px szerokości (pełna responsywność w etapie 7);
  - scenariusze end-to-end trzeba jeszcze przejść ręcznie w przeglądarce.

### Etap 5 – Baza danych, uwierzytelnianie, finalizacja backendu (29.11.2026)
- SQLite (`better-sqlite3`): `db/schema.sql` (9 tabel, klucze obce z `ON DELETE CASCADE`, `UNIQUE`, `CHECK`, indeksy), `db/seed.sql`, jedno połączenie z `foreign_keys = ON` w `src/db/connection.js`, `npm run db:reset`. Dane przetrwają restart serwera.
- Repozytoria przepisane na SQL. Zapytania mają tylko parametry `?`, `ORDER BY` pochodzi z allowlisty z tie-breakerem, paginacja przez `COUNT(*)` + `LIMIT/OFFSET`, a wiadomości przez kursor `(created_at, rowid)`. Wyszukiwanie `LIKE` escapuje `%` i `_`, a funkcja `lower_pl` obsługuje polskie znaki. Wieloetapowe zapisy (nowy serwer, dołączenie przez zaproszenie, wiadomość z załącznikami, rotacja tokenu) idą w transakcjach.
- Rejestracja i logowanie: `bcrypt` (koszt 10), 409 przy zajętym loginie, 201 bez hasła, ten sam komunikat 401 dla złego loginu i hasła (także ten sam czas odpowiedzi).
- JWT: access token na 15 min (`sub`, `username`), refresh token na 7 dni z osobnym sekretem w ciasteczku `httpOnly` + `SameSite=Strict`, allowlista w tabeli `refresh_tokens`, rotacja, wykrywanie ponownego użycia, wylogowanie.
- `authenticateToken` zastąpił tymczasowy `X-User-Id`; `POST /api/users` usunięty (zastępuje go `POST /api/auth/register`).
- Upload załączników (`multer`): `POST /api/attachments` (5 MB, allowlista typów, losowe nazwy plików), wiadomości przyjmują `attachmentIds` (tylko własne, nieużyte pliki), pliki serwowane z `/uploads`.
- Bezpieczeństwo: `express-rate-limit` na logowaniu i rejestracji (429), CORS z `CORS_ORIGIN` i `credentials: true`, sekrety tylko w `.env` (wzór w `.env.example`, start bez sekretów kończy się błędem).
- Testy automatyczne: `npm test` (`node:test` + `supertest`, baza w pamięci), 33 testy scenariuszy: auth, refresh i wylogowanie, 401/403/404/409/429, serwer → zaproszenie → kanał → wiadomość z załącznikiem, paginacja i wyszukiwanie, rozmowy prywatne, kaskadowe usuwanie.
- Swagger (`bearerAuth`, sekcje Auth i Attachments), `doka.http` z logowaniem i tokenami ze zmiennych, README.
- **Odstępstwa od planu i wykładów:**
  - id jako UUID w kolumnie `TEXT` (a nie `INTEGER AUTOINCREMENT`), żeby zachować kontrakt API z etapu 4;
  - daty zapisywane jako ISO z JS, a nie `datetime('now')` (ten sam format co w etapie 4);
  - `.env` wczytywany przez `node --env-file-if-exists` zamiast pakietu `dotenv`;
  - zmiana kontraktu wiadomości: `attachments: [{ url, ... }]` → upload + `attachmentIds`;
  - role nie trafiają do JWT, bo w DoKa zależą od serwera i są sprawdzane w bazie przy każdym żądaniu;
  - `lastSeenAt` (status online) przesunięty do etapu 7, razem z WebSocketem;
  - pozostałości w katalogu głównym (`package.json`, `package-lock.json`) zostają na razie bez zmian.

### Etap 4 – Kompletne API + Swagger (15.11.2026)
- Warstwa `repositories/`: kontrolery nie korzystają już bezpośrednio z danych w pamięci (w etapie 5 podmieniamy tylko repozytoria na SQLite).
- Walidacja `params` (UUID, kod zaproszenia) i `query` (Zod): `page ≥ 1`, `limit` 1–100, enumy filtrów, allowlista `sort`. Naprawiony `?limit=-5`.
- Tymczasowa tożsamość `X-User-Id` → `req.user`. `ownerId` i `authorId` ustawia serwer, a nie body (ochrona przed mass assignment).
- Członkostwo i role (`owner/admin/member`), zaproszenia z ważnością i limitem użyć, uprawnienia ABAC: 403 przy braku roli, 404 dla osób spoza serwera.
- Profil użytkownika (`PATCH /api/users/:id`), wyszukiwanie użytkowników, `updatedAt` na zasobach.
- Wiadomości prywatne (`conversations`), model załączników (url, name, mimeType, size).
- Listy w formacie `{ data, meta }`: sortowanie z tie-breakerem, paginacja `page/limit`, kursor `before` dla wiadomości.
- Swagger UI pod `/api/docs` (ręczna specyfikacja `docs/openapi.yaml`), `helmet()`, `express.json({ limit: '100kb' })`, 413 przy za dużym body, w produkcji błędy 500 bez szczegółów.
- `doka.http` przepisany na stałe id danych startowych, z przypadkami poprawnymi i błędnymi.
- **Odstępstwa od planu:**
  - dodany `GET /api/conversations/:id`;
  - kod 410 dla wygasłego zaproszenia;
  - `status` w profilu to dostępność wybrana przez użytkownika (`available/away/busy`), a online/offline dojdzie z WebSocketem w etapie 7;
  - wiadomości sortowane stabilnie po `createdAt` (bez tie-breakera po losowym id, żeby zachować kolejność wysłania);
  - Swagger UI zamontowany przed `helmet()` (domyślne CSP może blokować jego skrypty);
  - nieusunięte zbędne `package.json`, `package-lock.json` i `node_modules` w katalogu głównym (do ręcznego usunięcia).

### Etap 3 – Podstawowe API (25.10.2026)
- Inicjalizacja backendu: Node.js + Express 5, moduły ES.
- Middleware: logowanie żądań, CORS, parsowanie JSON, walidacja Zod, obsługa 404 i błędów.
- Endpointy REST dla użytkowników, serwerów, kanałów i wiadomości; dane w pamięci z danymi startowymi.
- Testy ręczne w pliku `server/requests/doka.http`.

### Etap 2 – Koncepcja (18.10.2026)
- Wybór tematu, wymagania MVP, podział zadań, model danych, makiety, utworzenie repozytorium.
