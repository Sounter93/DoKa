import { Router } from 'express';
import {
  listServers, getServer, createServer, updateServer, deleteServer,
} from '../controllers/servers.controller.js';
import { listMembers, updateMember, removeMember } from '../controllers/members.controller.js';
import { createInvite } from '../controllers/invites.controller.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import { loadServer, requireServerRole } from '../middleware/permissions.js';
import {
  createServerSchema, updateServerSchema, serversQuerySchema, membersQuerySchema,
  updateMemberSchema, createInviteSchema, paramsSchema,
} from '../validation/schemas.js';

const router = Router();

// Sprawdzenie id i członkostwa: req.server + req.membership
const server = [validateParams(paramsSchema), loadServer('id')];

router.get('/', validateQuery(serversQuerySchema), listServers);
router.post('/', validateBody(createServerSchema), createServer);
router.get('/:id', server, getServer);
router.patch('/:id', server, requireServerRole('admin'), validateBody(updateServerSchema), updateServer);
router.delete('/:id', server, requireServerRole('owner'), deleteServer);

// Członkowie
router.get('/:id/members', server, validateQuery(membersQuerySchema), listMembers);
router.patch('/:id/members/:userId', server, requireServerRole('owner'),
  validateBody(updateMemberSchema), updateMember);
// Uprawnienia zależą od tego, czy ktoś wychodzi sam, czy wyrzuca innych - sprawdza kontroler
router.delete('/:id/members/:userId', server, removeMember);

// Zaproszenia
router.post('/:id/invites', server, requireServerRole('admin'), validateBody(createInviteSchema), createInvite);

export default router;
