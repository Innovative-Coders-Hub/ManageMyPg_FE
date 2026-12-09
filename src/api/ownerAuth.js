
import api from './api'
import { compressImage, prepareUploadFile } from '../components/utills/imageCompressor'

// ---------- AUTH ----------
export const registerOwner = async (payload) => {
  const res = await api.post(`/mmp/owner/create`, payload)
  return res.data
}

export async function sendRegistrationEmailOtp({ email, userType, pgId, pgName }) {
  const res = await api.post('/api/auth/send-email-otp', { email, userType, pgId, pgName })
  return res.data
}

export async function verifyRegistrationEmailOtp({ email, otp }) {
  const res = await api.post('/api/auth/verify-email-otp', { email, otp })
  return res.data
}
// export const registerOwner = (payload) => {
//   return api.post(`/mmp/owner/create`, payload)
//     .then(res => res.data)
// }
export async function ownerLogin({ email, password }) {
  try {
    const res = await api.post('/api/auth/login', { email, password })
    return res.data
  } catch (err) {
    throw {
      status: err?.response?.status,
      message:
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Invalid email/mobile or password",
    }
  }
}

export const ownerLogout = () => {
  clearOwnerAuthCache()
  return api.post('/api/auth/logout')
}

// ---------- FORGOT PASSWORD ----------

export async function forgotPassword(identifier) {
  const res = await api.post('/api/auth/forgot-password', { identifier })
  return res.data
}

export async function verifyForgotPasswordOtp(identifier, otp) {
  const res = await api.post('/api/auth/verify-forgot-password-otp', { identifier, otp })
  return res.data
}

export async function resetPassword(identifier, token, newPassword, confirmPassword) {
  const res = await api.post('/api/auth/reset-password', {
    identifier,
    token,
    newPassword,
    confirmPassword
  })
  return res.data
}

// ---------- CHANGE PASSWORD ----------

export async function changePassword(currentPassword, newPassword, confirmPassword) {
  const res = await api.post('/api/auth/change-password', {
    currentPassword,
    newPassword,
    confirmPassword
  })
  return res.data
}

export async function verifyChangePassword(otp) {
  const res = await api.post('/api/auth/verify-change-password', { otp })
  return res.data
}

// ---------- PROFILE & PG REQUEST DEDUPLICATION ----------
let ownerProfilePromise = null
let ownerProfileCache = null
let ownerProfileTimestamp = 0

let allPgsPromise = null
let allPgsCache = null
let allPgsTimestamp = 0

export function clearOwnerAuthCache() {
  ownerProfileCache = null
  ownerProfileTimestamp = 0
  allPgsCache = null
  allPgsTimestamp = 0
}

// ---------- PROFILE ----------

export async function getOwnerProfile(forceRefresh = false) {
  const now = Date.now()
  if (!forceRefresh && ownerProfileCache && (now - ownerProfileTimestamp < 10000)) {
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

export async function updateOwnerAddress(address) {
  const res = await api.patch('/mmp/owner/ownerProfile/address', address)
  clearOwnerAuthCache()
  return res.data
}

export async function uploadOwnerProfileImage(file) {
  const compressed = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.8 })
  const formData = new FormData()
  formData.append('file', compressed)
  const res = await api.post('/mmp/owner/profile/image', formData)
  clearOwnerAuthCache()
  return res.data
}

export async function uploadTenantProfileImage(file) {
  const compressed = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.8 })
  const formData = new FormData()
  formData.append('file', compressed)
  const res = await api.post('/mmp/tenants/profile/image', formData)
  return res.data
}

