import { Router } from 'express';
import { listUsers, getUser, createUser, updateUser } from '../controllers/users.controller.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import { currentUser } from '../middleware/currentUser.js';
import {
  createUserSchema, updateUserSchema, usersQuerySchema, paramsSchema,
} from '../validation/schemas.js';

const router = Router();

// Publiczne: tymczasowa rejestracja (do etapu 5)
router.post('/', validateBody(createUserSchema), createUser);

// Pozostałe trasy wymagają zalogowanego użytkownika
router.use(currentUser);
router.get('/', validateQuery(usersQuerySchema), listUsers);
router.get('/:id', validateParams(paramsSchema), getUser);
router.patch('/:id', validateParams(paramsSchema), validateBody(updateUserSchema), updateUser);

export default router;
