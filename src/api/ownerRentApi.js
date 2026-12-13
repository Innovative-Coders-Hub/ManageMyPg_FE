import api from './api'

export async function getAllTenants(pgId) {
  if (!pgId) {
    throw new Error('pgId is required to fetch tenants')
  }
  const res = await api.get(`/mmp/tenants/pg/${pgId}`)
  return res.data
}

export async function getTenantDetails(tenantId) {
  try {
    const res = await api.get(`/mmp/tenants/${tenantId}`)
    return res.data
  } catch (error) {
    console.error('Failed to fetch tenant details', error)
    throw error
  }
}

export async function getPgRentStatus(pgId, month, year) {
  const res = await api.get(`/mmp/owner/pg-rent-status/${pgId}`, {
    params: { month, year }
  })
  return res.data
}
