// src/api/api.js
import axios from 'axios'
import { clearLocalStoragePreservingAnalyticsConsent } from '../storage'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.managemypg.com/managemypg'

export const getFullImageUrl = (path) => {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) return path
  const base = API_BASE_URL.replace(/\/$/, '')
  let normalizedPath = path.startsWith('/') ? path : `/${path}`
  // Prevent duplicate context-path prefixes (e.g. /managemypg/managemypg/uploads/...)
  while (base && normalizedPath.startsWith(`${base}/`)) {
    normalizedPath = normalizedPath.slice(base.length)
  }
  return `${base}${normalizedPath}`
}

// Purge any legacy browser-stored tokens (F-19: web sessions use HttpOnly cookies only).
if (typeof window !== 'undefined') {
  try {
    ['accessToken', 'refreshToken', 'tokenType', 'tokenExpiry'].forEach((k) =>
      window.localStorage.removeItem(k)
    )
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

function readCookie(name) {
  if (typeof document === 'undefined') return null
  const prefix = `${name}=`
  const parts = document.cookie ? document.cookie.split(';') : []
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length))
    }
  }
  return null
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    'X-Client-Type': 'web',
  },
})

api.interceptors.request.use(config => {
  config.headers = config.headers || {}
  config.headers['X-Client-Type'] = 'web'
  const method = String(config.method || 'get').toUpperCase()
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = readCookie('XSRF-TOKEN')
    if (csrf) {
      config.headers['X-XSRF-TOKEN'] = csrf
    }
  }
  return config
})

let inFlightRefresh = null

const isPublicAuthPath = (url) => {
  const lower = String(url || '').toLowerCase()
  return (
    lower.includes('/api/admin/login') ||
    lower.includes('/api/auth/login') ||
    lower.includes('/api/auth/refresh') ||
    lower.includes('/api/auth/logout') ||
    lower.includes('/api/admin/logout')
  )
}

api.interceptors.response.use(
  res => res,
  async error => {
    const status = error.response?.status
    const originalConfig = error.config || {}
    const url = originalConfig.url || ''

    const currentPath = window.location.pathname || ''
    const isPublicRoute =
      currentPath === '/' ||
      currentPath.startsWith('/mmp/register/') ||
      currentPath.startsWith('/register/tenant/') ||
      currentPath.startsWith('/manage/mypg/signin') ||
      currentPath.startsWith('/manage/mypg/signup') ||
      currentPath.startsWith('/forgot-password') ||
      currentPath.startsWith('/privacy-policy') ||
      currentPath.startsWith('/terms-and-conditions')

    if (status === 401 && !isPublicAuthPath(url) && !originalConfig._retry) {
      originalConfig._retry = true
      try {
        if (!inFlightRefresh) {
          inFlightRefresh = api
            .post('/api/auth/refresh', {})
            .finally(() => {
              inFlightRefresh = null
            })
        }
        await inFlightRefresh
        return api.request(originalConfig)
      } catch {
        // Fall through to logout redirect below.
      }
    }

    if (status === 401 && !isPublicAuthPath(url) && !isPublicRoute) {
      const isAdmin =
        localStorage.getItem('isAdmin') === 'true' ||
        currentPath.startsWith('/admin') ||
        currentPath.startsWith('/application/administrator')
      clearLocalStoragePreservingAnalyticsConsent()
      window.location.href = isAdmin ? '/application/administrator/login' : '/manage/mypg/signin'
    }

    return Promise.reject(error)
  }
)


export default api
