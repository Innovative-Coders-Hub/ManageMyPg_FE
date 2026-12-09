import React, { useState, useEffect, useCallback } from 'react'
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
  Mail,
  Phone,
  Building2,
  RefreshCw,
  Loader2,
  X,
  MessageSquare,
  AlertTriangle,
  Users,
  IndianRupee,
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from '../components/SEO'
import {
  getAdminOwnerDeletionRequests,
  reviewAdminOwnerDeletionRequest,
} from '../api/deletionRequests'

const ROLE_TABS = ['OWNER', 'TENANT', 'ALL']
const STATUS_TABS = ['PENDING', 'UNDER_REVIEW', 'ACTION_REQUIRED', 'COMPLETED', 'REJECTED', 'CANCELLED', 'ALL']
const ACTIVE_STATUSES = ['PENDING', 'UNDER_REVIEW', 'ACTION_REQUIRED']

export default function AdminDeletionRequests() {
  const [roleFilter, setRoleFilter] = useState('OWNER')
  const [statusFilter, setStatusFilter] = useState('PENDING')
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  const [reviewModal, setReviewModal] = useState({
    open: false,
    request: null,
    action: 'APPROVE',
  })
  const [remarks, setRemarks] = useState('')
  const [retentionNotes, setRetentionNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadRequests = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminOwnerDeletionRequests(statusFilter, roleFilter)
      setRequests(res?.data?.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load deletion requests')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, roleFilter])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  function openReviewModal(request, action) {
    setReviewModal({ open: true, request, action })
    setRemarks('')
    setRetentionNotes('')
  }

  async function handleSubmitReview() {
    const { request, action } = reviewModal
    if (!request) return
    if ((action === 'REJECT' || action === 'REQUEST_ACTION') && !remarks.trim()) {
      toast.error('Remarks are required when rejecting or requesting further action.')
      return
    }
    setSubmitting(true)
    try {
      await reviewAdminOwnerDeletionRequest(request.id, action, remarks.trim(), retentionNotes.trim())
      toast.success('Deletion request updated. Requester has been notified.')
      setReviewModal({ open: false, request: null, action: 'APPROVE' })
      loadRequests()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  const badgeStyle = (status) => {
    if (status === 'COMPLETED' || status === 'APPROVED') return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    if (status === 'REJECTED') return 'bg-rose-50 text-rose-700 border-rose-200'
    if (status === 'ACTION_REQUIRED') return 'bg-orange-50 text-orange-700 border-orange-200'
    if (status === 'UNDER_REVIEW') return 'bg-indigo-50 text-indigo-700 border-indigo-200'
    if (status === 'CANCELLED') return 'bg-slate-100 text-slate-600 border-slate-200'
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4 sm:px-6 lg:px-8">
      <SEO
        title="Deletion Requests | Admin Console"
        description="Monitor all account deletion requests and review PG owner deletion requests."
      />

      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-black text-rose-600 uppercase tracking-widest">
              <ShieldAlert size={14} />
              <span>Admin Compliance &amp; Audit Console</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 mt-1">Account Deletion Requests</h1>
            <p className="text-xs font-medium text-slate-500 mt-1">
              Review Owner requests (with active PG/tenant impact) and monitor Tenant deletion requests across the platform.
            </p>
          </div>
          <button
            onClick={loadRequests}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors self-start sm:self-auto"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Role Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {ROLE_TABS.map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${
                  roleFilter === role
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {role === 'ALL' ? 'All Roles' : `${role} Requests`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${
                  statusFilter === tab
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center gap-3 text-slate-500 text-sm font-semibold">
            <Loader2 className="animate-spin text-indigo-600" size={20} />
            Loading deletion requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Clock className="mx-auto text-slate-300 mb-3" size={36} />
            <p className="text-sm font-bold text-slate-700">No deletion requests match this filter.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col lg:flex-row lg:items-start justify-between gap-6"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-slate-100 text-slate-700">
                      {req.requesterRole}
                    </span>
                    <h3 className="text-base font-black text-slate-900">
                      {req.requesterName || req.ownerName || 'User'}
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${badgeStyle(req.status)}`}>
                      {req.status}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      Requested: {req.requestedAt ? new Date(req.requestedAt).toLocaleString() : '-'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
                    {req.requesterEmail && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail size={14} className="text-slate-400" />
                        {req.requesterEmail}
                      </span>
                    )}
                    {req.requesterPhone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={14} className="text-slate-400" />
                        {req.requesterPhone}
                      </span>
                    )}
                    {req.pgName && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 size={14} className="text-slate-400" />
                        {req.pgName}
                      </span>
                    )}
                  </div>

                  {req.requesterRole === 'OWNER' && (
                    <div className="flex flex-wrap gap-3 bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs font-bold text-amber-900">
                      <span className="inline-flex items-center gap-1">
                        <Building2 size={14} /> Active PGs: {req.activePgCount ?? 0} / {req.pgCount ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={14} /> Active Tenants: {req.activeTenantCount ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IndianRupee size={14} /> Pending Tenant Dues: ₹{Number(req.pendingRentAmount || 0).toFixed(0)}
                      </span>
                    </div>
                  )}

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                      Deletion Reason
                    </p>
                    <p className="text-xs font-medium text-slate-800 whitespace-pre-wrap">{req.reason}</p>
                  </div>

                  {req.reviewRemarks && (
                    <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 text-xs text-slate-700">
                      <span className="font-black text-indigo-700">Reviewer Remarks: </span>
                      {req.reviewRemarks}
                    </div>
                  )}

                  {req.retentionNotes && (
                    <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3 text-xs text-emerald-900">
                      <span className="font-black">Retention Notes: </span>
                      {req.retentionNotes}
                      {req.completedAt && (
                        <span className="text-emerald-700 ml-2">
                          (Completed {new Date(req.completedAt).toLocaleString()} by {req.processedBy})
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {req.requesterRole === 'OWNER' && ACTIVE_STATUSES.includes(req.status) && (
                  <div className="flex sm:flex-row lg:flex-col gap-2 shrink-0">
                    {req.status === 'PENDING' && (
                      <button
                        onClick={() => openReviewModal(req, 'MARK_UNDER_REVIEW')}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black uppercase tracking-wider"
                      >
                        <Clock size={14} />
                        Mark Under Review
                      </button>
                    )}
                    <button
                      onClick={() => openReviewModal(req, 'REQUEST_ACTION')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-black uppercase tracking-wider"
                    >
                      <AlertTriangle size={14} />
                      Action Required
                    </button>
                    <button
                      onClick={() => openReviewModal(req, 'APPROVE')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider shadow-sm"
                    >
                      <CheckCircle2 size={14} />
                      Approve &amp; Complete
                    </button>
                    <button
                      onClick={() => openReviewModal(req, 'REJECT')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[11px] font-black uppercase tracking-wider"
                    >
                      <XCircle size={14} />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {reviewModal.open && reviewModal.request && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !submitting && setReviewModal({ open: false, request: null, action: 'APPROVE' })}
          />
          <div className="relative z-10 max-w-md w-full bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare size={18} className="text-indigo-600" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                  {reviewModal.action.replace('_', ' ')}
                </h3>
              </div>
              <button
                disabled={submitting}
                onClick={() => setReviewModal({ open: false, request: null, action: 'APPROVE' })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  Remarks {(reviewModal.action === 'REJECT' || reviewModal.action === 'REQUEST_ACTION') ? '(Required)' : '(Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter admin remarks..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {reviewModal.action === 'APPROVE' && (
                <div>
                  <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Retention Notes (Optional — defaults to standard policy)
                  </label>
                  <textarea
                    rows={2}
                    value={retentionNotes}
                    onChange={(e) => setRetentionNotes(e.target.value)}
                    placeholder="Specify which financial/PG records are retained and why..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  disabled={submitting}
                  onClick={() => setReviewModal({ open: false, request: null, action: 'APPROVE' })}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  disabled={submitting}
                  onClick={handleSubmitReview}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white flex items-center justify-center gap-2 ${
                    reviewModal.action === 'APPROVE'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  } disabled:opacity-50`}
                >
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