export async function uploadTenantKycDocuments({ photo, aadhaar }) {
  const formData = new FormData()
  if (photo) {
    const preparedPhoto = await prepareUploadFile(photo, {
      allowPdf: false,
      compressOptions: { maxWidth: 1000, maxHeight: 1000, maxSizeKB: 800 }
    })
    formData.append('photo', preparedPhoto)
  }
  if (aadhaar) {
    const preparedAadhaar = await prepareUploadFile(aadhaar, {
      allowPdf: true,
      compressOptions: { maxWidth: 1400, maxHeight: 1400, maxSizeKB: 800 }
    })
    formData.append('aadhaar', preparedAadhaar)
  }
  const res = await api.post('/mmp/tenants/documents/kyc', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return res.data
}

// ---------- PG ----------

export async function createPg(body) {
  const res = await api.post('/mmp/pg/create', body)
  clearOwnerAuthCache()
  return res.data
}

export async function getAllPgs(forceRefresh = false) {
  const now = Date.now()
  if (!forceRefresh && allPgsCache && (now - allPgsTimestamp < 10000)) {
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

export async function getPgDetailsById(id) {
  if (!id) {
    throw new Error('PG id is required')
  }
  const res = await api.get(`/mmp/pg/${id}`)
  return res.data
}

export async function getPublicPgDetailsById(id) {
  if (!id) {
    throw new Error('PG id is required')
  }
  const res = await api.get(`/mmp/pg/public/${id}`)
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

// ---------- FLOORS / BEDS ----------

export async function createFloor(payload) {
  const res = await api.post('/mmp/floor/Rooms/create', payload)
  return res.data
}

export async function getFloorsByPg(pgId) {
  const res = await api.get(`/mmp/floor/Rooms/pg/${pgId}`)
  return res.data
}

export async function createBed(payload) {
  const res = await api.post('/mmp/beds/newBed', payload)
  return res.data
}

export async function getBedDetails(bedId) {
  const res = await api.get(`/mmp/beds/${bedId}`)
  return res.data
}

// ---------- TENANTS ----------

export async function registerTenant(formData) {
  const res = await api.post('/mmp/tenants/register', formData)
  return res.data
}

export async function getAllTenants(pgId) {
  if (!pgId) {
    throw new Error('pgId is required to fetch tenants')
  }
  const res = await api.get(`/mmp/tenants/pg/${pgId}`)
  return res.data
}

export async function getUnassignedTenants(pgId) {
  if (!pgId) {
    throw new Error('pgId is required to fetch unassigned tenants')
  }
  const res = await api.get(`/mmp/tenants/pg/${pgId}/unassigned`)
  return res.data
}

export async function downloadBulkTenantTemplate(pgId) {
  if (!pgId) {
    throw new Error('pgId is required to download bulk tenant template')
  }
  const res = await api.get(`/mmp/tenants/pg/${pgId}/bulk-template`, {
    responseType: 'blob'
  })
  return res.data
}

export async function bulkUploadTenants(pgId, file) {
  if (!pgId) {
    throw new Error('pgId is required to upload tenants')
  }
  const formData = new FormData()
  formData.append('file', file)
  const res = await api.post(`/mmp/tenants/pg/${pgId}/bulk-upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return res.data
}

export async function assignTenantToBed(bedId, tenantId) {
  let actualBedId = bedId
  let actualTenantId = tenantId
  if (typeof bedId === 'object' && bedId !== null) {
    actualBedId = bedId.bedId
    actualTenantId = bedId.tenantId
  }
  const res = await api.post(`/mmp/beds/${actualBedId}/assign/${actualTenantId}`)
  return res.data
}

export async function getTenantDetails(tenantId) {
  try {
    const res = await api.get(`/mmp/tenants/${tenantId}`)
    return res.data
  } catch (e) {
    console.error('Failed to fetch tenant details', e)
    throw e
  }
}

export async function approveTenant(tenantId) {
  const res = await api.post(`/mmp/tenants/${tenantId}/approve`, {})
  return res.data
}
export async function getTenantHistory(tenantId) {
  try {
    const res = await api.get(`/mmp/tenants/owner/${tenantId}`)
    return res.data
  } catch (e) {
    console.error('Failed to fetch tenant details', e)
    throw e
  }
}

export async function markRentAsPaid(tenantId, payload) {
  const res = await api.post(
    `/mmp/tenants/${tenantId}/rent/pay`,
    payload
  )
  return res.data
}

export async function updateVacatingDate(tenantId, payload) {
  const res = await api.post(
    `/mmp/tenants/${tenantId}/vacating-date`,
    {
      vacatingDate: payload.vacatingDate,
      reason: payload.reason || null
    }
  )
  return res.data
}

export async function getTenantComplaints(page = 0, size = 5) {
  const res = await api.get('/mmp/complaints/my-complaints', {
    params: {
      page,
      size,
      sort: 'createdDate,desc'
    }
  })
  return res.data
}

/**
 * Create complaint (JSON or multipart/form-data when optional image is attached)
 */
export async function createComplaint(payload) {
  const requestBody = {
    pgId: payload.pgId,
    title: payload.title,
    description: payload.description || null,
    category: payload.category,
    complaintImageUrl: payload.complaintImageUrl || null
  }

  if (payload.image) {
    const preparedImage = await prepareUploadFile(payload.image, {
      allowPdf: false,
      compressOptions: { maxWidth: 1400, maxHeight: 1400, maxSizeKB: 800 }
    })
    const formData = new FormData()
    formData.append('request', JSON.stringify(requestBody))
    formData.append('image', preparedImage)
    const res = await api.post('/mmp/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return res.data
  }

  const res = await api.post('/mmp/complaints', requestBody)
  return res.data
}

export async function getOwnerComplaints(pgId, page = 0, size = 10) {
  const res = await api.get(`/mmp/complaints/pg/${pgId}`, {
    params: { page, size }
  })
  return res.data
}

export async function updateComplaintStatus(complaintId, payload) {
  return api.put(
    `/mmp/complaints/${complaintId}/status`,
    payload
  ).then(res => res.data)
}

export async function getOwnerCompleteDetails(ownerId) {
  return api.get(`/api/admin/owner/${ownerId}`)
}

export const deleteBed = (bedId) => {
  return api.delete(`/mmp/beds/${bedId}/delete`)
}

export const activateBed = (bedId) => {
  return api.post(`/mmp/beds/${bedId}/activate`)
}

export async function getFloorsRoomsWithBeds() {
  return api.get('/mmp/tenants/floors/rooms/with-beds')
}

export async function transferTenantFromBed(bedId, payload) {
  return api.put(`/mmp/beds/${bedId}/transfer-tenant`, payload)
}

export async function transferBed(bedId, payload) {
  return api.put(`/mmp/beds/${bedId}/transfer`, payload)
}

// ---------- DASHBOARD & ANALYTICS ----------
let ownerDashboardPromise = null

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

export async function getRevenueTrends(pgId) {
  const res = await api.get(`/mmp/owner/revenue-trends`, { params: { pgId } })
  return res.data
}

export async function getRealTimeAlerts(pgId) {
  const res = await api.get(`/mmp/owner/alerts`, { params: { pgId } })
  return res.data
}

// ---------- BOOKINGS ----------

export async function getBedAvailability(pgId) {
  const res = await api.get(`/api/bookings/pg/${pgId}/bed-availability`)
  return res.data
}

export async function createBooking(payload) {
  const res = await api.post('/api/bookings', payload)
  return res.data
}

export async function getBookingDetails(bookingId) {
  const res = await api.get(`/api/bookings/${bookingId}`)
  return res.data
}

export async function getPgBookingSummary(pgId) {
  const res = await api.get(`/api/bookings/pg/${pgId}/summary`)
  return res.data
}

export async function cancelBooking(bookingId, params) {
  const res = await api.post(`/api/bookings/${bookingId}/cancel`, null, { params })
  return res.data
}

export async function getAllBookings(pgId) {
  const res = await api.get(`/api/bookings/pg/${pgId}`)
  return res.data
}

export async function completeBooking(bookingId, payload) {
  const res = await api.post(`/api/bookings/${bookingId}/complete`, payload)
  return res.data
}

// ---------- WORKERS ----------

export async function createWorker(workerDetails, imageFile) {
  const formData = new FormData()
  // The backend expects the 'request' part as a JSON string
  formData.append('request', JSON.stringify(workerDetails))
  if (imageFile) {
    const compressed = await compressImage(imageFile, { maxWidth: 800, maxHeight: 800, quality: 0.8 })
    formData.append('file', compressed)
  }
  const res = await api.post('/mmp/workers', formData)
  return res.data
}

export async function getWorkers(pgId, params = {}) {
  const res = await api.get('/mmp/workers', {
    params: { pgId, ...params }
  })
  return res.data
}

export async function updateWorker(workerId, payload) {
  const res = await api.put(`/mmp/workers/${workerId}`, payload)
  return res.data
}

export async function updateWorkerStatus(workerId, status) {
  const res = await api.patch(`/mmp/workers/${workerId}/status`, null, {
    params: { status }
  })
  return res.data
}

export async function updateWorkerImage(workerId, file) {
  const compressed = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.8 })
  const formData = new FormData()
  formData.append('file', compressed)
  const res = await api.post(`/mmp/workers/${workerId}/image`, formData)
  return res.data
}

export async function deleteWorker(workerId) {
  const res = await api.delete(`/mmp/workers/${workerId}`)
  return res.data
}

// ---------- ACCOUNT DELETION ----------

export async function deleteOwnerAccount() {
  const res = await api.delete('/mmp/owner/delete-account')
  return res.data
}

// ---------- RENTS ----------

export async function getPgRentStatus(pgId, month, year) {
  const res = await api.get(`/mmp/owner/pg-rent-status/${pgId}`, {
    params: { month, year }
  })
  return res.data
}

// ---------- EXPENSES ----------

export async function createExpense(payload) {
  const res = await api.post('/mmp/expenses', payload)
  return res.data
}

export async function updateExpense(expenseId, payload) {
  const res = await api.put(`/mmp/expenses/${expenseId}`, payload)
  return res.data
}

export async function deleteExpense(expenseId) {
  const res = await api.delete(`/mmp/expenses/${expenseId}`)
  return res.data
}

export async function getExpensesRange(pgId, startDate, endDate) {
  const res = await api.get(`/mmp/expenses/pg/${pgId}/range`, {
    params: { startDate, endDate }
  })
  return res.data
}

export async function getExpenseAnalytics(pgId, startDate, endDate) {
  const res = await api.get(`/mmp/expenses/pg/${pgId}/analytics`, {
    params: { startDate, endDate }
  })
  return res.data
}

export async function getExpenseCategories() {
  const res = await api.get('/mmp/expenses/categories')
  return res.data
}

export async function getMonthlyGraphData(pgId, months = 12) {
  const res = await api.get(`/mmp/expenses/pg/${pgId}/monthly-graph`, {
    params: { months }
  })
  return res.data
}
