import * as membersRepository from '../repositories/members.repository.js';
import { HttpError, notFoundError } from '../utils/HttpError.js';
import { hasRole, forbidden } from '../middleware/permissions.js';

function findMemberOr404(serverId, userId) {
  const member = membersRepository.find(serverId, userId);
  if (!member) throw notFoundError('Członek serwera');
  return member;
}

// GET /api/servers/:id/members?q=&sort=&page=&limit=
export function listMembers(req, res) {
  res.json(membersRepository.listByServer(req.server.id, req.validatedQuery));
}

// PATCH /api/servers/:id/members/:userId - zmiana roli (tylko owner, sprawdza requireServerRole)
export function updateMember(req, res) {
  const target = findMemberOr404(req.server.id, req.params.userId);
  if (target.role === 'owner') throw forbidden('Nie można zmienić roli właściciela');
  res.json(membersRepository.updateRole(req.server.id, target.userId, req.body.role));
}

// DELETE /api/servers/:id/members/:userId - wyjście z serwera (sam siebie) lub wyrzucenie
export function removeMember(req, res) {
  const target = findMemberOr404(req.server.id, req.params.userId);
  const isSelf = target.userId === req.user.id;

  if (target.role === 'owner') {
    if (isSelf) {
      throw new HttpError(400, 'OWNER_CANNOT_LEAVE', 'Właściciel nie może opuścić serwera - może go usunąć');
    }
    throw forbidden('Nie można wyrzucić właściciela');
  }
  // Wyrzucać może admin; admina może wyrzucić tylko owner
  if (!isSelf) {
    if (!hasRole(req.membership, 'admin')) throw forbidden('Wymagana rola: admin');
    if (target.role === 'admin' && req.membership.role !== 'owner') {
      throw forbidden('Admina może wyrzucić tylko właściciel');
    }
  }
  membersRepository.remove(req.server.id, target.userId);
  res.status(204).end();
}
