import api from './api'
import { clearAuthImageCache } from '../components/AuthImage'

let ownerProfilePromise = null
let ownerProfileCache = null
let ownerProfileTimestamp = 0

let allPgsPromise = null
let allPgsCache = null
let allPgsTimestamp = 0

let ownerDashboardPromise = null

export function clearOwnerAuthCache() {
  ownerProfileCache = null
  ownerProfileTimestamp = 0
  allPgsCache = null
  allPgsTimestamp = 0
}

export const ownerLogout = () => {
  clearOwnerAuthCache()
  clearAuthImageCache()
  const refreshToken = localStorage.getItem('refreshToken')
  return api.post('/api/auth/logout', refreshToken ? { refreshToken } : {})
}

export async function getOwnerProfile(forceRefresh = false) {
  const now = Date.now()
  if (!forceRefresh && ownerProfileCache && now - ownerProfileTimestamp < 10000) {
    return ownerProfileCache
  }
  if (!forceRefresh && ownerProfilePromise) {
    return ownerProfilePromise
  }
  ownerProfilePromise = api.get('/mmp/owner/ownerProfile')
    .then(res => {
      ownerProfileCache = res.data
      ownerProfileTimestamp = Date.now()
      return res.data
    })
    .finally(() => {
      ownerProfilePromise = null
    })
  return ownerProfilePromise
}

export function isPgApproved(pg) {
  return Boolean(pg && (pg.approved === true || pg.isApproved === true || pg.status === 'APPROVED'))
}

export async function getApprovedPgs(forceRefresh = false) {
  const data = await getAllPgs(forceRefresh)
  const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : [])
  return list.filter(isPgApproved)
}

export async function getAllPgs(forceRefresh = false) {
  const now = Date.now()
  if (!forceRefresh && allPgsCache && now - allPgsTimestamp < 10000) {
    return allPgsCache
  }
  if (!forceRefresh && allPgsPromise) {
    return allPgsPromise
  }
  allPgsPromise = api.get('/mmp/pg/getAll/pgs')
    .then(res => {
      allPgsCache = res.data
      allPgsTimestamp = Date.now()
      return res.data
    })
    .finally(() => {
      allPgsPromise = null
    })
  return allPgsPromise
}

export async function getOwnerDashboard() {
  if (ownerDashboardPromise) {
    return ownerDashboardPromise
  }
  ownerDashboardPromise = api.get('/mmp/owner/dashboard')
    .then(res => res.data)
    .finally(() => {
      ownerDashboardPromise = null
    })
  return ownerDashboardPromise
}

export async function getFinancialReport(pgId, month) {
  const params = {}
  if (pgId && pgId !== 'ALL') params.pgId = pgId
  if (month) params.month = month
  const res = await api.get('/mmp/owner/financial-report', { params })
  return res.data
}

export async function updateBuildingRent(pgId, payload) {
  const res = await api.put(`/mmp/owner/pg/${pgId}/building-rent`, payload)
  return res.data
}
