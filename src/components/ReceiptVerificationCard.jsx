import React, { useState } from 'react'
import {
  ShieldCheck,
  ShieldAlert,
  Ban,
  Clock,
  Download,
  Building2,
  User,
  Calendar,
  CreditCard,
  Loader2,
  X
} from 'lucide-react'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import api from '../api/api'
import { voidPaymentReceipt } from '../api/ownerRentApi'
import AuthImage from './AuthImage'

const formatDateOnly = (val) => {
  if (!val) return '—'
  const d = dayjs(val)
  return d.isValid() ? d.format('DD MMM YYYY') : String(val)
}

const formatStayPeriod = (result) => {
  const from = result?.billingPeriodFrom ? formatDateOnly(result.billingPeriodFrom) : ''
  const to = result?.billingPeriodTo ? formatDateOnly(result.billingPeriodTo) : ''
  if (from && to) return from === to ? from : `${from} – ${to}`
  return from || to || '—'
}

const getStayTypeLabel = (stayType) => {
  if (stayType === 'DAILY') return 'Daily'
  if (stayType === 'WEEKLY') return 'Weekly'
  return 'Monthly'
}

const STATUS_CONFIG = {
  ACTIVE: {
    badge: 'Verified Active Receipt',
    icon: ShieldCheck,
    borderClass: 'border-emerald-200',
    headerBg: 'bg-emerald-50/90 border-b border-emerald-200/80',
    badgeClass: 'bg-emerald-600 text-white',
    iconWrap: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20',
    textClass: 'text-emerald-800',
  },
  VOIDED: {
    badge: 'Voided Receipt',
    icon: Ban,
    borderClass: 'border-rose-200',
    headerBg: 'bg-rose-50/90 border-b border-rose-200/80',
    badgeClass: 'bg-rose-600 text-white',
    iconWrap: 'bg-rose-600 text-white shadow-sm shadow-rose-600/20',
    textClass: 'text-rose-800',
  },
  NOT_SETTLED: {
    badge: 'Not Fully Settled',
    icon: Clock,
    borderClass: 'border-amber-200',
    headerBg: 'bg-amber-50/90 border-b border-amber-200/80',
    badgeClass: 'bg-amber-600 text-white',
    iconWrap: 'bg-amber-500 text-white shadow-sm shadow-amber-500/20',
    textClass: 'text-amber-800',
  },
  INVALID: {
    badge: 'Invalid / Unauthorized',
    icon: ShieldAlert,
    borderClass: 'border-rose-200',
    headerBg: 'bg-rose-50/90 border-b border-rose-200/80',
    badgeClass: 'bg-rose-700 text-white',
    iconWrap: 'bg-rose-700 text-white shadow-sm shadow-rose-700/20',
    textClass: 'text-rose-800',
  },
}

