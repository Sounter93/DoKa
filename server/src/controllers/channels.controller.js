import * as channelsRepository from '../repositories/channels.repository.js';
import { HttpError } from '../utils/HttpError.js';

const channelExists = () => new HttpError(409, 'CHANNEL_EXISTS', 'Kanał o tej nazwie już istnieje');

// GET /api/servers/:serverId/channels?type=&q=&sort=&page=&limit=
export function listChannels(req, res) {
  res.json(channelsRepository.listByServer(req.server.id, req.validatedQuery));
}

export function createChannel(req, res) {
  const { name, type } = req.body;
  if (channelsRepository.nameTaken(req.server.id, name, type)) throw channelExists();
  res.status(201).json(channelsRepository.create({ serverId: req.server.id, name, type }));
}

// req.channel ustawia middleware loadChannel
export function updateChannel(req, res) {
  const { channel } = req;
  if (channelsRepository.nameTaken(channel.serverId, req.body.name, channel.type, channel.id)) {
    throw channelExists();
  }
  res.json(channelsRepository.update(channel.id, { name: req.body.name }));
}

export function deleteChannel(req, res) {
  channelsRepository.remove(req.channel.id);
  res.status(204).end();
}
