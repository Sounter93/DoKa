import { api } from './http'

export const listConversations = (query) => api('/conversations', { query })
export const getConversation = (id) => api(`/conversations/${id}`)
// Zwraca istniejącą rozmowę z tym użytkownikiem albo tworzy nową
export const openConversation = (userId) => api('/conversations', { method: 'POST', body: { userId } })
