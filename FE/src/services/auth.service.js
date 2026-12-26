import { api, get, post, patch, del, setCsrfToken } from './api'

/** Auth API surface — matches docs/API.md. */
export const authService = {
  async bootstrapCsrf() {
    try {
      const { data } = await api.get('/auth/csrf')
      setCsrfToken(data?.data?.token ?? null)
      return data?.data?.token ?? null
    } catch {
      return null
    }
  },

  me: () => get('/auth/me'),

  login: (payload) => post('/auth/login', payload),
  loginWith2fa: (payload) => post('/auth/login/2fa', payload),
  logout: () => post('/auth/logout'),
  logoutAll: () => post('/auth/logout-all'),

  changePassword: (payload) => patch('/auth/password', payload),

  requestRecovery: (email) => post('/auth/recovery/request', { email }),
  resetPassword: (payload) => post('/auth/recovery/reset', payload),

  listSessions: () => get('/auth/sessions'),
  revokeSession: (id) => del(`/auth/sessions/${id}`),

  mfaSetup: () => post('/auth/mfa/setup'),
  mfaEnable: (code) => post('/auth/mfa/enable', { code }),
  mfaDisable: (payload) => post('/auth/mfa/disable', payload),
}
