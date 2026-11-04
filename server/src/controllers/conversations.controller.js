import * as conversationsRepository from '../repositories/conversations.repository.js';
import * as usersRepository from '../repositories/users.repository.js';
import { HttpError } from '../utils/HttpError.js';

// GET /api/conversations?sort=&page=&limit= - rozmowy zalogowanego użytkownika
export function listConversations(req, res) {
  res.json(conversationsRepository.listForUser(req.user.id, req.validatedQuery));
}

// req.conversation ustawia middleware loadConversation (tylko uczestnik)
export function getConversation(req, res) {
  res.json(req.conversation);
}

// POST /api/conversations { userId } - istniejąca rozmowa (200) albo nowa (201)
export function openConversation(req, res) {
  const { userId } = req.body;
  if (userId === req.user.id) {
    throw new HttpError(400, 'INVALID_USER', 'Nie można rozpocząć rozmowy z samym sobą');
  }
  if (!usersRepository.findById(userId)) {
    throw new HttpError(400, 'INVALID_USER', 'Użytkownik nie istnieje');
  }

  const existing = conversationsRepository.findBetween(req.user.id, userId);
  if (existing) return res.json(existing);
  res.status(201).json(conversationsRepository.create(req.user.id, userId));
}
