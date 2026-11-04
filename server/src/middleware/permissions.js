import { HttpError, notFoundError } from '../utils/HttpError.js';
import * as serversRepository from '../repositories/servers.repository.js';
import * as membersRepository from '../repositories/members.repository.js';
import { ROLE_RANK } from '../repositories/members.repository.js';
import * as channelsRepository from '../repositories/channels.repository.js';
import * as messagesRepository from '../repositories/messages.repository.js';
import * as conversationsRepository from '../repositories/conversations.repository.js';

export const hasRole = (membership, role) => ROLE_RANK[membership.role] >= ROLE_RANK[role];

export const forbidden = (message = 'Brak uprawnień') => new HttpError(403, 'FORBIDDEN', message);

// Osoba spoza serwera dostaje 404, a nie 403 - nie zdradzamy, że zasób istnieje
function membershipOr404(serverId, userId, what) {
  const membership = membersRepository.find(serverId, userId);
  if (!membership) throw notFoundError(what);
  return membership;
}

// Serwer z parametru ścieżki -> req.server, rola zalogowanego -> req.membership
export const loadServer = (param) => (req, res, next) => {
  const server = serversRepository.findById(req.params[param]);
  if (!server) throw notFoundError('Serwer');
  req.membership = membershipOr404(server.id, req.user.id, 'Serwer');
  req.server = server;
  next();
};

export const loadChannel = (param) => (req, res, next) => {
  const channel = channelsRepository.findById(req.params[param]);
  if (!channel) throw notFoundError('Kanał');
  req.membership = membershipOr404(channel.serverId, req.user.id, 'Kanał');
  req.channel = channel;
  next();
};

export const loadConversation = (param) => (req, res, next) => {
  const conversation = conversationsRepository.findById(req.params[param]);
  if (!conversation?.participantIds.includes(req.user.id)) throw notFoundError('Rozmowa');
  req.conversation = conversation;
  next();
};

// Wiadomość widzi członek serwera kanału albo uczestnik rozmowy prywatnej
export const loadMessage = (param) => (req, res, next) => {
  const message = messagesRepository.findById(req.params[param]);
  if (!message) throw notFoundError('Wiadomość');

  if (message.channelId) {
    const channel = channelsRepository.findById(message.channelId);
    req.membership = membershipOr404(channel.serverId, req.user.id, 'Wiadomość');
  } else {
    const conversation = conversationsRepository.findById(message.conversationId);
    if (!conversation.participantIds.includes(req.user.id)) throw notFoundError('Wiadomość');
  }
  req.message = message;
  next();
};

// Używane po loadServer/loadChannel: wymaga roli co najmniej `role`
export const requireServerRole = (role) => (req, res, next) => {
  if (!hasRole(req.membership, role)) throw forbidden(`Wymagana rola: ${role}`);
  next();
};
