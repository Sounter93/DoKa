# DoKa – frontend

Aplikacja Vue 3 (Vite, Vue Router, Pinia). Opis całego projektu, uruchomienie i dziennik postępów: [README w katalogu głównym](../README.md).

```sh
npm install
npm run dev     # http://localhost:5173 (wymaga działającego backendu: server/ -> npm run dev)
npm run lint    # oxlint + ESLint
npm run build   # wersja produkcyjna w dist/
```

Serwer Vite przekierowuje (proxy) `/api` i `/uploads` na `http://localhost:3000`, więc frontend i API działają pod jednym adresem.
