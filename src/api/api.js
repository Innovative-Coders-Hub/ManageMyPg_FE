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

const api = axios.create({
  baseURL: API_BASE_URL
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken')
  const type = localStorage.getItem('tokenType') || 'Bearer'
  if (token) {
    config.headers.Authorization = `${type} ${token}`
  }
  return config
})

api.interceptors.response.use(
  res => res,
  error => {
    const status = error.response?.status
    const url = error.config?.url || ''

    // All login endpoints (admin / owner / tenant)
    const LOGIN_ENDPOINTS = [
      '/api/admin/login',
      '/api/auth/login'
    ]

    const isLoginRequest = LOGIN_ENDPOINTS.some(endpoint =>
      url.includes(endpoint)
    )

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

    if (status === 401 && !isLoginRequest && !isPublicRoute) {
      const isAdmin = localStorage.getItem('isAdmin') === 'true' || currentPath.startsWith('/admin') || currentPath.startsWith('/application/administrator')
      clearLocalStoragePreservingAnalyticsConsent()
      window.location.href = isAdmin ? '/application/administrator/login' : '/manage/mypg/signin'
    }

    return Promise.reject(error)
  }
)


export default api
