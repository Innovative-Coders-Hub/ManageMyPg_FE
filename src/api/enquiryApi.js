import api from './api'

export async function getEnquiriesByPg(pgId, { filter = 'ALL', search = '' } = {}) {
  const params = new URLSearchParams()
  if (filter) params.set('filter', filter)
  if (search) params.set('search', search)
  const { data } = await api.get(`/api/enquiries/pg/${pgId}?${params.toString()}`)
  return Array.isArray(data) ? data : data?.data || []
}

export async function getEnquirySummary(pgId) {
  const { data } = await api.get(`/api/enquiries/pg/${pgId}/summary`)
  return data?.data || data
}

export async function createEnquiry(payload) {
  const { data } = await api.post('/api/enquiries', payload)
  return data?.data || data
}

export async function updateEnquiry(id, payload) {
  const { data } = await api.put(`/api/enquiries/${id}`, payload)
  return data?.data || data
}

export async function updateEnquiryStatus(id, payload) {
  const { data } = await api.patch(`/api/enquiries/${id}/status`, payload)
  return data?.data || data
}

export async function deleteEnquiry(id) {
  await api.delete(`/api/enquiries/${id}`)
}

export async function sendFollowUpAlertNow(pgId) {
  const { data } = await api.post(`/api/enquiries/follow-up-alerts/send?pgId=${encodeURIComponent(pgId)}`)
  return data?.data || data
}
