import React, { useMemo, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, History, User, Phone, Calendar, CreditCard, AlertCircle, CheckCircle2, Loader2, ArrowRight } from 'lucide-react'
import dayjs from 'dayjs'
import { getTenantHistory } from '../../api/ownerAuth'

export default function HistoryDetailsModal({
  open,
  onClose,
  historyItem,
}) {
  const [tenant, setTenant] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open || !historyItem?.tenantId) return

    setLoading(true)
    setTenant(null)
    setError(null)

    getTenantHistory(historyItem.tenantId)
      .then(res => setTenant(res))
      .catch(err => {
        console.error(err)
        setError('Failed to load tenant details')
      })
      .finally(() => setLoading(false))
  }, [open, historyItem?.tenantId])

  const rentEntries = useMemo(() => {
    const list = [...(tenant?.rentResponse || [])]
    const isSettlement = (r) =>
      !r?.rentMonth ||
      (typeof r?.remarks === 'string' && r.remarks.startsWith('Final Settlement:'))
    return list.sort((a, b) => {
      const aSettle = isSettlement(a)
      const bSettle = isSettlement(b)
      if (aSettle !== bSettle) return aSettle ? 1 : -1
      const aKey = String(a?.rentMonth || a?.dueDate || '')
      const bKey = String(b?.rentMonth || b?.dueDate || '')
      return aKey.localeCompare(bKey)
    })
  }, [tenant])

  const totals = useMemo(() => {
    if (!rentEntries.length) {
      return {
        paid: 0,
        pending: Number(tenant?.pending || 0),
        refunded: 0,
        charges: 0
      }
    }

    let paid = 0
    for (const r of rentEntries) {
      paid += Number(r.paidAmount) || 0
    }

    const settlement = [...rentEntries]
      .reverse()
      .find(
        (r) =>
          (typeof r?.remarks === 'string' && r.remarks.startsWith('Final Settlement:')) ||
          !r?.rentMonth
      )

    const pending = tenant?.pending != null
      ? Number(tenant.pending)
      : Number(settlement?.pending ?? rentEntries[rentEntries.length - 1]?.pending ?? 0)
    const refunded = Number(settlement?.refundAmount ?? rentEntries[0]?.refundAmount ?? 0)
    const charges = Number(settlement?.charges ?? rentEntries[0]?.charges ?? 0)

    return { paid, pending, refunded, charges }
  }, [rentEntries, tenant?.pending])

  if (!open || !historyItem) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 overflow-y-auto"
      onClick={onClose}
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl relative border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]"
          onClick={e => e.stopPropagation()}
        >
          {/* Dark SaaS Header */}
          <div className="px-6 py-4 bg-[#0f172a] text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-[#1d7af2] flex items-center justify-center text-white shrink-0 shadow-xs">
                <History size={18} strokeWidth={2.3} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black uppercase tracking-tight text-white truncate">
                  Tenancy Ledger Archive
                </h3>
                <p className="text-[10px] font-bold text-blue-200 uppercase tracking-wider truncate">
                  Record of past stay and financial transactions
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0 ml-2"
              title="Close"
            >
              <X size={16} strokeWidth={2.5} />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 bg-[#f4f7fb]/40">
            {loading ? (
              <div className="py-16 flex flex-col items-center gap-3">
                <Loader2 className="animate-spin text-[#1d7af2]" size={30} />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Retrieving Historical Data...</p>
              </div>
            ) : error ? (
              <div className="py-10 text-center bg-rose-50 rounded-2xl border border-rose-100">
                <AlertCircle className="mx-auto text-rose-500 mb-2" size={28} />
                <p className="text-[11px] font-black text-rose-600 uppercase tracking-widest">{error}</p>
                <button onClick={onClose} className="mt-3 text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-slate-900 underline cursor-pointer">Close Window</button>
              </div>
            ) : (
              <>
                {/* Info Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="h-7 w-7 rounded-lg bg-[#eaf3ff] border border-[#cce1fb] flex items-center justify-center text-[#1d7af2]">
                        <User size={13} strokeWidth={2.5} />
                      </div>
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Resident Details</span>
                    </div>
                    <p className="text-sm font-black text-slate-900 uppercase tracking-tight truncate">
                      {tenant?.name ?? historyItem.tenantName ?? 'N/A'}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Phone size={10} className="text-slate-400" />
                      <p className="text-[10px] font-bold text-slate-500 tracking-wider">
                        {tenant?.mobileNumber ?? historyItem.tenantMobileNumber ?? 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="h-7 w-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                        <Calendar size={13} strokeWidth={2.5} />
                      </div>
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Occupancy Period</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-black text-slate-900 uppercase tracking-wider">
                        {dayjs(historyItem.start).format('DD MMM YY')}
                      </p>
                      <ArrowRight size={12} className="text-slate-300" />
                      <p className="text-xs font-black text-slate-900 uppercase tracking-wider">
                        {historyItem.end ? dayjs(historyItem.end).format('DD MMM YY') : 'Present'}
                      </p>
                    </div>
                    <p className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider mt-1">
                      {historyItem.end
                        ? `${dayjs(historyItem.end).diff(dayjs(historyItem.start), 'day')} Days Total Duration`
                        : 'Active Stay'}
                    </p>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <SummaryStat label="Total Paid" value={`₹${totals.paid.toLocaleString('en-IN')}`} color="indigo" icon={<CreditCard />} />
                  <SummaryStat label="Outstanding" value={`₹${totals.pending.toLocaleString('en-IN')}`} color="rose" icon={<AlertCircle />} />
                  <SummaryStat label="Refunds" value={`₹${totals.refunded.toLocaleString('en-IN')}`} color="emerald" icon={<CheckCircle2 />} />
                  <SummaryStat label="Charges" value={`₹${totals.charges.toLocaleString('en-IN')}`} color="amber" icon={<CreditCard />} />
                </div>

                {/* Ledger Table */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2 px-0.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-[#1d7af2]" />
                    Transaction History ({rentEntries.length})
                  </h4>

                  {rentEntries.length === 0 ? (
                    <div className="p-8 text-center bg-white rounded-xl border border-dashed border-slate-200">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No transaction logs available for this period</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {rentEntries.map((r, idx) => {
                        const isSettlement = typeof r.remarks === 'string' && r.remarks.startsWith('Final Settlement:')
                        const paidAmount = Number(r.paidAmount || 0)
                        const refundAmount = Number(r.refundAmount || 0)
                        const statusLabel = isSettlement
                          ? paidAmount > 0
                            ? 'PAID'
                            : refundAmount > 0
                              ? 'REFUNDED'
                              : 'SETTLED'
                          : String(r.status || 'PENDING').replace(/_/g, ' ')
                        const isClosed = isSettlement || r.status === 'PAID'
                        return (
                          <div key={r.id || idx} className="bg-white rounded-xl border border-slate-200/80 p-3.5 hover:shadow-sm hover:border-[#cce1fb] transition-all">
                            <div className="flex items-center justify-between gap-2 mb-2.5">
                              <span className="text-[11px] font-black text-slate-900 uppercase tracking-wider truncate">
                                {r.rentMonth || (isSettlement ? 'Final Settlement' : 'Rental Payment')}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border shrink-0 ${
                                isClosed
                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                  : r.status === 'PARTIALLY_PAID'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-rose-50 text-rose-600 border-rose-100'
                              }`}>
                                {statusLabel}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <LedgerItem
                                label={isSettlement ? 'Settlement Date' : 'Due Date'}
                                value={r.dueDate ? dayjs(r.dueDate).format('DD MMM YYYY') : '—'}
                              />
                              {(!isSettlement || paidAmount > 0) && (
                                <LedgerItem
                                  label={isSettlement ? 'Paid On' : 'Paid Date'}
                                  value={r.paidDate
                                    ? dayjs(r.paidDate).format('DD MMM YYYY')
                                    : isSettlement || r.status === 'PAID'
                                      ? '—'
                                      : 'PENDING'}
                                />
                              )}
                              <div className="pt-2 mt-2 border-t border-slate-100 flex justify-between items-end">
                                {isSettlement ? (
                                  <div className="w-full space-y-1.5">
                                    <div className="grid grid-cols-2 gap-2">
                                      <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider">Rent Dues</p>
                                        <p className="text-[11px] font-black text-slate-900">₹{Number(r.rentAmount || 0).toLocaleString('en-IN')}</p>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider">Charges</p>
                                        <p className="text-[11px] font-black text-slate-900">₹{Number(r.charges || 0).toLocaleString('en-IN')}</p>
                                      </div>
                                      <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider">Paid</p>
                                        <p className="text-[11px] font-black text-[#1d7af2]">₹{paidAmount.toLocaleString('en-IN')}</p>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider">Refund</p>
                                        <p className="text-[11px] font-black text-emerald-600">₹{refundAmount.toLocaleString('en-IN')}</p>
                                      </div>
                                    </div>
                                    {r.remarks && (
                                      <p className="text-[8.5px] font-bold text-slate-500 bg-slate-50 rounded-md px-2 py-1 border border-slate-100 leading-snug">
                                        {r.remarks}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <>
                                    <div>
                                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider">Actual Rent</p>
                                      <p className="text-[11px] font-black text-slate-900">₹{Number(r.rentAmount || 0).toLocaleString('en-IN')}</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider">Amount Paid</p>
                                      <p className="text-[11px] font-black text-[#1d7af2]">₹{Number(r.paidAmount || 0).toLocaleString('en-IN')}</p>
                                    </div>
                                  </>
                                )}
                              </div>
                              {Number(r.referralDiscountAmount || 0) > 0 && (
                                <div className="mt-2 pt-1.5 border-t border-emerald-100 bg-emerald-50/70 rounded-lg px-2 py-1 text-[9px] font-bold text-emerald-800 space-y-0.5">
                                  <div className="flex justify-between">
                                    <span>Coupon ({r.referralCode || 'Referral'})</span>
                                    <span>-₹{Number(r.referralDiscountAmount).toLocaleString('en-IN')}</span>
                                  </div>
                                  <div className="flex justify-between text-emerald-900 font-black">
                                    <span>After Coupon</span>
                                    <span>₹{Number(r.netPayableAmount ?? Math.max(0, Number(r.rentAmount || 0) - Number(r.referralDiscountAmount || 0))).toLocaleString('en-IN')}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-[#1d7af2] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1665d8] transition-all active:scale-95 shadow-sm cursor-pointer"
            >
              Close Ledger
            </button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}

function SummaryStat({ label, value, color, icon }) {
  const colors = {
    indigo: 'text-[#1d7af2] bg-[#eaf3ff] border-[#cce1fb]',
    rose: 'text-rose-600 bg-rose-50 border-rose-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    amber: 'text-amber-600 bg-amber-50 border-amber-100'
  }

  return (
    <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
      <div className={`h-9 w-9 rounded-lg flex items-center justify-center border shrink-0 ${colors[color]}`}>
        {React.cloneElement(icon, { size: 15, strokeWidth: 2.3 })}
      </div>
      <div className="min-w-0">
        <p className="text-[8.5px] font-black text-slate-400 uppercase tracking-wider mb-0.5 truncate">{label}</p>
        <p className="text-xs sm:text-sm font-black text-slate-900 truncate leading-none">{value}</p>
      </div>
    </div>
  )
}

function LedgerItem({ label, value }) {
  return (
    <div className="flex justify-between items-center text-[9px] font-bold">
      <span className="text-slate-400 uppercase tracking-widest">{label}</span>
      <span className="text-slate-600 uppercase tracking-widest">{value}</span>
    </div>
  )
}
