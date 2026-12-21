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

export async function verifyPaymentReceipt({ receipt, v = 'v1', sig, pgId, tenantId }) {
  const params = { receipt, v, sig }
  if (pgId && pgId !== 'overall') params.pgId = pgId
  if (tenantId) params.tenantId = tenantId
  const res = await api.get('/mmp/receipts/verify', { params })
  return res.data
}

export async function lookupPaymentReceipt(receiptNumber, pgId, tenantId) {
  const params = { receiptNumber }
  if (pgId && pgId !== 'overall') params.pgId = pgId
  if (tenantId) params.tenantId = tenantId
  const res = await api.get('/mmp/receipts/lookup', { params })
  return res.data
}
