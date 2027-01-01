import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Calendar, AlertCircle, CheckCircle2, Loader2, Clock } from 'lucide-react'
import dayjs from 'dayjs'
import { getNoticeCycleInfo, minVacateDate } from '../utills/dateUtils'
import { previewVacateSettlement } from '../../api/ownerAuth'
import toast from 'react-hot-toast'

export default function VacateTenantModal({
  open,
  tenant,
  currentDate,
  onClose,
  onSave,
}) {
  const [date, setDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewSummary, setPreviewSummary] = useState(null)
  const [settledPaidAmount, setSettledPaidAmount] = useState('')
  const [settledRefundAmount, setSettledRefundAmount] = useState('')
  const [adjustAdvanceAgainstDues, setAdjustAdvanceAgainstDues] = useState(true)
  const [approvedAdvanceRefund, setApprovedAdvanceRefund] = useState('')
  const [paymentMode, setPaymentMode] = useState('CASH')
  const [settlementNotes, setSettlementNotes] = useState('')
  const [settlementResult, setSettlementResult] = useState(null)
  const previewReqIdRef = useRef(0)
  const refundDebounceRef = useRef(null)

  useEffect(() => {
    return () => {
      if (refundDebounceRef.current) clearTimeout(refundDebounceRef.current)
    }
  }, [])

  const effectiveEnd = tenant?.end || currentDate
  const joiningDate = tenant?.dateOfJoining || tenant?.start || null
  const isShortTermStay =
    tenant?.joiningType === 'DAILY' || tenant?.joiningType === 'WEEKLY'

  useEffect(() => {
    if (!open) return

    if (effectiveEnd) {
      setDate(dayjs(effectiveEnd).format('YYYY-MM-DD'))
    } else if (isShortTermStay) {
      setDate(dayjs().format('YYYY-MM-DD'))
    } else {
      setDate(dayjs(minVacateDate(joiningDate)).format('YYYY-MM-DD'))
    }

    setPreviewSummary(null)
    setSettledPaidAmount('')
    setSettledRefundAmount('')
    setAdjustAdvanceAgainstDues(true)
    setApprovedAdvanceRefund('')
    setPaymentMode('CASH')
    setSettlementNotes('')
    setSettlementResult(null)
  }, [effectiveEnd, isShortTermStay, joiningDate, open])

  if (!open) return null

  const todayStr = dayjs().format('YYYY-MM-DD')
  const todayNoticeInfo = getNoticeCycleInfo(joiningDate, todayStr)
  const selectedDate = dayjs(date)
  const isToday = date && selectedDate.isSame(dayjs(), 'day')
  const savedNoticeDate = isShortTermStay
    ? ''
    : tenant?.noticeDate
      ? dayjs(tenant.noticeDate).format('YYYY-MM-DD')
      : tenant?.expectedVacatingDate
        ? dayjs(tenant.expectedVacatingDate).subtract(30, 'day').format('YYYY-MM-DD')
        : ''
  const hasNoticeSchedule = !isShortTermStay && Boolean(tenant?.noticeDate || tenant?.expectedVacatingDate)
  const suddenVacation = !savedNoticeDate
  const expectedVacatingDate = isShortTermStay
    ? ''
    : tenant?.expectedVacatingDate
      ? dayjs(tenant.expectedVacatingDate).format('YYYY-MM-DD')
      : savedNoticeDate
        ? getNoticeCycleInfo(joiningDate, savedNoticeDate).cycleEnd
        : ''
  const scheduledExpectedDate = dayjs(expectedVacatingDate || todayNoticeInfo.cycleEnd)
  const nextCycleStartDate = expectedVacatingDate
    ? dayjs(expectedVacatingDate).add(1, 'day').format('YYYY-MM-DD')
    : todayNoticeInfo.nextCycleStart
  const hasValidSavedNotice = Boolean(savedNoticeDate) && !dayjs(savedNoticeDate).isAfter(selectedDate, 'day')
  const isNewNoticeBlocked = !isShortTermStay && !savedNoticeDate && !isToday && !todayNoticeInfo.inWindow
  const isValidSelectedDate = selectedDate.isValid() && !selectedDate.isBefore(dayjs(), 'day')
  const canSave = Boolean(date)
    && isValidSelectedDate
    && (!savedNoticeDate || hasValidSavedNotice)
    && !isNewNoticeBlocked
    && (!isToday || suddenVacation || hasValidSavedNotice)

  const handlePreset = (type) => {
    if (type === 'today') {
      setDate(todayStr)
    } else if (type === 'cycleEnd') {
      setDate(todayNoticeInfo.cycleEnd)
    }
  }

  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    try {
      if (isToday) {
        if (previewSummary) return
        if (!tenant?.id) {
          throw new Error('Unable to preview settlement because the tenant ID is missing')
        }
        const preview = await previewVacateSettlement(tenant.id, {
          vacatingDate: date,
          reason: null,
          noticeDate: suddenVacation ? null : (savedNoticeDate || null),
          suddenVacation,
        })
        setPreviewSummary(preview)
        const initAdjust = preview?.adjustAdvanceAgainstDues !== false
        setAdjustAdvanceAgainstDues(initAdjust)
        setApprovedAdvanceRefund(
          preview?.ownerControlledAdvance
            ? String(preview?.approvedAdvanceRefund ?? 0)
            : ''
        )
        setSettledPaidAmount('')
        setSettledRefundAmount('')
        return
      }

      const res = await onSave({
        vacatingDate: date,
        reason: null,
        noticeDate: savedNoticeDate || dayjs().format('YYYY-MM-DD'),
        suddenVacation: false,
      })
      if (res && (res.vacated || res.isVacated)) {
        setSettlementResult(res)
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to calculate settlement')
    } finally {
      setSaving(false)
    }
  }

  const readBackendPreview = (preview) => {
    if (!preview) {
      return {
        pending: 0,
        refund: 0,
        advanceAdjusted: 0,
        advanceRetained: 0,
        maxRefundable: 0,
        approvedRefund: 0,
        autoRetainAll: false,
      }
    }
    const autoRetainAll = Boolean(preview.ownerControlledAdvance)
      && Number(preview.totalPayable || 0) > 0
      && preview.adjustAdvanceAgainstDues === false
      && Number(preview.advanceRefund || 0) <= 0
    return {
      pending: Number(preview.pendingAmount || 0),
      refund: Number(preview.totalRefundAmount ?? preview.refundAmount ?? 0),
      advanceAdjusted: Number(preview.advanceAdjustedAmount || 0),
      advanceRetained: Number(preview.advanceRetainedAmount || 0),
      maxRefundable: Number(preview.maxRefundableAdvance || 0),
      approvedRefund: Number(preview.approvedAdvanceRefund || 0),
      autoRetainAll,
    }
  }

  const livePreview = readBackendPreview(previewSummary)

  const refreshBackendPreview = async ({ nextAdjustAdvance, nextApprovedRefund, syncInput = true }) => {
    if (!tenant?.id || !date) return
    const reqId = ++previewReqIdRef.current
    setPreviewLoading(true)
    try {
      const preview = await previewVacateSettlement(tenant.id, {
        vacatingDate: date,
        reason: null,
        noticeDate: suddenVacation ? null : (savedNoticeDate || null),
        suddenVacation,
        adjustAdvanceAgainstDues: nextAdjustAdvance,
        approvedAdvanceRefund: nextApprovedRefund,
      })
      if (reqId !== previewReqIdRef.current) return
      setPreviewSummary(preview)
      setAdjustAdvanceAgainstDues(preview?.adjustAdvanceAgainstDues !== false)
      if (syncInput) {
        setApprovedAdvanceRefund(
          preview?.ownerControlledAdvance
            ? String(preview?.approvedAdvanceRefund ?? 0)
            : ''
        )
      }
    } catch (err) {
      if (reqId !== previewReqIdRef.current) return
      toast.error(err?.response?.data?.message || 'Failed to recalculate settlement')
    } finally {
      if (reqId === previewReqIdRef.current) setPreviewLoading(false)
    }
  }

  const handleConfirmSettlement = async () => {
    if (!previewSummary || previewLoading) return
    const calcPending = livePreview.pending
    const calcRefund = livePreview.refund
    const paidNum = Number(settledPaidAmount || 0)
    const refundNum = previewSummary.ownerControlledAdvance
      ? livePreview.approvedRefund
      : Number(settledRefundAmount || 0)

    if (previewSummary.ownerControlledAdvance && !livePreview.autoRetainAll) {
      const entered = Number(approvedAdvanceRefund || 0)
      if (!Number.isFinite(entered) || entered < 0 || entered > livePreview.maxRefundable) {
        toast.error(`Approved advance refund must be between ₹0 and ₹${livePreview.maxRefundable.toLocaleString('en-IN')}`)
        return
      }
    }
    if (calcPending > 0 && (!settledPaidAmount.trim() || !Number.isFinite(paidNum) || paidNum <= 0)) {
      toast.error('Please enter a valid paid amount')
      return
    }
    if (calcPending > 0 && paidNum > calcPending) {
      toast.error('Paid amount cannot exceed the calculated settlement due')
      return
    }
    if (calcPending > 0 && paidNum < calcPending && settlementNotes.trim().length < 3) {
      toast.error('Please enter a negotiation reason for paying less than calculated due')
      return
    }
    if (!previewSummary.ownerControlledAdvance && calcPending <= 0 && calcRefund > 0 && (!settledRefundAmount.trim() || !Number.isFinite(refundNum) || refundNum <= 0)) {
      toast.error('Please enter a valid refund amount')
      return
    }
    if (!previewSummary.ownerControlledAdvance && calcPending <= 0 && calcRefund > 0 && refundNum > calcRefund) {
      toast.error('Refund amount cannot exceed the calculated refundable advance')
      return
    }

    setSaving(true)
    try {
      const res = await onSave({
        vacatingDate: date,
        reason: null,
        noticeDate: suddenVacation ? null : (savedNoticeDate || null),
        suddenVacation,
        confirmSettlement: true,
        adjustAdvanceAgainstDues: previewSummary.ownerControlledAdvance ? adjustAdvanceAgainstDues : null,
        approvedAdvanceRefund: previewSummary.ownerControlledAdvance ? livePreview.approvedRefund : null,
        settledPaidAmount: calcPending > 0 ? paidNum : 0,
        settledRefundAmount: calcRefund > 0 ? refundNum : 0,
        paymentMode,
        settlementNotes: settlementNotes.trim() || null,
      })
      if (res && (res.vacated || res.isVacated)) {
        setSettlementResult(res)
        setPreviewSummary(null)
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to confirm settlement')
    } finally {
      setSaving(false)
    }
  }

  const summary = settlementResult?.settlementSummary || null
  const settlementRent = Array.isArray(settlementResult?.rentResponse) && settlementResult.rentResponse.length > 0
    ? ([...settlementResult.rentResponse]
        .reverse()
        .find((r) => (typeof r?.remarks === 'string' && r.remarks.startsWith('Final Settlement:')) || r?.rentMonth == null)
        || settlementResult.rentResponse[settlementResult.rentResponse.length - 1])
    : null

  const summaryPending = Number(summary?.pendingAmount ?? settlementResult?.pending ?? settlementRent?.pending ?? 0)
  const summaryAdvance = Number(summary?.advanceAmount ?? settlementResult?.advance ?? settlementRent?.advance ?? 0)
  const summaryAdvanceApplied = Number(summary?.advanceAdjustedAmount ?? 0)
  const summaryAdvanceRefund = Number(summary?.advanceRefund ?? 0)
  const summaryFixedChargeDeduction = Number(summary?.pgFixedChargesDeduction ?? 0)
  const summaryAdvanceRetained = Number(summary?.advanceRetainedAmount ?? 0)
  const summaryMonthPaid = Number(summary?.currentMonthPaidAmount ?? 0)
  const summaryUnusedDays = Number(summary?.unusedRentDays ?? 0)
  const summaryUnusedRentRefund = Number(summary?.unusedRentRefund ?? 0)
  const summaryRefund = Number(summary?.refundAmount ?? settlementRent?.refundAmount ?? 0)
  const summaryTotalRefund = Number(summary?.totalRefundAmount ?? summaryRefund)
  const summaryPrevPending = Number(summary?.previousPendingRent ?? 0)
  const summaryProrated = Number(summary?.currentMonthProratedRent ?? 0)
  const summaryProratedDays = Number(summary?.proratedDays ?? 0)
  const summaryMonthDays = Number(summary?.currentMonthDays ?? 0)
  const summaryPerDay = Number(summary?.perDayRent ?? 0)
  const summaryTotalPayable = Number(summary?.totalPayable ?? 0)
  const summaryLastPaid = summary?.lastPaidDate
  const summaryDaysSincePaid = Number(summary?.daysSinceLastPaid ?? 0)
  const summaryExitScenario = summary?.exitScenario
  const summarySuddenUnpaidRent = summary?.suddenUnpaidCurrentRent === true
  const summaryNoAdvanceReturn =
    (summaryExitScenario === 'SUDDEN_VACATION' && !summary?.noticeDate)
    || summarySuddenUnpaidRent
    || (summary?.advanceRefundStatus === 'NON_REFUNDABLE' && summaryAdvanceApplied <= 0 && summaryFixedChargeDeduction <= 0)
  const summarySameMonthPaidRentNoRefund = summary?.sameMonthPaidRentNoRefund === true
  const summaryExtraStayDays = Number(summary?.extraStayDays ?? 0)
  const summaryExtraStayCharge = Number(summary?.extraStayCharge ?? 0)
  const summaryShortfallDays = Number(summary?.noticeShortfallDays ?? 0)
  const summaryShortfallCharge = Number(summary?.noticeShortfallCharge ?? 0)
  const previewPendingAmount = livePreview.pending
  const previewTotalRefund = livePreview.refund
  const previewHasRefund = previewTotalRefund > 0

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => onClose(Boolean(settlementResult))}
        />
        <div className="fixed inset-y-0 right-0 flex max-w-full">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="relative flex h-full w-screen max-w-xl flex-col overflow-y-auto border-l border-slate-100 bg-white shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {/* Top Accent Gradient Line */}
            <div className="absolute top-0 left-0 w-full h-1.5 bg-[#1d7af2]" />

            {/* Close Button */}
            <button
              onClick={() => onClose(Boolean(settlementResult))}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-900 h-9 w-9 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <X size={18} />
            </button>

            <div className="space-y-6 p-6 pt-8 sm:p-8 sm:pt-10">
              {/* Header Context */}
              <div className="flex items-center gap-3.5 pr-8">
                <div className="h-11 w-11 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center font-black shrink-0 shadow-xs">
                  <Clock size={22} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-tight text-slate-900 leading-tight">
                    {effectiveEnd ? 'Update Vacating Schedule' : 'Set Vacating Date'}
                  </h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                    {tenant?.name ? tenant.name : 'Resident Departure Schedule'}
                  </p>
                </div>
              </div>

              {/* Resident Quick Badge if tenant is passed */}
              {tenant?.name && (
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#1d7af2] text-white font-black text-xs flex items-center justify-center">
                      {tenant.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900 uppercase truncate">{tenant.name}</p>
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{tenant.mobileNumber || tenant.company || 'Active Resident'}</p>
                    </div>
                  </div>
                  {effectiveEnd && (
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg text-[8px] font-black uppercase tracking-widest">
                      Currently: {dayjs(effectiveEnd).format('DD MMM YYYY')}
                    </span>
                  )}
                </div>
              )}

              {settlementResult ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                    <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-xs font-black text-emerald-900 uppercase tracking-tight">
                        {Number(settlementRent?.paidAmount || 0) > 0
                          ? 'Final Settlement Payment Recorded'
                          : summaryRefund > 0
                            ? 'Final Settlement Refund Recorded'
                            : 'Final Settlement Confirmed'}
                      </p>
                      <p className="text-[10px] font-bold text-emerald-700 mt-0.5">
                        Resident marked as vacated on {dayjs(settlementResult.dateOfVacate || date).format('DD MMM YYYY')} and bed is now available.
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-2 text-xs">
                    {summaryLastPaid && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Last Paid ({summaryDaysSincePaid}d ago)</span>
                        <span className="font-black text-slate-800">{dayjs(summaryLastPaid).format('DD MMM YYYY')}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Prior Pending Rent</span>
                      <span className="font-black text-slate-900">₹{summaryPrevPending.toLocaleString('en-IN')}</span>
                    </div>
                    {summaryProratedDays > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60 gap-2">
                        <span className="text-[10px] font-black text-slate-500 tracking-wider">
                          Current Month ({summaryProratedDays}/{summaryMonthDays}d @ ₹{summaryPerDay.toLocaleString('en-IN')}/d)
                        </span>
                        <span className="font-black text-[#1d7af2] shrink-0">₹{summaryProrated.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {summaryExitScenario && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Exit Scenario</span>
                        <span className="font-black text-slate-900">{summaryExitScenario.replaceAll('_', ' ').toLowerCase()}</span>
                      </div>
                    )}
                    {summaryExtraStayCharge > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider">Additional Stay ({summaryExtraStayDays}d)</span>
                        <span className="font-black text-rose-600">₹{summaryExtraStayCharge.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {summaryShortfallCharge > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider">Notice Shortfall ({summaryShortfallDays}d)</span>
                        <span className="font-black text-rose-600">₹{summaryShortfallCharge.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {summaryMonthPaid > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Current Month Paid</span>
                        <span className="font-black text-emerald-700">₹{summaryMonthPaid.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {summaryUnusedRentRefund > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">
                          Unused Rent ({summaryUnusedDays}d) Refund
                        </span>
                        <span className="font-black text-emerald-700">₹{summaryUnusedRentRefund.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {!summarySameMonthPaidRentNoRefund || Number(summary?.otherCharges ?? 0) > 0 ? (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Other Exit Charges</span>
                        <span className="font-black text-slate-900">₹{Number(summary?.otherCharges ?? 0).toLocaleString('en-IN')}</span>
                      </div>
                    ) : null}
                    {!summarySameMonthPaidRentNoRefund || summaryTotalPayable > 0 ? (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider">Rent + Exit Charges</span>
                        <span className="font-black text-slate-900">₹{summaryTotalPayable.toLocaleString('en-IN')}</span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <div className="flex items-center gap-2">
                        {(() => {
                          const strikeSummaryAdvance = summaryNoAdvanceReturn
                            || (summaryAdvanceRefund <= 0 && summaryAdvanceApplied <= 0 && summaryFixedChargeDeduction <= 0)
                          return (
                            <span className={`text-[10px] font-black uppercase tracking-wider ${strikeSummaryAdvance ? 'line-through text-slate-400' : 'text-slate-500'}`}>
                              Advance / Security Deposit
                            </span>
                          )
                        })()}
                        {summaryNoAdvanceReturn && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-600 text-[8px] font-black uppercase tracking-wider">
                            Strict Non-Refundable
                          </span>
                        )}
                      </div>
                      <span className={`font-black ${
                        summaryNoAdvanceReturn
                        || (summaryAdvanceRefund <= 0 && summaryAdvanceApplied <= 0 && summaryFixedChargeDeduction <= 0)
                          ? 'line-through text-slate-400'
                          : 'text-slate-900'
                      }`}>
                        ₹{summaryAdvance.toLocaleString('en-IN')}
                      </span>
                    </div>
                    {!summaryNoAdvanceReturn && summaryFixedChargeDeduction > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">PG Fixed Charge Deducted from Advance</span>
                        <span className="font-black text-rose-600">− ₹{summaryFixedChargeDeduction.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {!summaryNoAdvanceReturn && summaryAdvanceApplied > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Advance Applied</span>
                        <span className="font-black text-slate-900">− ₹{summaryAdvanceApplied.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {!summaryNoAdvanceReturn && summaryAdvanceRetained > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider">Advance Not Refunded</span>
                        <span className="font-black text-rose-600">₹{summaryAdvanceRetained.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {Number(settlementRent?.paidAmount || 0) > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-[#1d7af2] uppercase tracking-wider">Settled Paid Amount</span>
                        <span className="font-black text-[#1d7af2]">₹{Number(settlementRent.paidAmount).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {Math.abs(summaryRefund - summaryTotalRefund) > 0.005 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">Refunded Amount</span>
                      <span className="font-black text-emerald-700">₹{summaryRefund.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {summaryTotalRefund > 0 && (
                      <div className="flex items-center justify-between mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                        <span className="text-[10px] font-black text-emerald-800 uppercase tracking-wider">Total Refund</span>
                        <span className="text-sm font-black text-emerald-800">₹{summaryTotalRefund.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider">Remaining Dues</span>
                      <span className={`font-black ${summaryPending > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        ₹{summaryPending.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onClose(true)}
                    className="w-full py-3 bg-[#1d7af2] hover:bg-[#1665d8] text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-md cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : previewSummary ? (
                <div className="space-y-4">
                  <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-2 text-xs">
                    {previewSummary.lastPaidDate && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                          Last Paid Cycle ({previewSummary.daysSinceLastPaid || 0}d ago)
                        </span>
                        <span className="font-black text-slate-800">
                          {dayjs(previewSummary.lastPaidDate).format('DD MMM YYYY')}
                          {previewSummary.actualLastPaidDate && previewSummary.actualLastPaidDate !== previewSummary.lastPaidDate
                            ? ` (Paid ${dayjs(previewSummary.actualLastPaidDate).format('DD MMM YYYY')})`
                            : ''}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-[10px] font-black text-slate-500 tracking-wider">Prior Pending Rent</span>
                      <span className="font-black text-slate-900">₹{Number(previewSummary.previousPendingRent || 0).toLocaleString('en-IN')}</span>
                    </div>
                    {Number(previewSummary.proratedDays || 0) > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60 gap-2">
                        <span className="text-[10px] font-black text-slate-500 tracking-wider">
                          {previewSummary.exitScenario === 'SUDDEN_VACATION'
                            ? `Rent from ${previewSummary.rentAccrualStartDate || 'due date'} (${previewSummary.proratedDays}d`
                            : `Current Month (${previewSummary.proratedDays}/${previewSummary.currentMonthDays}d`} @ ₹{Number(previewSummary.perDayRent || 0).toLocaleString('en-IN')}/d)
                        </span>
                        <span className="font-black text-[#1d7af2] shrink-0">₹{Number(previewSummary.currentMonthProratedRent || 0).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {previewSummary.exitScenario && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 tracking-wider">Exit Scenario</span>
                        <span className="font-black text-slate-900 capitalize">{String(previewSummary.exitScenario).replaceAll('_', ' ').toLowerCase()}</span>
                      </div>
                    )}
                    {Number(previewSummary.extraStayCharge || 0) > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-rose-600 tracking-wider">Additional Stay ({previewSummary.extraStayDays || 0}d)</span>
                        <span className="font-black text-rose-600">₹{Number(previewSummary.extraStayCharge).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {Number(previewSummary.noticeShortfallCharge || 0) > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-rose-600 tracking-wider">Notice Shortfall ({previewSummary.noticeShortfallDays || 0}d)</span>
                        <span className="font-black text-rose-600">₹{Number(previewSummary.noticeShortfallCharge).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {Number(previewSummary.currentMonthPaidAmount || 0) > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 tracking-wider">Current Month Paid</span>
                        <span className="font-black text-emerald-700">₹{Number(previewSummary.currentMonthPaidAmount).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {Number(previewSummary.unusedRentRefund || 0) > 0 && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-emerald-700 tracking-wider">
                          Unused Rent ({previewSummary.unusedRentDays || 0}d) Refund
                        </span>
                        <span className="font-black text-emerald-700">₹{Number(previewSummary.unusedRentRefund).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {previewSummary.sameMonthPaidRentNoRefund !== true
                      || Number(previewSummary.otherCharges || 0) > 0 ? (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-500 tracking-wider">Other Exit Charges</span>
                        <span className="font-black text-slate-900">₹{Number(previewSummary.otherCharges || 0).toLocaleString('en-IN')}</span>
                      </div>
                    ) : null}
                    {previewSummary.sameMonthPaidRentNoRefund !== true
                      || Number(previewSummary.totalPayable || 0) > 0 ? (
                      <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-black text-slate-700 tracking-wider">Rent + Exit Charges</span>
                        <span className="font-black text-slate-900">₹{Number(previewSummary.totalPayable || 0).toLocaleString('en-IN')}</span>
                      </div>
                    ) : null}
                    {(() => {
                      const isSuddenNoNotice = previewSummary.exitScenario === 'SUDDEN_VACATION' && !previewSummary.noticeDate
                      const isUnpaidCycleForfeiture = previewSummary.suddenUnpaidCurrentRent === true
                      const isForfeited = isSuddenNoNotice || isUnpaidCycleForfeiture || Boolean(livePreview.autoRetainAll)
                      const fixedChargeAmt = Number(previewSummary.pgFixedChargesDeduction || 0)
                      const isNonRefundableAdvance = isForfeited
                        || (!previewSummary.ownerControlledAdvance
                          && Number(previewSummary.advanceRefund || 0) <= 0
                          && livePreview.advanceAdjusted <= 0
                          && fixedChargeAmt <= 0)
                      return (
                        <>
                          <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-black tracking-wider ${isNonRefundableAdvance ? 'line-through text-slate-400' : 'text-slate-500'}`}>
                                Advance / Security Deposit
                              </span>
                              {isForfeited && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-600 text-[8px] font-black uppercase tracking-wider">
                                  Non-Refundable
                                </span>
                              )}
                            </div>
                            <span className={`font-black ${isNonRefundableAdvance ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                              ₹{Number(previewSummary.advanceAmount || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                          {!isForfeited && fixedChargeAmt > 0 && (
                            <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                              <span className="text-[10px] font-black text-slate-500 tracking-wider">PG Fixed Charge Deducted from Advance</span>
                              <span className="font-black text-rose-600">− ₹{fixedChargeAmt.toLocaleString('en-IN')}</span>
                            </div>
                          )}
                          {!isForfeited && livePreview.advanceAdjusted > 0 && (
                            <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                              <span className="text-[10px] font-black text-slate-500 tracking-wider">Advance Applied</span>
                              <span className="font-black text-slate-900">− ₹{livePreview.advanceAdjusted.toLocaleString('en-IN')}</span>
                            </div>
                          )}
                          {!isForfeited && livePreview.advanceRetained > 0 && (
                            <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                              <span className="text-[10px] font-black text-rose-600 tracking-wider">Advance Not Refunded</span>
                              <span className="font-black text-rose-600">₹{livePreview.advanceRetained.toLocaleString('en-IN')}</span>
                            </div>
                          )}
                        </>
                      )
                    })()}
                    {previewSummary.ownerControlledAdvance && (
                      <div className="my-2 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                            Owner Advance Settlement
                            {previewLoading && <Loader2 size={12} className="animate-spin text-indigo-600" />}
                          </span>
                          {!livePreview.autoRetainAll && (
                            <span className="text-[10px] font-black text-indigo-700">
                              Available: ₹{livePreview.maxRefundable.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                        {Number(previewSummary.totalPayable || 0) > 0 && (
                          <label className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-indigo-100 cursor-pointer">
                            <span className="text-[10px] font-bold text-slate-700">
                              Adjust pending / stay dues from advance
                            </span>
                            <input
                              type="checkbox"
                              disabled={previewLoading}
                              checked={adjustAdvanceAgainstDues}
                              onChange={(e) => {
                                if (refundDebounceRef.current) clearTimeout(refundDebounceRef.current)
                                const nextAdj = e.target.checked
                                setAdjustAdvanceAgainstDues(nextAdj)
                                refreshBackendPreview({
                                  nextAdjustAdvance: nextAdj,
                                  nextApprovedRefund: nextAdj ? null : 0,
                                })
                              }}
                              className="h-4 w-4 accent-[#1d7af2] cursor-pointer"
                            />
                          </label>
                        )}
                        {!livePreview.autoRetainAll ? (
                          <div>
                            <label className="text-[9px] font-black text-indigo-800 uppercase tracking-wider block mb-1">
                              Approved Advance Refund (₹0 – ₹{livePreview.maxRefundable.toLocaleString('en-IN')})
                            </label>
                            <input
                              type="number"
                              min="0"
                              max={livePreview.maxRefundable}
                              step="0.01"
                              value={approvedAdvanceRefund}
                              onChange={(e) => {
                                const val = e.target.value
                                setApprovedAdvanceRefund(val)
                                if (refundDebounceRef.current) clearTimeout(refundDebounceRef.current)
                                const num = val.trim() === '' ? null : Number(val)
                                if (num === null || (Number.isFinite(num) && num >= 0 && num <= livePreview.maxRefundable)) {
                                  refundDebounceRef.current = setTimeout(() => {
                                    refreshBackendPreview({
                                      nextAdjustAdvance: adjustAdvanceAgainstDues,
                                      nextApprovedRefund: num,
                                      syncInput: false,
                                    })
                                  }, 350)
                                }
                              }}
                              className="w-full bg-white border border-indigo-200 rounded-lg px-3 py-1.5 text-xs font-black text-slate-900 focus:border-[#1d7af2] outline-none"
                            />
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {Number(previewSummary.totalPayable || 0) > 0 && (
                                <button
                                  type="button"
                                  disabled={previewLoading}
                                  onClick={() => {
                                    if (refundDebounceRef.current) clearTimeout(refundDebounceRef.current)
                                    setAdjustAdvanceAgainstDues(true)
                                    refreshBackendPreview({ nextAdjustAdvance: true, nextApprovedRefund: null })
                                  }}
                                  className="px-2 py-0.5 rounded bg-white border border-indigo-200 text-[9px] font-black text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                                >
                                  Suggested (₹{Math.max(0, livePreview.maxRefundable - Number(previewSummary.totalPayable || 0)).toLocaleString('en-IN')})
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={previewLoading}
                                onClick={() => {
                                  if (refundDebounceRef.current) clearTimeout(refundDebounceRef.current)
                                  setAdjustAdvanceAgainstDues(true)
                                  refreshBackendPreview({ nextAdjustAdvance: true, nextApprovedRefund: livePreview.maxRefundable })
                                }}
                                className="px-2 py-0.5 rounded bg-white border border-indigo-200 text-[9px] font-black text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                              >
                                Full Advance (₹{livePreview.maxRefundable.toLocaleString('en-IN')})
                              </button>
                              <button
                                type="button"
                                disabled={previewLoading}
                                onClick={() => {
                                  if (refundDebounceRef.current) clearTimeout(refundDebounceRef.current)
                                  const nextAdj = Number(previewSummary.totalPayable || 0) <= 0
                                  setAdjustAdvanceAgainstDues(nextAdj)
                                  refreshBackendPreview({ nextAdjustAdvance: nextAdj, nextApprovedRefund: 0 })
                                }}
                                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[9px] font-black text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                Retain All (₹0)
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[9.5px] font-bold text-slate-600">
                            Advance is retained as non-refundable and will not be adjusted or deducted for fixed charges. Check the box above to adjust/calculate.
                          </p>
                        )}
                      </div>
                    )}
                    {previewTotalRefund > 0 && (
                      <div className="flex items-center justify-between mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                        <span className="text-[10px] font-black text-emerald-800 tracking-wider">
                          Advance Refund to Tenant
                        </span>
                        <span className="text-sm font-black text-emerald-800">
                          ₹{previewTotalRefund.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-black tracking-wider text-slate-800">
                        {previewPendingAmount > 0 ? 'Tenant Still Needs to Pay' : 'Net Payable by Tenant'}
                      </span>
                      <span className={`text-sm font-black ${
                        previewPendingAmount > 0
                          ? 'text-rose-600'
                          : 'text-emerald-700'
                      }`}>
                        ₹{previewPendingAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    {previewSummary.suddenUnpaidCurrentRent === true && (
                        <p className="pt-2 text-[10px] font-bold text-amber-800">
                          Current rent is due separately. The advance will not be returned or applied to this amount.
                        </p>
                      )}
                  </div>

                  {previewPendingAmount > 0 ? (
                    <div className="space-y-3 bg-[#eaf3ff]/50 border border-[#cce1fb] rounded-2xl p-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-wider block mb-1">
                            Amount Paid by Tenant (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder={`Up to ₹${previewPendingAmount.toLocaleString('en-IN')}`}
                            value={settledPaidAmount}
                            onChange={(e) => setSettledPaidAmount(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:border-[#1d7af2] outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-wider block mb-1">
                            Payment Mode
                          </label>
                          <select
                            value={paymentMode}
                            onChange={(e) => setPaymentMode(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:border-[#1d7af2] outline-none"
                          >
                            <option value="CASH">CASH</option>
                            <option value="UPI">UPI</option>
                            <option value="BANK_TRANSFER">BANK TRANSFER</option>
                            <option value="CARD">CARD</option>
                          </select>
                        </div>
                      </div>

                      {settledPaidAmount.trim() !== '' && Number(settledPaidAmount) < previewPendingAmount && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[9.5px] font-bold text-amber-900">
                          Amount is less than calculated due (₹{previewPendingAmount.toLocaleString('en-IN')}). This will be marked as negotiated settlement. Please enter the reason below.
                        </div>
                      )}

                      <div>
                        <label className="text-[9px] font-black text-slate-600 uppercase tracking-wider block mb-1">
                          {settledPaidAmount.trim() !== '' && Number(settledPaidAmount) < previewPendingAmount
                            ? 'Negotiation / Settlement Reason *'
                            : 'Settlement Notes (Optional)'}
                        </label>
                        <textarea
                          rows={2}
                          value={settlementNotes}
                          onChange={(e) => setSettlementNotes(e.target.value)}
                          placeholder="Enter negotiated discount reason or payment reference..."
                          className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:border-[#1d7af2] outline-none resize-none"
                        />
                      </div>
                    </div>
                  ) : !previewSummary.ownerControlledAdvance && Number(previewSummary.refundAmount || 0) > 0 ? (
                    <div className="space-y-3 bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[9px] font-black text-emerald-800 uppercase tracking-wider block mb-1">
                            Refund Amount (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder={`Up to ₹${Number(previewSummary.refundAmount).toLocaleString('en-IN')}`}
                            value={settledRefundAmount}
                            onChange={(e) => setSettledRefundAmount(e.target.value)}
                            className="w-full bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:border-emerald-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-black text-emerald-800 uppercase tracking-wider block mb-1">
                            Refund Mode
                          </label>
                          <select
                            value={paymentMode}
                            onChange={(e) => setPaymentMode(e.target.value)}
                            className="w-full bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:border-emerald-500 outline-none"
                          >
                            <option value="CASH">CASH</option>
                            <option value="UPI">UPI</option>
                            <option value="BANK_TRANSFER">BANK TRANSFER</option>
                            <option value="CARD">CARD</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-emerald-800 uppercase tracking-wider block mb-1">
                          Refund Notes (Optional)
                        </label>
                        <textarea
                          rows={2}
                          value={settlementNotes}
                          onChange={(e) => setSettlementNotes(e.target.value)}
                          placeholder="Enter refund reference or notes..."
                          className="w-full bg-white border border-emerald-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:border-emerald-500 outline-none resize-none"
                        />
                      </div>
                    </div>
                  ) : null}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewSummary(null)}
                      disabled={saving}
                      className="flex-1 py-3 bg-slate-50 border border-slate-200 text-slate-600 rounded-2xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-100 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={saving || previewLoading}
                      onClick={handleConfirmSettlement}
                      className="flex-[2] py-3 bg-[#1d7af2] hover:bg-[#1665d8] disabled:opacity-60 text-white rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {saving || previewLoading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                      {previewLoading
                        ? 'Recalculating...'
                        : Number(previewSummary.pendingAmount || 0) > 0
                          ? 'Confirm Paid & Vacate'
                          : Number(previewSummary.refundAmount || 0) > 0
                            ? 'Confirm Refunded & Vacate'
                            : 'Confirm Settlement & Vacate'}
                    </button>
                  </div>
                </div>
              ) : (
              <>
              {/* Quick Date Presets */}
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Quick Presets</label>
                <div className={`grid ${!isShortTermStay && !hasNoticeSchedule && todayNoticeInfo.inWindow ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                  <button
                    type="button"
                    onClick={() => handlePreset('today')}
                    className={`py-2 px-2.5 rounded-xl border text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      date === todayStr
                        ? 'bg-[#1d7af2] text-white border-[#1d7af2] shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100'
                    }`}
                  >
                    Vacate Today
                  </button>
                  {!isShortTermStay && !hasNoticeSchedule && todayNoticeInfo.inWindow && (
                    <button
                      type="button"
                      onClick={() => handlePreset('cycleEnd')}
                      className={`py-2 px-2.5 rounded-xl border text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        date === todayNoticeInfo.cycleEnd
                          ? 'bg-[#1d7af2] text-white border-[#1d7af2] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100'
                      }`}
                    >
                      Cycle End ({dayjs(todayNoticeInfo.cycleEnd).format('DD MMM')})
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {/* Date Input */}
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-700 uppercase tracking-widest block">Selected Vacating Date</label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1d7af2] pointer-events-none">
                      <Calendar size={18} />
                    </div>
                    <input
                      type="date"
                      value={date}
                      min={dayjs().format('YYYY-MM-DD')}
                      onChange={e => setDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-xs font-black uppercase tracking-widest text-slate-900 focus:bg-white focus:border-[#1d7af2] outline-none transition-all cursor-pointer"
                    />
                  </div>
                </div>

                {isToday && !savedNoticeDate && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200/80 rounded-2xl flex items-center gap-2.5 text-amber-900">
                    <AlertCircle size={16} className="text-amber-600 shrink-0" />
                    <p className="text-[9px] font-bold uppercase tracking-tight leading-relaxed">
                      With no saved notice, this is treated as a sudden vacation.
                    </p>
                  </div>
                )}

                {isToday && (
                  <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                    {suddenVacation && (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[9px] font-bold text-amber-900">
                        No prior notice is recorded (Sudden Vacation). Advance is non-refundable and will not be adjusted against dues. If the current cycle is paid, no current-cycle rent is due; otherwise day-wise rent applies.
                      </div>
                    )}
                    {savedNoticeDate && !suddenVacation && (
                      <div className="space-y-2 text-[9px] font-bold text-slate-700">
                        <p>Notice given: {dayjs(savedNoticeDate).format('DD MMM YYYY')}</p>
                        <p>Last day: {dayjs(expectedVacatingDate).format('DD MMM YYYY')} (next due: {dayjs(nextCycleStartDate).format('DD MMM YYYY')})</p>
                        {!hasValidSavedNotice && (
                          <p className="text-rose-700">The recorded notice date is after the selected vacating date.</p>
                        )}
                        {selectedDate.isBefore(dayjs(expectedVacatingDate), 'day') && (
                          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900">
                            Leaving before the last day — no shortfall penalty applies. Advance is refunded after PG fixed charges and prior dues only if the current cycle rent is paid in full; otherwise advance is non-refundable and day-wise rent applies.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {!isShortTermStay && !isToday && isNewNoticeBlocked && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-rose-800">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <p className="text-[9px] font-bold leading-relaxed">
                      Notice can only be given within 5 days of your due date ({dayjs(todayNoticeInfo.cycleStart).format('DD MMM YYYY')} to {dayjs(todayNoticeInfo.windowEnd).format('DD MMM YYYY')}). Next valid notice window: {dayjs(todayNoticeInfo.nextCycleStart).format('DD MMM YYYY')} to {dayjs(todayNoticeInfo.nextWindowEnd).format('DD MMM YYYY')}. You can still choose Vacate Today for a sudden vacation.
                    </p>
                  </div>
                )}

                {!isShortTermStay && !isToday && !isNewNoticeBlocked && !savedNoticeDate && (
                  <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-start gap-2.5 text-blue-900">
                    <AlertCircle size={16} className="shrink-0 mt-0.5 text-blue-600" />
                    <p className="text-[9px] font-bold leading-relaxed">
                      Valid notice window ({dayjs(todayNoticeInfo.cycleStart).format('DD MMM YYYY')} to {dayjs(todayNoticeInfo.windowEnd).format('DD MMM YYYY')}). Today will be recorded as notice date; last day for this cycle is {dayjs(todayNoticeInfo.cycleEnd).format('DD MMM YYYY')} (next due: {dayjs(todayNoticeInfo.nextCycleStart).format('DD MMM YYYY')}).
                    </p>
                  </div>
                )}

                {!isShortTermStay && !isToday && date && !isNewNoticeBlocked && selectedDate.isBefore(scheduledExpectedDate, 'day') && (
                  <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center gap-2.5 text-blue-900">
                    <AlertCircle size={16} className="shrink-0 text-blue-600" />
                    <p className="text-[9px] font-bold leading-relaxed">
                      Leaving before {scheduledExpectedDate.format('DD MMM YYYY')} has no shortfall penalty. Advance is returned after PG fixed charges and prior dues only if the current cycle rent is paid in full.
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 bg-slate-50 border border-slate-200/80 text-slate-600 rounded-2xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all cursor-pointer active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canSave || saving}
                    onClick={handleSave}
                    className={`flex-[2] py-3 text-white rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer ${
                      canSave ? 'bg-[#1d7af2] hover:bg-[#1665d8] shadow-blue-200' : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                  >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                    {isToday ? 'Calculate Settlement' : 'Save Vacating Date'}
                  </button>
                </div>
              </div>
              </>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  )
}

