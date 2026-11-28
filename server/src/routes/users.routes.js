import { Router } from 'express';
import { listUsers, getUser, updateUser } from '../controllers/users.controller.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import { updateUserSchema, usersQuerySchema, paramsSchema } from '../validation/schemas.js';

// Konta zakłada POST /api/auth/register; tu tylko odczyt i edycja profilu (zalogowani)
const router = Router();

router.get('/', validateQuery(usersQuerySchema), listUsers);
router.get('/:id', validateParams(paramsSchema), getUser);
router.patch('/:id', validateParams(paramsSchema), validateBody(updateUserSchema), updateUser);

export default router;
