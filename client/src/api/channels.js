import { api } from './http'

export const createChannel = (serverId, data) => api(`/servers/${serverId}/channels`, { method: 'POST', body: data })
export const updateChannel = (id, data) => api(`/channels/${id}`, { method: 'PATCH', body: data })
export const deleteChannel = (id) => api(`/channels/${id}`, { method: 'DELETE' })
