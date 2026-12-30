import React, { useState, useEffect, useCallback } from 'react'
import {
  UserX,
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
} from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from '../components/SEO'
import {
  getOwnerTenantDeletionRequests,
  reviewOwnerTenantDeletionRequest,
} from '../api/deletionRequests'

const STATUS_TABS = ['PENDING', 'UNDER_REVIEW', 'ACTION_REQUIRED', 'COMPLETED', 'REJECTED', 'CANCELLED', 'ALL']
const ACTIVE_STATUSES = ['PENDING', 'UNDER_REVIEW', 'ACTION_REQUIRED']

export default function TenantDeletionRequests() {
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
      const res = await getOwnerTenantDeletionRequests(null, statusFilter)
      setRequests(res?.data?.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load tenant deletion requests')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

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
      await reviewOwnerTenantDeletionRequest(request.id, action, remarks.trim(), retentionNotes.trim())
      toast.success('Tenant deletion request updated. Tenant has been notified.')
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
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO
        title="Tenant Deletion Requests | ManageMyPG"
        description="Review and process tenant account deletion requests."
      />

      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
              <UserX size={14} />
              <span>Owner Review Queue</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5">
              Tenant Account Deletion Requests
            </h1>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Review vacated tenants&apos; deletion requests. Approval removes personal documents &amp; login access while preserving rent ledger history.
            </p>
          </div>
          <button
            onClick={loadRequests}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f0f4f9] hover:bg-[#eaf3ff] text-slate-700 hover:text-[#1d7af2] border border-[#e7edf5] text-xs font-bold transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6 space-y-6">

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

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center gap-3 text-slate-500 text-sm font-semibold">
            <Loader2 className="animate-spin text-indigo-600" size={20} />
            Loading tenant deletion requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Clock className="mx-auto text-slate-300 mb-3" size={36} />
            <p className="text-sm font-bold text-slate-700">No tenant deletion requests match this filter.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col lg:flex-row lg:items-start justify-between gap-6"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-base font-black text-slate-900">
                      {req.requesterName || 'Tenant'}
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${badgeStyle(req.status)}`}>
                      {req.status}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      Requested: {req.requestedAt ? new Date(req.requestedAt).toLocaleString() : '-'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
                    {req.pgName && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 size={14} className="text-slate-400" />
                        {req.pgName}
                      </span>
                    )}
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
                    <span className="text-slate-500">
                      Pending Dues: ₹{Number(req.pendingAmount || 0).toFixed(0)}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                      Deletion Reason
                    </p>
                    <p className="text-xs font-medium text-slate-800 whitespace-pre-wrap">{req.reason}</p>
                  </div>

                  {req.reviewRemarks && (
                    <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 text-xs text-slate-700">
                      <span className="font-black text-indigo-700">Owner Remarks: </span>
                      {req.reviewRemarks}
                    </div>
                  )}

                  {req.retentionNotes && (
                    <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3 text-xs text-emerald-900">
                      <span className="font-black">Retention Notes: </span>
                      {req.retentionNotes}
                    </div>
                  )}
                </div>

                {ACTIVE_STATUSES.includes(req.status) && (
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
                  placeholder="Enter remarks..."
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
                    placeholder="Specify which rent/bed records are retained..."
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
