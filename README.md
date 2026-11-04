# DoKa

Aplikacja do komunikacji grupowej w stylu Discorda, z interfejsem inspirowanym TeamSpeakiem. Serwery z kanałami tekstowymi i głosowymi, wiadomości, obrazki i rozmowy prywatne.

## Zespół

- Karol Paszkowski
- Dominika Redźko

Kod przygotowujemy wspólnie, bez podziału na role i obszary.

## Funkcje (MVP)

- [ ] Rejestracja i logowanie *(na razie tymczasowo: `POST /api/users` + nagłówek `X-User-Id`)*
- [x] Serwery i dołączanie przez kod zaproszenia *(API w pamięci)*
- [x] Kanały tekstowe: tworzenie, edycja, usuwanie *(API w pamięci)*
- [x] Wiadomości: wysyłanie, edycja, usuwanie *(API w pamięci)*
- [ ] Obrazki i pliki w wiadomościach *(jest model załącznika, upload w etapie 5)*
- [x] Wiadomości prywatne *(API w pamięci)*
- [x] Wyszukiwanie wiadomości, serwerów, użytkowników i członków
- [x] Role w serwerze: właściciel, admin, członek *(API w pamięci)*
- [ ] Lista członków ze statusem online *(lista i status dostępności są, online/offline z WebSocketem)*

**Rozszerzenie techniczne:** wiadomości na żywo (WebSocket / Socket.IO) i kanały głosowe (WebRTC).

## Technologie

- Backend: Node.js 22, Express 5, Zod (walidacja), helmet, Swagger UI (`swagger-ui-express` + `yaml`)
- Baza danych: SQLite *(od etapu 5)*
- Frontend: Vue 3, Vue Router, Pinia *(od etapu 6)*

## Uruchomienie

```bash
cd server
npm install
npm run dev
```

- API: `http://localhost:3000/api`, sprawdzenie: `http://localhost:3000/api/health`
- Dokumentacja Swagger: `http://localhost:3000/api/docs`
- Testy ręczne: `server/requests/doka.http` (VS Code + REST Client)

### Tymczasowe logowanie (do etapu 5)

Do czasu wprowadzenia JWT zalogowanego użytkownika wskazuje nagłówek `X-User-Id`. Bez niego działają tylko `GET /api/health`, `POST /api/users` i `/api/docs`.

| Użytkownik | `X-User-Id` | Rola w serwerze „Projekt PB” |
| --- | --- | --- |
| karol | `11111111-1111-4111-8111-111111111111` | owner |
| dominika | `22222222-2222-4222-8222-222222222222` | member |
| ola | `33333333-3333-4333-8333-333333333333` | – (może dołączyć kodem `WITAJPB1`) |

Dane są w pamięci, więc po restarcie serwera wracają do stanu startowego.

## Struktura projektu

```
DoKa/
├─ server/
│  ├─ docs/openapi.yaml    # specyfikacja API (Swagger)
│  ├─ src/
│  │  ├─ app.js            # konfiguracja Express, middleware, trasy
│  │  ├─ server.js         # start serwera
│  │  ├─ routes/           # mapowanie endpointów na middleware i kontrolery
│  │  ├─ controllers/      # logika żądań i reguły biznesowe
│  │  ├─ repositories/     # jedyny dostęp do danych (w etapie 5 - SQL)
│  │  ├─ middleware/       # logowanie, walidacja, X-User-Id, uprawnienia, 404, błędy
│  │  ├─ validation/       # schematy Zod (body, query, params)
│  │  ├─ data/             # dane w pamięci + dane startowe
│  │  └─ utils/            # HttpError, sortowanie i paginacja
│  └─ requests/doka.http   # testy ręczne API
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
| POST | /api/users | Nowy użytkownik (tymczasowa rejestracja) | każdy |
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
| GET, POST | /api/channels/:channelId/messages | Wiadomości (`?before=&limit=&q=`) / nowa wiadomość z załącznikami | członek |
| PATCH | /api/messages/:id | Edycja treści | autor |
| DELETE | /api/messages/:id | Usunięcie | autor; w kanale także admin+ |
| GET, POST | /api/conversations | Moje rozmowy (`?sort=lastMessageAt\|createdAt`) / otwarcie rozmowy `{ userId }` | zalogowany |
| GET | /api/conversations/:id | Rozmowa | uczestnik |
| GET, POST | /api/conversations/:id/messages | Wiadomości prywatne / nowa wiadomość | uczestnik |

Kody odpowiedzi: 200, 201 (utworzono), 204 (usunięto), 400 (walidacja), 401 (brak/nieznany `X-User-Id`), 403 (brak uprawnień), 404 (brak zasobu lub brak dostępu), 409 (konflikt), 410 (zaproszenie wygasło), 413 (za duże body), 500.

## Dziennik postępów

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
