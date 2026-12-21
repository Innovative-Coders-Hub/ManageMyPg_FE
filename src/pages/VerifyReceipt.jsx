import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  ShieldCheck,
  ShieldAlert,
  Ban,
  Clock,
  Search,
  Building2,
  User,
  Calendar,
  CreditCard,
  ArrowLeft,
  Loader2,
  AlertTriangle
} from 'lucide-react'
import dayjs from 'dayjs'
import { verifyPaymentReceipt, lookupPaymentReceipt } from '../api/ownerRentApi'
import SEO from '../components/SEO'

export default function VerifyReceipt() {
  const [searchParams] = useSearchParams()
  const receiptParam = (searchParams.get('receipt') || '').trim()
  const sigParam = (searchParams.get('sig') || '').trim()
  const versionParam = (searchParams.get('v') || 'v1').trim()

  const [manualReceiptId, setManualReceiptId] = useState(receiptParam)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const activePgId = (() => {
    const raw = sessionStorage.getItem('activePgId') || localStorage.getItem('selectedPgId') || ''
    return raw && raw !== 'overall' ? raw : ''
  })()

  useEffect(() => {
    if (!receiptParam || !sigParam) return
    let active = true
    setLoading(true)
    setError('')
    verifyPaymentReceipt({ receipt: receiptParam, v: versionParam, sig: sigParam, pgId: activePgId })
      .then((data) => {
        if (active) setResult(data)
      })
      .catch((err) => {
        if (active) {
          setResult(null)
          setError(err?.response?.data?.message || err?.message || 'Verification failed or unauthorized.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [receiptParam, sigParam, versionParam, activePgId])

  const handleManualLookup = async (e) => {
    e.preventDefault()
    const trimmed = manualReceiptId.trim().toUpperCase()
    if (!trimmed) return
    setLoading(true)
    setError('')
    try {
      const data = await lookupPaymentReceipt(trimmed, activePgId)
      setResult(data)
    } catch (err) {
      setResult(null)
      setError(err?.response?.data?.message || err?.message || 'Receipt lookup failed.')
    } finally {
      setLoading(false)
    }
  }

  const statusConfig = {
    ACTIVE: {
      badge: 'VERIFIED ACTIVE RECEIPT',
      icon: ShieldCheck,
      cardClass: 'border-emerald-200 bg-emerald-50/70',
      badgeClass: 'bg-emerald-600 text-white',
      textClass: 'text-emerald-800',
    },
    VOIDED: {
      badge: 'VOIDED RECEIPT',
      icon: Ban,
      cardClass: 'border-rose-200 bg-rose-50/70',
      badgeClass: 'bg-rose-600 text-white',
      textClass: 'text-rose-800',
    },
    NOT_SETTLED: {
      badge: 'NOT FULLY SETTLED',
      icon: Clock,
      cardClass: 'border-amber-200 bg-amber-50/70',
      badgeClass: 'bg-amber-600 text-white',
      textClass: 'text-amber-800',
    },
    INVALID: {
      badge: 'INVALID / UNAUTHORIZED',
      icon: ShieldAlert,
      cardClass: 'border-rose-200 bg-rose-50/70',
      badgeClass: 'bg-rose-700 text-white',
      textClass: 'text-rose-800',
    },
  }

  const cfg = statusConfig[result?.status] || statusConfig.INVALID
  const StatusIcon = cfg.icon

  return (
    <div className="min-h-screen bg-[#f4f7fb] p-4 sm:p-8">
      <SEO title="Verify Payment Receipt" description="Owner verification for ManageMyPG rent receipts." />

      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/rents"
            className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-600 hover:text-[#1d7af2]"
          >
            <ArrowLeft size={16} /> Back to Rents
          </Link>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#1d7af2]">
            Owner Receipt Verification
          </span>
        </div>

        {/* Manual Receipt ID Lookup */}
        <form onSubmit={handleManualLookup} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500">
            Lookup by Receipt ID
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={manualReceiptId}
                onChange={(e) => setManualReceiptId(e.target.value)}
                placeholder="e.g. MMP-202612-7F3A9C"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !manualReceiptId.trim()}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              {loading ? 'Checking...' : 'Verify Receipt'}
            </button>
          </div>
        </form>

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center gap-3">
            <Loader2 className="animate-spin text-indigo-600" size={32} />
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Verifying against backend ledger...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 flex items-start gap-3">
            <AlertTriangle className="text-rose-600 shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-black text-rose-900 uppercase">Verification Error</h3>
              <p className="text-xs font-medium text-rose-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Authoritative Verification Result */}
        {!loading && result && (
          <div className={`rounded-2xl border p-5 sm:p-6 shadow-sm space-y-5 ${cfg.cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${cfg.badgeClass}`}>
                  <StatusIcon size={20} />
                </div>
                <div>
                  <span className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest ${cfg.badgeClass}`}>
                    {cfg.badge}
                  </span>
                  <p className={`text-xs font-bold mt-1 ${cfg.textClass}`}>{result.message}</p>
                </div>
              </div>
              {result.receiptNumber && (
                <span className="text-xs font-black text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                  {result.receiptNumber}
                </span>
              )}
            </div>

            {result.status === 'VOIDED' && result.voidReason && (
              <div className="bg-white/90 rounded-xl border border-rose-200 p-3 text-xs text-rose-800 font-bold">
                Void Reason: {result.voidReason}
                {result.voidedAt && (
                  <span className="block text-[10px] text-rose-500 mt-0.5">
                    Voided on {dayjs(result.voidedAt).format('DD MMM YYYY, hh:mm A')}
                  </span>
                )}
              </div>
            )}

            {(result.status === 'ACTIVE' || result.status === 'VOIDED' || result.status === 'NOT_SETTLED') && (
              <div className="bg-white rounded-xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="flex items-start gap-2.5">
                  <User size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">Authoritative Tenant</div>
                    <div className="font-black text-slate-900 uppercase mt-0.5">{result.tenantName || '—'}</div>
                    <div className="text-[11px] font-bold text-slate-500">{result.bedDetail || '—'}</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Building2 size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">PG Property</div>
                    <div className="font-black text-slate-900 uppercase mt-0.5">{result.pgName || '—'}</div>
                    {result.pgAddress && <div className="text-[11px] font-medium text-slate-500">{result.pgAddress}</div>}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <CreditCard size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">Amount Recorded (Net Paid)</div>
                    <div className="font-black text-emerald-700 text-sm mt-0.5">
                      ₹{Number(result.amountPaid || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500">
                      Actual Rent: ₹{Number(result.monthlyRentTotal || 0).toLocaleString('en-IN')} • {result.paymentMode || 'CASH'}
                    </div>
                    {Number(result.referralDiscountAmount || 0) > 0 && (
                      <div className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-black text-emerald-700">
                        Referral: {result.referralCode || 'APPLIED'} (-₹{Number(result.referralDiscountAmount).toLocaleString('en-IN')})
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">Billing & Recorded Date</div>
                    <div className="font-black text-slate-900 mt-0.5">{result.rentMonth || '—'}</div>
                    <div className="text-[11px] font-bold text-slate-500">
                      {result.paidAt ? dayjs(result.paidAt).format('DD MMM YYYY, hh:mm A') : '—'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <p className="text-[10px] font-bold text-slate-500">
              Note: This verification confirms the payment was recorded by the PG Owner in ManageMyPG. Always match the tenant name, amount, and billing month above against the presented slip.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
