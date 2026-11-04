import { readFileSync } from 'node:fs';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';
import { requestLogger } from './middleware/requestLogger.js';
import { currentUser } from './middleware/currentUser.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import usersRouter from './routes/users.routes.js';
import serversRouter from './routes/servers.routes.js';
import channelsRouter from './routes/channels.routes.js';
import messagesRouter from './routes/messages.routes.js';
import invitesRouter from './routes/invites.routes.js';
import conversationsRouter from './routes/conversations.routes.js';

// Specyfikacja OpenAPI wczytywana raz, przy starcie (odczyt synchroniczny poza handlerami jest OK)
const openApiSpec = parse(readFileSync(new URL('../docs/openapi.yaml', import.meta.url), 'utf8'));

const app = express();

app.use(requestLogger);

// Dokumentacja przed helmetem: domyślna polityka CSP może blokować skrypty Swagger UI.
// Strona nie zwraca żadnych danych użytkowników.
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Middleware globalne
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Endpoint kontrolny
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Trasy (POST /api/users jest publiczny, resztę chroni currentUser)
app.use('/api/users', usersRouter);
app.use('/api', currentUser);
app.use('/api/servers', serversRouter);
app.use('/api/invites', invitesRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api', channelsRouter);
app.use('/api', messagesRouter);

// Obsługa 404 i błędów - zawsze na końcu
app.use(notFound);
app.use(errorHandler);

export default app;
