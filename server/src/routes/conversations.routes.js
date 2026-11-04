import { Router } from 'express';
import {
  listConversations, getConversation, openConversation,
} from '../controllers/conversations.controller.js';
import { listConversationMessages, createConversationMessage } from '../controllers/messages.controller.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import { loadConversation } from '../middleware/permissions.js';
import {
  conversationsQuerySchema, createConversationSchema, messagesQuerySchema,
  createMessageSchema, paramsSchema,
} from '../validation/schemas.js';

const router = Router();

const conversation = [validateParams(paramsSchema), loadConversation('id')];

router.get('/', validateQuery(conversationsQuerySchema), listConversations);
router.post('/', validateBody(createConversationSchema), openConversation);
router.get('/:id', conversation, getConversation);
router.get('/:id/messages', conversation, validateQuery(messagesQuerySchema), listConversationMessages);
router.post('/:id/messages', conversation, validateBody(createMessageSchema), createConversationMessage);

export default router;
