import { useAuthStore } from '@/stores/auth'

// Błąd API w jednym formacie - tak jak backend: { error: { code, message, details } }
export class ApiError extends Error {
  constructor(status, { code = 'UNKNOWN_ERROR', message = 'Nieoczekiwany błąd serwera', details = [] } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details ?? []
  }

  // { pole: komunikat } - do wyświetlenia błędów przy polach formularza
  get fieldErrors() {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]))
  }
}

function buildUrl(path, query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, value)
  }
  const search = params.toString()
  return `/api${path}${search ? `?${search}` : ''}`
}

// Odpowiedź 204 i błędy proxy mogą nie mieć JSON-a
async function readBody(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * Jedno miejsce komunikacji z API:
 * - dokleja nagłówek Authorization z access tokenem (trzymanym w pamięci, w store auth),
 * - sprawdza res.ok i rzuca ApiError z komunikatem z backendu,
 * - po 401 TOKEN_EXPIRED raz odświeża token (POST /auth/refresh) i ponawia żądanie.
 */
export async function api(path, { method = 'GET', query, body, retry = true } = {}) {
  const auth = useAuthStore()
  const isForm = body instanceof FormData

  const headers = {}
  if (auth.accessToken) headers.Authorization = `Bearer ${auth.accessToken}`
  // Przy FormData przeglądarka sama ustawia Content-Type z granicą (boundary)
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  // credentials: ciasteczko refreshToken (ten sam origin dzięki proxy Vite)
  const init = { method, headers, credentials: 'same-origin' }
  if (body !== undefined) init.body = isForm ? body : JSON.stringify(body)

  let res
  try {
    res = await fetch(buildUrl(path, query), init)
  } catch {
    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Brak połączenia z serwerem' })
  }

  const data = await readBody(res)
  if (res.ok) return data

  const isAuthRoute = path.startsWith('/auth/')
  if (res.status === 401 && !isAuthRoute) {
    if (data?.error?.code === 'TOKEN_EXPIRED' && retry && (await auth.refresh())) {
      return api(path, { method, query, body, retry: false })
    }
    // Sesji nie da się odnowić - App.vue przekieruje na logowanie
    auth.clearSession()
  }
  throw new ApiError(res.status, data?.error)
}
