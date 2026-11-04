import * as usersRepository from '../repositories/users.repository.js';
import { HttpError, notFoundError } from '../utils/HttpError.js';
import { forbidden } from '../middleware/permissions.js';

// GET /api/users?q=&sort=&page=&limit=
export function listUsers(req, res) {
  res.json(usersRepository.list(req.validatedQuery));
}

export function getUser(req, res) {
  const user = usersRepository.findById(req.params.id);
  if (!user) throw notFoundError('Użytkownik');
  res.json(user);
}

// Tymczasowa "rejestracja" (bez hasła) - w etapie 5 zastąpi ją POST /api/auth/register
export function createUser(req, res) {
  const { username, displayName } = req.body;
  if (usersRepository.findByUsername(username)) {
    throw new HttpError(409, 'USERNAME_TAKEN', 'Ta nazwa użytkownika jest zajęta');
  }
  res.status(201).json(usersRepository.create({ username, displayName }));
}

// Profil może zmienić tylko jego właściciel
export function updateUser(req, res) {
  if (!usersRepository.findById(req.params.id)) throw notFoundError('Użytkownik');
  if (req.params.id !== req.user.id) throw forbidden('Możesz edytować tylko swój profil');
  res.json(usersRepository.update(req.user.id, req.body));
}
