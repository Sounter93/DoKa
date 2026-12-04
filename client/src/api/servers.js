import { api } from './http'

// Serwery
export const listServers = (query) => api('/servers', { query })
export const getServer = (id) => api(`/servers/${id}`) // z kanałami i moją rolą
export const createServer = (data) => api('/servers', { method: 'POST', body: data })
export const updateServer = (id, data) => api(`/servers/${id}`, { method: 'PATCH', body: data })
export const deleteServer = (id) => api(`/servers/${id}`, { method: 'DELETE' })

// Członkowie
export const listMembers = (serverId, query) => api(`/servers/${serverId}/members`, { query })
export const updateMember = (serverId, userId, data) =>
  api(`/servers/${serverId}/members/${userId}`, { method: 'PATCH', body: data })
export const removeMember = (serverId, userId) =>
  api(`/servers/${serverId}/members/${userId}`, { method: 'DELETE' })

// Zaproszenia
export const createInvite = (serverId, data) => api(`/servers/${serverId}/invites`, { method: 'POST', body: data })
export const joinByInvite = (code) => api(`/invites/${encodeURIComponent(code)}/join`, { method: 'POST' })
