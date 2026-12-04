import { defineStore } from 'pinia'
import * as authApi from '@/api/auth'
import { updateUser } from '@/api/users'

// Wspólne obietnice poza stanem (nie są danymi do wyświetlenia):
// - kilka żądań z 401 TOKEN_EXPIRED naraz wywoła /auth/refresh tylko raz,
// - init() (przywrócenie sesji po odświeżeniu strony) wykona się raz.
let refreshPromise = null
let initPromise = null

export const useAuthStore = defineStore('auth', {
  // Access token tylko w pamięci (nie w localStorage - ochrona przed kradzieżą przez XSS).
  // Po odświeżeniu strony odtwarza go refresh token z ciasteczka httpOnly.
  state: () => ({
    user: null,
    accessToken: null,
  }),

  getters: {
    isAuthenticated: (state) => state.accessToken !== null,
  },

  actions: {
    setSession({ accessToken, user }) {
      this.accessToken = accessToken
      this.user = user
    },

    clearSession() {
      this.accessToken = null
      this.user = null
    },

    // Przy starcie aplikacji: jeśli jest ważne ciasteczko, użytkownik zostaje zalogowany
    init() {
      initPromise ??= this.refresh()
      return initPromise
    },

    // true - nowy access token, false - sesja wygasła (wylogowanie)
    refresh() {
      refreshPromise ??= authApi.refresh()
        .then((session) => {
          this.setSession(session)
          return true
        })
        .catch(() => {
          this.clearSession()
          return false
        })
        .finally(() => {
          refreshPromise = null
        })
      return refreshPromise
    },

    async login(credentials) {
      this.setSession(await authApi.login(credentials))
    },

    // Rejestracja zwraca użytkownika bez tokenu - od razu logujemy
    async register({ username, password, displayName }) {
      await authApi.register({ username, password, displayName })
      await this.login({ username, password })
    },

    async logout() {
      try {
        await authApi.logout()
      } finally {
        this.clearSession()
      }
    },

    async updateProfile(data) {
      this.user = await updateUser(this.user.id, data)
    },
  },
})
