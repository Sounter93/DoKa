const dateTime = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'short' })
const time = new Intl.DateTimeFormat('pl-PL', { timeStyle: 'short' })
const date = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' })

const isToday = (d) => d.toDateString() === new Date().toDateString()

// Dzisiejsze wiadomości - sama godzina, starsze - data i godzina
export function formatMessageTime(iso) {
  const d = new Date(iso)
  return isToday(d) ? time.format(d) : dateTime.format(d)
}

export const formatDate = (iso) => date.format(new Date(iso))
export const formatDateTime = (iso) => dateTime.format(new Date(iso))

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export const displayName = (user) => user?.displayName ?? user?.username ?? 'Nieznany użytkownik'

export const STATUS_LABELS = { available: 'Dostępny', away: 'Zaraz wracam', busy: 'Zajęty' }
export const ROLE_LABELS = { owner: 'Właściciel', admin: 'Admin', member: 'Członek' }
