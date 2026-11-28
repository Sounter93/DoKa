import * as invitesRepository from '../repositories/invites.repository.js';
import * as membersRepository from '../repositories/members.repository.js';
import * as serversRepository from '../repositories/servers.repository.js';
import { inTransaction } from '../db/connection.js';
import { HttpError, notFoundError } from '../utils/HttpError.js';

const HOUR_MS = 60 * 60 * 1000;

// POST /api/servers/:id/invites (admin+)
export function createInvite(req, res) {
  const { expiresInHours, maxUses } = req.body;
  const expiresAt = expiresInHours ? new Date(Date.now() + expiresInHours * HOUR_MS).toISOString() : null;
  const invite = invitesRepository.create({
    serverId: req.server.id, createdBy: req.user.id, expiresAt, maxUses,
  });
  res.status(201).json(invite);
}

// POST /api/invites/:code/join
export function joinByInvite(req, res) {
  const invite = invitesRepository.findByCode(req.params.code);
  if (!invite) throw notFoundError('Zaproszenie');

  const expired = invite.expiresAt && invite.expiresAt <= new Date().toISOString();
  const usedUp = invite.maxUses !== null && invite.uses >= invite.maxUses;
  if (expired || usedUp) {
    throw new HttpError(410, 'INVITE_EXPIRED', 'Zaproszenie wygasło lub zostało wykorzystane');
  }
  if (membersRepository.find(invite.serverId, req.user.id)) {
    throw new HttpError(409, 'ALREADY_MEMBER', 'Już należysz do tego serwera');
  }

  // Nowy członek i licznik użyć zaproszenia w jednej transakcji
  const member = inTransaction(() => {
    invitesRepository.incrementUses(invite.code);
    return membersRepository.create({ serverId: invite.serverId, userId: req.user.id, role: 'member' });
  });
  res.status(201).json({ ...member, server: serversRepository.findById(invite.serverId) });
}
