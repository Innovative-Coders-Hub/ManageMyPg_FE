import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  CreditCard,
  Banknote,
  MessageSquare,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Tag,
  Gift
} from 'lucide-react'
import dayjs from 'dayjs'
import CustomDropdown from '../CustomDropdown'
import { getEligibleReferrals } from '../../api/ownerAuth'

const PAYMENT_MODES = [
  { id: 'UPI', label: 'UPI' },
  { id: 'CASH', label: 'CASH' },
  { id: 'CARD', label: 'CARD' },
  { id: 'BANK_TRANSFER', label: 'BANK TRANSFER' },
  { id: 'OTHER', label: 'OTHER' }
]

function computeRewardDiscount(reward, baseRent) {
  const value = Number(reward?.discountValue || 0)
  if (reward?.discountType === 'PERCENT') {
    return Math.round(((baseRent * value) / 100) * 100) / 100
  }
  return Math.max(0, value)
}

export default function PaymentModal({
  isOpen,
  tenantId,
  period,
  defaultRent,
  existingAdvance,
  onClose,
  onSave
}) {
  const [mode, setMode] = useState('CASH')
  const [rent, setRent] = useState(defaultRent || 0)
  const [amountPaid, setAmountPaid] = useState(defaultRent || 0)
  const [note, setNote] = useState('')
  const [advance, setAdvance] = useState(0)
  const [saving, setSaving] = useState(false)
  const [eligibleRewards, setEligibleRewards] = useState([])
  const [loadingRewards, setLoadingRewards] = useState(false)
  const [rewardsError, setRewardsError] = useState('')
  const [usePromotion, setUsePromotion] = useState(false)
  const [selectedRewardIds, setSelectedRewardIds] = useState([])

  useEffect(() => {
    if (!isOpen) return
    setMode('CASH')
    const baseRentVal = period?.__existing ? (period.__existing.rent ?? defaultRent ?? 0) : (defaultRent || 0)
    const prevPaid = period?.__existing ? Number(period.__existing.amountPaid || 0) : 0
    const prevDiscount = period?.__existing ? Number(period.__existing.referralDiscountAmount || 0) : 0
    const initialNet = Math.max(0, Number(baseRentVal) - prevDiscount)
    const initialRemaining = Math.max(0, initialNet - prevPaid)
    setRent(baseRentVal)
    // On an existing partially paid / paid month, input represents "Pay Now" (capped at remaining pending).
    setAmountPaid(period?.__existing && prevPaid > 0 ? initialRemaining : initialNet)
    setAdvance(existingAdvance == null ? 0 : existingAdvance)
    setNote(period?.__existing?.remarks || '')
    setUsePromotion(false)
    setSelectedRewardIds([])
    setEligibleRewards([])
    setRewardsError('')

    if (period?.__existing) {
      setMode(period.__existing.modeOfPayment || 'CASH')
    }
  }, [isOpen, defaultRent, existingAdvance, period])

  useEffect(() => {
    if (!isOpen || !tenantId || !period?.key) return
    let active = true
    setLoadingRewards(true)
    setRewardsError('')
    getEligibleReferrals(tenantId, period.key)
      .then(data => {
        if (!active) return
        setEligibleRewards(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (!active) return
        setRewardsError('Could not load eligible referral rewards.')
        setEligibleRewards([])
      })
      .finally(() => {
        if (active) setLoadingRewards(false)
      })
    return () => { active = false }
  }, [isOpen, tenantId, period?.key])

  const isFirstPayment = existingAdvance == null
  const isExisting = Boolean(period?.__existing)
  const existingPaidAmount = isExisting ? Number(period.__existing.amountPaid || 0) : 0
  const isPartialUpdate = isExisting && existingPaidAmount > 0
  const existingDiscount = isExisting ? Number(period.__existing.referralDiscountAmount || 0) : 0
  const existingAppliedReferrals = isExisting && Array.isArray(period.__existing.appliedReferrals)
    ? period.__existing.appliedReferrals
    : []
  const existingReferralCode = isExisting ? (period.__existing.referralCode || '') : ''

  const originalRent = Math.max(0, Number(rent) || 0)

  const calcNetPayableForIds = (ids) => {
    let remainingRoom = Math.max(0, originalRent - existingDiscount)
    let newDiscount = 0
    for (const id of ids) {
      const rw = eligibleRewards.find(item => item.rewardId === id)
      if (!rw) continue
      const applied = Math.max(0, Math.min(computeRewardDiscount(rw, originalRent), remainingRoom))
      newDiscount += applied
      remainingRoom = Math.max(0, remainingRoom - applied)
    }
    return Math.max(0, originalRent - Math.min(originalRent, existingDiscount + newDiscount))
  }

  const discountCalc = useMemo(() => {
    const activeIds = usePromotion ? selectedRewardIds : []
    let remainingRoom = Math.max(0, originalRent - existingDiscount)
    let newDiscount = 0
    const breakdown = {}
    for (const id of activeIds) {
      const rw = eligibleRewards.find(item => item.rewardId === id)
      if (!rw) continue
      const raw = computeRewardDiscount(rw, originalRent)
      const applied = Math.max(0, Math.min(raw, remainingRoom))
      breakdown[id] = applied
      newDiscount += applied
      remainingRoom = Math.max(0, remainingRoom - applied)
    }
    const totalDiscount = Math.min(originalRent, existingDiscount + newDiscount)
    const netPayable = Math.max(0, originalRent - totalDiscount)
    return { newDiscount, totalDiscount, netPayable, remainingRoom, breakdown }
  }, [usePromotion, selectedRewardIds, eligibleRewards, originalRent, existingDiscount])

  const discountBelowAlreadyPaid =
    usePromotion && selectedRewardIds.length > 0 && isExisting && existingPaidAmount > discountCalc.netPayable

  const rawPayNow = amountPaid === '' ? 0 : Number(amountPaid)
  const isInvalidNumber = !Number.isFinite(rawPayNow)
  const maxAllowedPayment = isPartialUpdate
    ? Math.max(0, discountCalc.netPayable - existingPaidAmount)
    : discountCalc.netPayable
  const isNegativePayment = !isInvalidNumber && rawPayNow < 0
  const exceedsAllowedPayment = !isInvalidNumber && rawPayNow > maxAllowedPayment
  const hasAmountError = isInvalidNumber || isNegativePayment || exceedsAllowedPayment
  const effectiveCumulativePaid = isPartialUpdate
    ? existingPaidAmount + (isInvalidNumber ? 0 : rawPayNow)
    : (isInvalidNumber ? 0 : rawPayNow)
  const pending = Math.max(0, discountCalc.netPayable - effectiveCumulativePaid)

  const amountErrorMessage = isInvalidNumber
    ? 'Enter a valid payment amount.'
    : isNegativePayment
      ? 'Payment amount cannot be negative.'
      : exceedsAllowedPayment
        ? isPartialUpdate
          ? `Cannot exceed remaining pending balance (₹${maxAllowedPayment.toLocaleString('en-IN')}).`
          : `Cannot exceed payable rent (₹${maxAllowedPayment.toLocaleString('en-IN')}).`
        : ''

  const handleToggleUsePromotion = () => {
    if (!usePromotion) {
      setUsePromotion(true)
      return
    }
    setUsePromotion(false)
    setSelectedRewardIds([])
    const resetNet = Math.max(0, originalRent - existingDiscount)
    const resetMax = isPartialUpdate ? Math.max(0, resetNet - existingPaidAmount) : resetNet
    if (!isExisting) {
      setAmountPaid(resetNet)
    } else if (Number(amountPaid) > resetMax) {
      setAmountPaid(resetMax)
    }
  }

  const handleToggleReward = (rewardId) => {
    const exists = selectedRewardIds.includes(rewardId)
    const nextIds = exists
      ? selectedRewardIds.filter(id => id !== rewardId)
      : [...selectedRewardIds, rewardId]
    setSelectedRewardIds(nextIds)
    const nextNet = calcNetPayableForIds(nextIds)
    const nextMax = isPartialUpdate ? Math.max(0, nextNet - existingPaidAmount) : nextNet
    if (!isExisting) {
      setAmountPaid(nextNet)
    } else if (Number(amountPaid) > nextMax && existingPaidAmount <= nextNet) {
      setAmountPaid(nextMax)
    }
  }

  const handleSave = async () => {
    if (discountBelowAlreadyPaid || hasAmountError) return
    setSaving(true)
    try {
      await onSave({
        rentMonth: period?.key,
        rent: originalRent,
        paidAmount: effectiveCumulativePaid,
        advance: Number(advance) || 0,
        pending: Number(pending) || 0,
        modeOfPayment: mode,
        paidDate: dayjs().format('YYYY-MM-DD'),
        remarks: note || null,
        referralRewardIds: usePromotion ? selectedRewardIds : []
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && period && (
        <div className="fixed inset-0 z-[100] overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 w-full flex justify-end pointer-events-none">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="pointer-events-auto w-full sm:max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200 relative z-10"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#1d7af2] text-white flex items-center justify-center shrink-0 shadow-xs border border-blue-400/30">
                    <CreditCard size={20} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black uppercase tracking-tight text-white truncate">
                      {period.__existing ? 'Update Payment / Redeem' : 'Record Rent Payment'}
                    </h3>
                    <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mt-0.5 truncate">
                      {period.label} • {dayjs(period.from).format('DD MMM')} – {dayjs(period.to).format('DD MMM YYYY')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0 ml-2"
                  title="Close"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar bg-slate-50/40">
                <div>
                  <CustomDropdown
                    label="Payment Mode"
                    value={mode}
                    options={PAYMENT_MODES}
                    onChange={setMode}
                    icon={Banknote}
                    className="w-full"
                    labelBg="bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative group">
                    <label className="absolute -top-2.5 left-4 bg-white px-1.5 text-[9px] font-black text-[#1d7af2] uppercase tracking-widest z-10">
                      Original Rent
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                        <IndianRupee size={14} />
                      </div>
                      <input
                        type="number"
                        value={rent}
                        disabled={isExisting && existingDiscount > 0}
                        onChange={e => setRent(e.target.value)}
                        className={`w-full border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-black uppercase tracking-tight text-slate-900 outline-none focus:ring-2 focus:ring-[#1d7af2]/20 focus:border-[#1d7af2] transition-all ${
                          isExisting && existingDiscount > 0 ? 'bg-slate-100/70 text-slate-500 cursor-not-allowed' : 'bg-slate-50/80'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="relative group">
                    <label className={`absolute -top-2.5 left-4 bg-white px-1.5 text-[9px] font-black uppercase tracking-widest z-10 ${hasAmountError ? 'text-rose-600' : 'text-[#1d7af2]'}`}>
                      {isPartialUpdate ? 'Pay Now (Pending Only)' : 'Amount Paid'}
                    </label>
                    <div className="relative flex items-center">
                      <div className={`absolute left-3.5 pointer-events-none ${hasAmountError ? 'text-rose-600' : 'text-emerald-600'}`}>
                        <IndianRupee size={14} />
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={maxAllowedPayment}
                        step="0.01"
                        value={amountPaid}
                        onChange={e => setAmountPaid(e.target.value)}
                        className={`w-full bg-slate-50/80 border rounded-xl pl-9 pr-4 py-2.5 text-xs font-black uppercase tracking-tight text-slate-900 outline-none focus:ring-2 transition-all ${
                          hasAmountError
                            ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500 bg-rose-50/40'
                            : 'border-slate-200 focus:ring-[#1d7af2]/20 focus:border-[#1d7af2]'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {isPartialUpdate && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-slate-700">
                      Already Paid: <strong className="text-slate-900">₹{existingPaidAmount.toLocaleString('en-IN')}</strong>
                    </span>
                    <span className="font-semibold text-blue-700">
                      Max Payable Now: <strong className="text-blue-900">₹{maxAllowedPayment.toLocaleString('en-IN')}</strong>
                    </span>
                  </div>
                )}

                {hasAmountError && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-[11px] font-bold text-rose-700 flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{amountErrorMessage}</span>
                  </div>
                )}

                <div className="relative group">
                  <label className="absolute -top-2.5 left-4 bg-white px-1.5 text-[9px] font-black text-[#1d7af2] uppercase tracking-widest z-10">
                    Security Advance (One-Time Deposit)
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 text-[#1d7af2] pointer-events-none">
                      <ShieldCheck size={16} />
                    </div>
                    <input
                      type="number"
                      value={advance}
                      disabled={!isFirstPayment}
                      onChange={e => setAdvance(e.target.value)}
                      className={`w-full border rounded-xl pl-9 pr-4 py-2.5 text-xs font-black uppercase tracking-tight outline-none transition-all ${
                        !isFirstPayment
                          ? 'bg-slate-100/60 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-slate-50/80 border-slate-200 text-slate-900 focus:ring-2 focus:ring-[#1d7af2]/20 focus:border-[#1d7af2]'
                      }`}
                    />
                  </div>
                  {!isFirstPayment && (
                    <p className="mt-1 ml-2 text-[8px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                      <CheckCircle2 size={10} /> Deposit Previously Settled
                    </p>
                  )}
                </div>

                {existingDiscount > 0 && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black uppercase tracking-widest text-emerald-700 flex items-center gap-1.5">
                        <Tag size={12} /> Already Applied Referral
                      </span>
                      <span className="text-xs font-black text-emerald-800">-₹{existingDiscount.toLocaleString('en-IN')}</span>
                    </div>
                    {existingAppliedReferrals.length > 0 ? (
                      <div className="space-y-1">
                        {existingAppliedReferrals.map((rw, idx) => (
                          <div key={rw.rewardId || idx} className="text-[10px] font-bold text-emerald-700 flex items-center justify-between">
                            <span>{rw.referralCode}{rw.referredTenantName ? ` • ${rw.referredTenantName}` : ''}</span>
                            <span>-₹{Number(rw.discountAmount ?? rw.discountValue ?? 0).toLocaleString('en-IN')}</span>
                          </div>
                        ))}
                      </div>
                    ) : existingReferralCode ? (
                      <p className="text-[10px] font-bold text-emerald-700">{existingReferralCode}</p>
                    ) : null}
                  </div>
                )}

                {(loadingRewards || rewardsError || eligibleRewards.length > 0) && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-7 w-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                          <Gift size={14} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-black uppercase tracking-wider text-indigo-900 truncate">
                            Referral Rewards
                          </p>
                          <p className="text-[9px] font-bold text-indigo-600 truncate">
                            {loadingRewards
                              ? 'Checking eligible rewards...'
                              : rewardsError
                                ? rewardsError
                                : `${eligibleRewards.length} unused reward${eligibleRewards.length === 1 ? '' : 's'} available`}
                          </p>
                        </div>
                      </div>
                      {!loadingRewards && eligibleRewards.length > 0 && (
                        <button
                          type="button"
                          onClick={handleToggleUsePromotion}
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer shrink-0 border ${
                            usePromotion
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-indigo-700 border-indigo-300 hover:bg-indigo-100'
                          }`}
                        >
                          {usePromotion ? 'Promotion On' : 'Use Promotion'}
                        </button>
                      )}
                    </div>

                    {loadingRewards && (
                      <div className="flex items-center gap-2 text-[10px] font-bold text-indigo-600 py-1">
                        <Loader2 size={13} className="animate-spin" /> Fetching from database...
                      </div>
                    )}

                    {usePromotion && eligibleRewards.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {eligibleRewards.map(rw => {
                          const checked = selectedRewardIds.includes(rw.rewardId)
                          const disabled = !checked && discountCalc.remainingRoom <= 0
                          const offerLabel = rw.discountType === 'PERCENT'
                            ? `${Number(rw.discountValue || 0)}% OFF`
                            : `₹${Number(rw.discountValue || 0).toLocaleString('en-IN')} OFF`
                          const appliedAmt = checked ? (discountCalc.breakdown[rw.rewardId] || 0) : null
                          return (
                            <label
                              key={rw.rewardId}
                              className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-all ${
                                checked
                                  ? 'bg-white border-indigo-500 shadow-2xs cursor-pointer'
                                  : disabled
                                    ? 'bg-slate-100/80 border-slate-200 opacity-60 cursor-not-allowed'
                                    : 'bg-white/80 border-indigo-100 hover:border-indigo-300 cursor-pointer'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={disabled}
                                onChange={() => handleToggleReward(rw.rewardId)}
                                className="mt-0.5 h-4 w-4 accent-indigo-600 rounded cursor-pointer"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-black text-slate-900 uppercase tracking-wide truncate">
                                    {rw.referralCode}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-black shrink-0">
                                    {offerLabel}
                                  </span>
                                </div>
                                <p className="text-[9.5px] font-bold text-slate-500 mt-0.5 truncate">
                                  {rw.referredTenantName ? `Referred: ${rw.referredTenantName}` : 'Referral reward'}
                                  {rw.eligibleFromMonth ? ` • From ${rw.eligibleFromMonth}` : ''}
                                </p>
                                <div className="flex items-center justify-between gap-2 mt-0.5">
                                  <span className="text-[9px] font-bold text-amber-700">
                                    {rw.expiresAt ? `Expires ${dayjs(rw.expiresAt).format('DD MMM YYYY')}` : 'Valid 30 days'}
                                  </span>
                                  {appliedAmt != null && (
                                    <span className="text-[9px] font-black text-emerald-700">
                                      Applying -₹{appliedAmt.toLocaleString('en-IN')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div className={`p-3.5 rounded-xl border space-y-2 transition-colors ${
                  discountBelowAlreadyPaid
                    ? 'bg-rose-50/90 border-rose-200'
                    : pending > 0
                      ? 'bg-amber-50/80 border-amber-200'
                      : 'bg-emerald-50/80 border-emerald-200'
                }`}>
                  {discountCalc.totalDiscount > 0 && (
                    <div className="space-y-1 pb-2 border-b border-black/10 text-[10px] font-bold">
                      <div className="flex justify-between text-slate-700">
                        <span>Original Rent</span>
                        <span>₹{originalRent.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700">
                        <span>Referral Discount</span>
                        <span>-₹{discountCalc.totalDiscount.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-slate-900 font-black">
                        <span>Net Payable</span>
                        <span>₹{discountCalc.netPayable.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {discountBelowAlreadyPaid || pending > 0 ? (
                        <AlertCircle size={16} className={discountBelowAlreadyPaid ? 'text-rose-600 shrink-0' : 'text-amber-600 shrink-0'} />
                      ) : (
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                      )}
                      <span className={`text-[9px] font-black uppercase tracking-widest ${
                        discountBelowAlreadyPaid
                          ? 'text-rose-700'
                          : pending > 0
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}>
                        {discountBelowAlreadyPaid
                          ? `Exceeds already paid (₹${existingPaidAmount.toLocaleString('en-IN')})`
                          : pending > 0
                            ? 'Pending Balance'
                            : 'Full Payment Cleared'}
                      </span>
                    </div>
                    <span className={`text-xs font-black tracking-tight ${
                      discountBelowAlreadyPaid
                        ? 'text-rose-800'
                        : pending > 0
                          ? 'text-amber-800'
                          : 'text-emerald-800'
                    }`}>
                      ₹{pending.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="relative group">
                  <label className="absolute -top-2 left-4 bg-white px-1.5 text-[9px] font-black uppercase tracking-widest text-[#1d7af2] z-10 flex items-center gap-1.5">
                    <MessageSquare size={10} strokeWidth={2.5} /> Remarks & Notes
                  </label>
                  <textarea
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    rows={3}
                    className="w-full border border-slate-200 rounded-xl p-3 pt-3.5 text-xs font-bold focus:ring-2 focus:ring-[#1d7af2]/20 focus:border-[#1d7af2] outline-none transition-all bg-slate-50/50 text-slate-800 placeholder:text-slate-400 resize-none"
                    placeholder="Payment transaction ID, reference notes, or remarks..."
                  />
                </div>
              </div>

              <div className="p-4 bg-white border-t border-slate-200/80 shrink-0 flex items-center justify-between gap-3 shadow-lg">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-[9.5px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || discountBelowAlreadyPaid || hasAmountError}
                  className="flex-[2] py-3 bg-[#1d7af2] text-white rounded-xl text-[9.5px] font-black uppercase tracking-widest hover:bg-[#1665d8] transition-all disabled:opacity-40 shadow-xs active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer text-center"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  {period.__existing ? 'Save Changes' : 'Confirm Payment'}
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  )
}
