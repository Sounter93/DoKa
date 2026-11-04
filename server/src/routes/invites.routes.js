import { Router } from 'express';
import { joinByInvite } from '../controllers/invites.controller.js';
import { validateParams } from '../middleware/validate.js';
import { paramsSchema } from '../validation/schemas.js';

const router = Router();

router.post('/:code/join', validateParams(paramsSchema), joinByInvite);

export default router;
