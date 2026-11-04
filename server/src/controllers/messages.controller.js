import * as messagesRepository from '../repositories/messages.repository.js';
import * as conversationsRepository from '../repositories/conversations.repository.js';
import { HttpError } from '../utils/HttpError.js';
import { hasRole, forbidden } from '../middleware/permissions.js';

// Lista wiadomości kanału lub rozmowy; kursor `before` musi wskazywać wiadomość z tej listy
function listFor(target, query, res) {
  const page = messagesRepository.list(target, query);
  if (!page) throw new HttpError(400, 'INVALID_CURSOR', 'Parametr before nie wskazuje wiadomości z tej listy');
  res.json(page);
}

// GET /api/channels/:channelId/messages?before=&limit=&q=
export function listChannelMessages(req, res) {
  listFor({ channelId: req.channel.id }, req.validatedQuery, res);
}

// POST /api/channels/:channelId/messages - autorem jest zalogowany użytkownik
export function createChannelMessage(req, res) {
  if (req.channel.type !== 'text') {
    throw new HttpError(400, 'NOT_TEXT_CHANNEL', 'Wiadomości można pisać tylko w kanale tekstowym');
  }
  const { content, attachments } = req.body;
  const message = messagesRepository.create({
    channelId: req.channel.id, authorId: req.user.id, content, attachments,
  });
  res.status(201).json(message);
}

// GET /api/conversations/:id/messages?before=&limit=&q=
export function listConversationMessages(req, res) {
  listFor({ conversationId: req.conversation.id }, req.validatedQuery, res);
}

export function createConversationMessage(req, res) {
  const { content, attachments } = req.body;
  const message = messagesRepository.create({
    conversationId: req.conversation.id, authorId: req.user.id, content, attachments,
  });
  conversationsRepository.touch(req.conversation.id, message.createdAt);
  res.status(201).json(message);
}

// PATCH /api/messages/:id - edytuje tylko autor (req.message ustawia loadMessage)
export function updateMessage(req, res) {
  if (req.message.authorId !== req.user.id) throw forbidden('Możesz edytować tylko swoje wiadomości');
  res.json(messagesRepository.updateContent(req.message.id, req.body.content));
}

// DELETE /api/messages/:id - autor, a w kanale serwera także admin/owner
export function deleteMessage(req, res) {
  const isAuthor = req.message.authorId === req.user.id;
  const isModerator = req.membership && hasRole(req.membership, 'admin');
  if (!isAuthor && !isModerator) throw forbidden('Możesz usuwać tylko swoje wiadomości');
  messagesRepository.remove(req.message.id);
  res.status(204).end();
}