export default function ReceiptVerificationCard({
  result,
  showCheckAllButton = false,
  onCheckAllProperties,
  onVoided,
}) {
  const [downloading, setDownloading] = useState(false)
  const [voidModalOpen, setVoidModalOpen] = useState(false)
  const [voidReason, setVoidReason] = useState('')
  const [revertRentEntry, setRevertRentEntry] = useState(false)
  const [voiding, setVoiding] = useState(false)

  if (!result) return null

  const cfg = STATUS_CONFIG[result.status] || STATUS_CONFIG.INVALID
  const StatusIcon = cfg.icon
  const isShortTerm = result.stayType === 'DAILY' || result.stayType === 'WEEKLY'
  const stayTypeLabel = getStayTypeLabel(result.stayType)
  const isPgMismatch = result.status === 'INVALID' && /current pg/i.test(result.message || '')

  const handleDownloadPdf = async () => {
    if (!result.receiptId) return
    setDownloading(true)
    try {
      const res = await api.get(`/mmp/receipts/${encodeURIComponent(result.receiptId)}/pdf`, {
        responseType: 'blob',
      })
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      const safeNo = (result.receiptNumber || result.receiptId).replace(/[^a-zA-Z0-9_-]/g, '_')
      link.href = url
      link.download = `Rent_Receipt_${safeNo}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to download receipt PDF.')
    } finally {
      setDownloading(false)
    }
  }

  const handleVoidConfirm = async (e) => {
    e.preventDefault()
    if (!result.receiptId || !voidReason.trim()) return
    setVoiding(true)
    try {
      await voidPaymentReceipt(result.receiptId, voidReason.trim(), revertRentEntry)
      toast.success(
        revertRentEntry
          ? `Receipt ${result.receiptNumber || ''} voided and rent ledger reverted.`
          : `Receipt ${result.receiptNumber || ''} has been voided.`
      )
      setVoidModalOpen(false)
      setVoidReason('')
      setRevertRentEntry(false)
      if (onVoided) await onVoided()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to void receipt.')
    } finally {
      setVoiding(false)
    }
  }

  return (
    <>
      <div className={`bg-white rounded-2xl border overflow-hidden shadow-[0_6px_24px_rgba(15,23,42,0.06)] ${cfg.borderClass}`}>
        {/* Result Banner Header */}
        <div className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cfg.headerBg}`}>
          <div className="flex items-start gap-3.5">
            <div className={`p-3 rounded-2xl shrink-0 ${cfg.iconWrap}`}>
              <StatusIcon size={22} />
            </div>
            <div>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${cfg.badgeClass}`}>
                {cfg.badge}
              </span>
              <p className={`text-sm font-semibold mt-1.5 ${cfg.textClass}`}>{result.message}</p>
              {isPgMismatch && showCheckAllButton && onCheckAllProperties && (
                <button
                  type="button"
                  onClick={onCheckAllProperties}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100/60 transition-colors cursor-pointer"
                >
                  <Building2 size={13} />
                  Check Across All My Properties
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {result.receiptNumber && (
              <span className="text-xs font-bold text-[#172033] bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
                {result.receiptNumber}
              </span>
            )}
            {result.status === 'ACTIVE' && result.receiptId && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1d7af2] hover:bg-[#1565d8] disabled:opacity-60 text-white text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                >
                  {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setVoidReason(''); setRevertRentEntry(false); setVoidModalOpen(true) }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                >
                  <Ban size={14} />
                  <span>Void Receipt</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {result.status === 'VOIDED' && result.voidReason && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800">
              <div className="font-bold">Void Reason</div>
              <p className="mt-0.5 font-medium">{result.voidReason}</p>
              {result.voidedAt && (
                <span className="block text-[11px] text-rose-600 mt-1">
                  Voided on {dayjs(result.voidedAt).format('DD MMM YYYY, hh:mm A')}
                </span>
              )}
            </div>
          )}

          {(result.status === 'ACTIVE' || result.status === 'VOIDED' || result.status === 'NOT_SETTLED') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Tenant & Bed */}
              <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] p-4 flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#eaf3ff] text-[#1d7af2] shrink-0 overflow-hidden flex items-center justify-center border border-[#cce1fb]">
                  {result.tenantProfileImageUrl ? (
                    <AuthImage
                      src={result.tenantProfileImageUrl}
                      alt={result.tenantName || 'Resident'}
                      className="h-full w-full object-cover"
                      fallback={<User size={18} />}
                    />
                  ) : (
                    <User size={18} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-400">Resident &amp; Bed</div>
                  <div className="text-sm font-bold text-[#172033] mt-0.5 truncate">{result.tenantName || '—'}</div>
                  <div className="text-xs font-medium text-slate-600 mt-0.5">{result.bedDetail || 'Not assigned'}</div>
                </div>
              </div>

              {/* Property */}
              <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] p-4 flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
                  <Building2 size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-400">PG Property</div>
                  <div className="text-sm font-bold text-[#172033] mt-0.5 truncate">{result.pgName || '—'}</div>
                  {result.pgAddress && (
                    <div className="text-xs font-medium text-slate-600 mt-0.5 line-clamp-2">{result.pgAddress}</div>
                  )}
                </div>
              </div>

              {/* Payment Summary */}
              <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] p-4 flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
                  <CreditCard size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-400">Amount Recorded (Net Paid)</div>
                  <div className="text-lg font-black text-emerald-700 mt-0.5 leading-tight">
                    ₹{Number(result.amountPaid || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="text-xs font-medium text-slate-600 mt-1">
                    {isShortTerm ? 'Stay Rent' : 'Monthly Rent'}: ₹{Number(result.monthlyRentTotal || 0).toLocaleString('en-IN')} • {result.paymentMode || 'CASH'}
                  </div>
                  {Number(result.referralDiscountAmount || 0) > 0 && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      Referral: {result.referralCode || 'Applied'} (-₹{Number(result.referralDiscountAmount).toLocaleString('en-IN')})
                    </div>
                  )}
                </div>
              </div>

              {/* Stay Type & Period */}
              <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] p-4 flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 shrink-0">
                  <Calendar size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-400">
                    {isShortTerm ? 'Stay Type & Period' : 'Stay Type & Billing Period'}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-700">
                      {stayTypeLabel}
                    </span>
                    <span className="text-sm font-bold text-[#172033]">
                      {isShortTerm ? formatStayPeriod(result) : (result.rentMonth || '—')}
                    </span>
                  </div>
                  {!isShortTerm && result.billingPeriodFrom && (
                    <div className="text-xs font-medium text-slate-600 mt-1">
                      Period: {formatStayPeriod(result)}
                    </div>
                  )}
                  <div className="text-xs font-medium text-slate-500 mt-1">
                    Recorded: {result.paidAt ? dayjs(result.paidAt).format('DD MMM YYYY, hh:mm A') : '—'}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-500">
            <span>
              Always match the tenant name, stay type, amount, and stay period above against the presented payment slip.
            </span>
            {result.verifiedAt && (
              <span className="shrink-0 text-slate-400">
                Checked {dayjs(result.verifiedAt).format('DD MMM YYYY, hh:mm A')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Void Receipt Confirmation Modal */}
      {voidModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleVoidConfirm}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-rose-50 border-b border-rose-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-600 text-white">
                  <Ban size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-rose-900">Void Payment Receipt</h3>
                  <p className="text-[11px] font-medium text-rose-700">{result.receiptNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVoidModalOpen(false)}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Voiding permanently marks this receipt as invalid for QR verification and PDF download. This action cannot be undone.
              </p>
              <div>
                <label className="block text-xs font-bold text-[#172033] mb-1.5">
                  Reason for voiding <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="e.g. Entered wrong payment mode or duplicate entry"
                  className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs font-medium text-[#172033] focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  required
                />
              </div>
              {Number(result.amountPaid || 0) > 0 && (
                <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={revertRentEntry}
                    onChange={(e) => setRevertRentEntry(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-amber-300 text-rose-600 focus:ring-rose-500"
                  />
                  <span className="text-[11px] leading-relaxed text-amber-900">
                    <span className="font-bold">
                      Also revert ₹{Number(result.amountPaid).toLocaleString('en-IN')} from the tenant's rent ledger
                    </span>
                    <span className="block text-amber-700">
                      Leave unchecked if only fixing a typo or re-issuing the receipt. Check this if the payment was entered by mistake.
                    </span>
                  </span>
                </label>
              )}
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setVoidModalOpen(false)}
                disabled={voiding}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={voiding || !voidReason.trim()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {voiding ? <Loader2 size={14} className="animate-spin" /> : <Ban size={14} />}
                <span>{voiding ? 'Voiding...' : 'Confirm Void'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
