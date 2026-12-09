import api from './api'

// -------- OWNER -> ADMIN FLOW --------
export const getOwnerDeletionEligibility = () => {
  return api.get('/mmp/owner/deletion-eligibility')
}

export const submitOwnerDeletionRequest = (reason) => {
  return api.post('/mmp/owner/deletion-request', { reason })
}

export const cancelOwnerDeletionRequest = (requestId) => {
  return api.post(`/mmp/owner/deletion-request/${requestId}/cancel`)
}

export const getAdminOwnerDeletionRequests = (status, role = 'OWNER') => {
  const params = {}
  if (role && role !== 'ALL') params.role = role
  if (status && status !== 'ALL') params.status = status
  return api.get('/api/admin/deletion-requests', { params })
}

export const reviewAdminOwnerDeletionRequest = (requestId, action, remarks, retentionNotes = '') => {
  return api.post(`/api/admin/deletion-requests/${requestId}/review`, {
    action,
    remarks,
    retentionNotes,
  })
}

// -------- TENANT -> OWNER FLOW --------
export const getTenantDeletionEligibility = () => {
  return api.get('/mmp/tenants/me/deletion-eligibility')
}

export const submitTenantDeletionRequest = (reason) => {
  return api.post('/mmp/tenants/me/deletion-request', { reason })
}

export const cancelTenantDeletionRequest = (requestId) => {
  return api.post(`/mmp/tenants/me/deletion-request/${requestId}/cancel`)
}

export const getOwnerTenantDeletionRequests = (pgId, status) => {
  const params = {}
  if (pgId) params.pgId = pgId
  if (status && status !== 'ALL') params.status = status
  return api.get('/mmp/tenants/deletion-requests', { params })
}

export const reviewOwnerTenantDeletionRequest = (requestId, action, remarks, retentionNotes = '') => {
  return api.post(`/mmp/tenants/deletion-requests/${requestId}/review`, {
    action,
    remarks,
    retentionNotes,
  })
}
