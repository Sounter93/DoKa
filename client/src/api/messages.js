import { api } from './http'

// Wiadomości kanału albo rozmowy prywatnej - ten sam format { data, meta } z kursorem `before`
const basePath = ({ kind, id }) => (kind === 'channel' ? `/channels/${id}/messages` : `/conversations/${id}/messages`)

export const listMessages = (target, query) => api(basePath(target), { query })
export const createMessage = (target, data) => api(basePath(target), { method: 'POST', body: data })
export const updateMessage = (id, data) => api(`/messages/${id}`, { method: 'PATCH', body: data })
export const deleteMessage = (id) => api(`/messages/${id}`, { method: 'DELETE' })

// Upload pliku (multipart/form-data, pole `file`) - zwraca { id, url, name, mimeType, size }
export function uploadAttachment(file) {
  const form = new FormData()
  form.append('file', file)
  return api('/attachments', { method: 'POST', body: form })
}
