import api from './api'

/* ================= ADMIN SUBSCRIPTION APIs ================= */

export const getAdminSubscriptionSummary = () =>
  api.get('/api/admin/subscriptions/summary')

export const getAdminSubscriptionPlans = (activeOnly = false) =>
  api.get('/api/admin/subscriptions/plans', { params: { activeOnly } })

export const createAdminSubscriptionPlan = (payload) =>
  api.post('/api/admin/subscriptions/plans', payload)

export const updateAdminSubscriptionPlan = (planId, payload) =>
  api.put(`/api/admin/subscriptions/plans/${planId}`, payload)

export const toggleAdminSubscriptionPlanStatus = (planId, active) =>
  api.patch(`/api/admin/subscriptions/plans/${planId}/status`, null, { params: { active } })

export const getAdminSubscriptions = (params = {}) =>
  api.get('/api/admin/subscriptions', { params })

export const getAdminSubscriptionById = (subscriptionId) =>
  api.get(`/api/admin/subscriptions/${subscriptionId}`)

export const assignAdminPgSubscription = (payload) =>
  api.post('/api/admin/subscriptions', payload)

export const updateAdminPgSubscription = (subscriptionId, payload) =>
  api.put(`/api/admin/subscriptions/${subscriptionId}`, payload)

export const cancelAdminPgSubscription = (subscriptionId, reason) =>
  api.post(`/api/admin/subscriptions/${subscriptionId}/cancel`, { reason })

export const getAdminSubscriptionPayments = (params = {}) =>
  api.get('/api/admin/subscriptions/payments', { params })

export const exportAdminSubscriptionsCsv = () =>
  api.get('/api/admin/subscriptions/export', { responseType: 'blob' })

/* ================= OWNER SUBSCRIPTION APIs ================= */

export const getOwnerSubscriptions = () =>
  api.get('/api/subscriptions/my-pgs')

export const getOwnerPgSubscription = (pgId) =>
  api.get(`/api/subscriptions/pg/${pgId}`)

export const createOwnerSubscriptionOrder = (pgId) =>
  api.post(`/api/subscriptions/pg/${pgId}/create-order`, {})

export const verifyOwnerSubscriptionPayment = (payload) =>
  api.post('/api/subscriptions/verify-payment', payload)

export const markOwnerSubscriptionPaymentFailed = (orderId, payload) =>
  api.post(`/api/subscriptions/payments/${encodeURIComponent(orderId)}/mark-failed`, payload)

/* ================= UI PRICING PREVIEW (DISPLAY ONLY — SERVER IS AUTHORITATIVE) ================= */

export function previewSubscriptionPricing({
  basePrice = 0,
  pricingType = 'STANDARD',
  discountAmount = 0,
  customBaseAmount = 0,
  gstApplicable = true,
  gstPercent = 18,
}) {
  const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100
  const base = Math.max(0, round2(basePrice))
  let discount = 0
  let salePrice = base

  if (pricingType === 'DISCOUNT_AMOUNT') {
    discount = Math.min(base, Math.max(0, round2(discountAmount)))
    salePrice = round2(base - discount)
  } else if (pricingType === 'CUSTOM_BASE_PRICE') {
    const custom = Math.max(0, round2(customBaseAmount))
    discount = custom < base ? round2(base - custom) : 0
    salePrice = custom
  }

  const pct = gstApplicable ? Math.min(100, Math.max(0, round2(gstPercent))) : 0
  const gstAmount = gstApplicable ? round2((salePrice * pct) / 100) : 0
  const finalAmount = round2(salePrice + gstAmount)

  return { base, discount, salePrice, gstApplicable, gstPercent: pct, gstAmount, finalAmount }
}
