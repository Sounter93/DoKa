import { Router } from 'express';
import {
  listChannelMessages, createChannelMessage, updateMessage, deleteMessage,
} from '../controllers/messages.controller.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import { loadChannel, loadMessage } from '../middleware/permissions.js';
import {
  createMessageSchema, updateMessageSchema, messagesQuerySchema, paramsSchema,
} from '../validation/schemas.js';

const router = Router();

const channel = [validateParams(paramsSchema), loadChannel('channelId')];
const message = [validateParams(paramsSchema), loadMessage('id')];

router.get('/channels/:channelId/messages', channel, validateQuery(messagesQuerySchema), listChannelMessages);
router.post('/channels/:channelId/messages', channel, validateBody(createMessageSchema), createChannelMessage);

// Pojedyncza wiadomość - kanałowa albo prywatna
router.patch('/messages/:id', message, validateBody(updateMessageSchema), updateMessage);
router.delete('/messages/:id', message, deleteMessage);

export default router;
