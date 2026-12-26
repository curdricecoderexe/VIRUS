import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

/**
 * Single axios instance for the whole app.
 * - credentials on: httpOnly auth cookies travel automatically
 * - CSRF token attached to every mutating request
 * - one automatic refresh-and-retry on a 401
 * - unwraps the { success, message, data } envelope to `data`
 */
export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

let csrfToken = null
export function setCsrfToken(token) {
  csrfToken = token
}

/**
 * Prefer the live `pos_csrf` cookie: another tab may have rotated it, which
 * would leave this tab's in-memory copy stale and every write failing with
 * 403. Falls back to the stored token when the cookie isn't readable (API on
 * a different domain).
 */
function currentCsrfToken() {
  const m = typeof document !== 'undefined' && document.cookie.match(/(?:^|;\s*)pos_csrf=([^;]+)/)
  return m ? decodeURIComponent(m[1]) : csrfToken
}

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase()
  const token = method !== 'get' && method !== 'head' ? currentCsrfToken() : null
  if (token) config.headers['X-CSRF-Token'] = token
  return config
})

let refreshing = null
const onAuthError = new Set()
/** Register a callback fired when the session is definitively gone. */
export function onSessionExpired(cb) {
  onAuthError.add(cb)
  return () => onAuthError.delete(cb)
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { config, response } = error
    if (!response) return Promise.reject(normalize(error))

    const isAuthCall = config?.url?.includes('/auth/')
    if (response.status === 401 && !config._retried && !isAuthCall) {
      config._retried = true
      try {
        refreshing = refreshing || api.post('/auth/refresh')
        await refreshing
        refreshing = null
        return api(config)
      } catch {
        refreshing = null
        onAuthError.forEach((cb) => cb())
        return Promise.reject(normalize(error))
      }
    }
    return Promise.reject(normalize(error))
  },
)

function normalize(error) {
  const r = error.response
  return {
    status: r?.status ?? 0,
    code: r?.data?.code ?? 'NETWORK',
    message: r?.data?.message ?? error.message ?? 'Request failed',
    errors: r?.data?.errors ?? [],
  }
}

/** Helper: GET and return the unwrapped `data`. */
export async function get(url, params) {
  const res = await api.get(url, { params })
  return res.data?.data
}
/** GET a paginated list — returns `{ ...data, meta }` so callers see pagination. */
export async function getList(url, params) {
  const res = await api.get(url, { params })
  return { ...(res.data?.data ?? {}), meta: res.data?.meta }
}
export async function post(url, body) {
  const res = await api.post(url, body)
  return res.data?.data
}
export async function patch(url, body) {
  const res = await api.patch(url, body)
  return res.data?.data
}
export async function put(url, body) {
  const res = await api.put(url, body)
  return res.data?.data
}
export async function del(url) {
  const res = await api.delete(url)
  return res.data?.data
}
