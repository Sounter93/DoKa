import { readFileSync } from 'node:fs';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';
import { config } from './config.js';
import { requestLogger } from './middleware/requestLogger.js';
import { authenticateToken } from './middleware/authenticateToken.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.routes.js';
import usersRouter from './routes/users.routes.js';
import serversRouter from './routes/servers.routes.js';
import channelsRouter from './routes/channels.routes.js';
import messagesRouter from './routes/messages.routes.js';
import invitesRouter from './routes/invites.routes.js';
import conversationsRouter from './routes/conversations.routes.js';
import attachmentsRouter from './routes/attachments.routes.js';

// Specyfikacja OpenAPI wczytywana raz, przy starcie (odczyt synchroniczny poza handlerami jest OK)
const openApiSpec = parse(readFileSync(new URL('../docs/openapi.yaml', import.meta.url), 'utf8'));

const app = express();

// W testach bez logów żądań (czytelniejszy wynik npm test)
if (process.env.NODE_ENV !== 'test') app.use(requestLogger);

// Dokumentacja przed helmetem: domyślna polityka CSP może blokować skrypty Swagger UI.
// Strona nie zwraca żadnych danych użytkowników.
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Middleware globalne
app.use(helmet());
// Tylko frontend z listy CORS_ORIGIN; credentials - przeglądarka wyśle cookie z refresh tokenem
app.use(cors({
  origin: config.corsOrigins,
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Wgrane załączniki (losowe nazwy plików z POST /api/attachments)
app.use('/uploads', express.static(config.uploadsDir, { index: false }));

// Trasy publiczne
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});
app.use('/api/auth', authRouter);

// Wszystko poniżej wymaga access tokenu (Authorization: Bearer ...)
app.use('/api', authenticateToken);
app.use('/api/users', usersRouter);
app.use('/api/servers', serversRouter);
app.use('/api/invites', invitesRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api/attachments', attachmentsRouter);
app.use('/api', channelsRouter);
app.use('/api', messagesRouter);

// Obsługa 404 i błędów - zawsze na końcu
app.use(notFound);
app.use(errorHandler);

export default app;
