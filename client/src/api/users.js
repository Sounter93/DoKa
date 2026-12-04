import { api } from './http'

export const listUsers = (query) => api('/users', { query })
export const updateUser = (id, data) => api(`/users/${id}`, { method: 'PATCH', body: data })
