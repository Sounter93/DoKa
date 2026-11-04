import { Router } from 'express';
import {
  listChannels, createChannel, updateChannel, deleteChannel,
} from '../controllers/channels.controller.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import { loadServer, loadChannel, requireServerRole } from '../middleware/permissions.js';
import {
  createChannelSchema, updateChannelSchema, channelsQuerySchema, paramsSchema,
} from '../validation/schemas.js';

const router = Router();

const server = [validateParams(paramsSchema), loadServer('serverId')];
const channel = [validateParams(paramsSchema), loadChannel('id')];

router.get('/servers/:serverId/channels', server, validateQuery(channelsQuerySchema), listChannels);
router.post('/servers/:serverId/channels', server, requireServerRole('admin'),
  validateBody(createChannelSchema), createChannel);
router.patch('/channels/:id', channel, requireServerRole('admin'), validateBody(updateChannelSchema), updateChannel);
router.delete('/channels/:id', channel, requireServerRole('admin'), deleteChannel);

export default router;
