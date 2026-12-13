import api from './api'
import { clearOwnerAuthCache } from './ownerDashboardApi'

export async function createPg(body) {
  const res = await api.post('/mmp/pg/create', body)
  clearOwnerAuthCache()
  return res.data
}

export async function updatePgPricing(pgId, payload) {
  const res = await api.put(`/mmp/pg/${pgId}/pricing`, payload)
  return res.data
}

export async function uploadPgTerms(pgId, file) {
  const formData = new FormData()
  formData.append('file', file)
  const res = await api.post(`/mmp/pg/${pgId}/terms`, formData)
  return res.data
}
