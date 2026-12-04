import { api } from './http'

export const register = (data) => api('/auth/register', { method: 'POST', body: data })
export const login = (credentials) => api('/auth/login', { method: 'POST', body: credentials })
// Refresh token jedzie w ciasteczku httpOnly - JS go nie widzi
export const refresh = () => api('/auth/refresh', { method: 'POST', retry: false })
export const logout = () => api('/auth/logout', { method: 'POST' })
