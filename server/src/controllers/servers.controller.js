import * as serversRepository from '../repositories/servers.repository.js';
import * as membersRepository from '../repositories/members.repository.js';
import * as channelsRepository from '../repositories/channels.repository.js';

// GET /api/servers - tylko serwery, do których należy zalogowany użytkownik
export function listServers(req, res) {
  const roles = membersRepository.rolesByUser(req.user.id);
  res.json(serversRepository.listForUser(roles, req.validatedQuery));
}

// req.server i req.membership ustawia middleware loadServer
export function getServer(req, res) {
  const channels = channelsRepository.allByServer(req.server.id);
  res.json({ ...req.server, role: req.membership.role, channels });
}

// Właścicielem zostaje zalogowany użytkownik (nie pole z body)
export function createServer(req, res) {
  const server = serversRepository.create({ name: req.body.name, ownerId: req.user.id });
  membersRepository.create({ serverId: server.id, userId: req.user.id, role: 'owner' });

  // Każdy nowy serwer dostaje domyślny kanał tekstowy
  channelsRepository.create({ serverId: server.id, name: 'ogolny', type: 'text' });
  res.status(201).json({ ...server, role: 'owner' });
}

export function updateServer(req, res) {
  const server = serversRepository.update(req.server.id, { name: req.body.name });
  res.json({ ...server, role: req.membership.role });
}

export function deleteServer(req, res) {
  serversRepository.remove(req.server.id);
  res.status(204).end();
}
