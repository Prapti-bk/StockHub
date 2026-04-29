import axios from 'axios'

const api = axios.create({
  baseURL:         import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,   // send httpOnly refresh token cookie on every request
})

// ── In-memory access token (never stored in localStorage) ─────────────────
let _accessToken = null

export function setAccessToken(token) { _accessToken = token }
export function getAccessToken()      { return _accessToken  }
export function clearAccessToken()    { _accessToken = null  }

// ── Attach access token to every request ──────────────────────────────────
api.interceptors.request.use((config) => {
  if (_accessToken) config.headers.Authorization = `Bearer ${_accessToken}`
  return config
})

// ── Silent refresh on 401 ─────────────────────────────────────────────────
let _refreshing = false
let _queue      = []   // requests waiting while refresh is in flight

function processQueue(error, token = null) {
  _queue.forEach(({ resolve, reject }) => error ? reject(error) : resolve(token))
  _queue = []
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config

    // Only attempt refresh on 401, and not on the refresh endpoint itself
    if (
      err.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      if (_refreshing) {
        // Queue this request until the refresh completes
        return new Promise((resolve, reject) => {
          _queue.push({ resolve, reject })
        }).then(token => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        })
      }

      original._retry = true
      _refreshing     = true

      try {
        const { data } = await api.post('/auth/refresh')
        setAccessToken(data.accessToken)
        processQueue(null, data.accessToken)
        original.headers.Authorization = `Bearer ${data.accessToken}`
        return api(original)
      } catch (refreshErr) {
        processQueue(refreshErr, null)
        clearAccessToken()
        window.location.href = '/login'
        return Promise.reject(refreshErr)
      } finally {
        _refreshing = false
      }
    }

    return Promise.reject(err)
  }
)

export default api
