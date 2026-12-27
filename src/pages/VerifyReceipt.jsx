import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react'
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
  AlertTriangle,
  QrCode,
  CheckCircle2,
  Download,
  X
} from 'lucide-react'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import api from '../api/api'
import { getApprovedPgs } from '../api/ownerAuth'
import { verifyPaymentReceipt, lookupPaymentReceipt } from '../api/ownerRentApi'
import { useAppScope } from '../context/AppScopeContext'
import CustomDropdown from '../components/CustomDropdown'
import SEO from '../components/SEO'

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

export default function VerifyReceipt() {
  const [searchParams] = useSearchParams()
  const { activePgId, setActivePgId } = useAppScope()

  const receiptParam = (searchParams.get('receipt') || '').trim().toUpperCase()
  const sigParam = (searchParams.get('sig') || '').trim()
  const versionParam = (searchParams.get('v') || 'v1').trim()

  const [pgs, setPgs] = useState([])
  const [loadingPgs, setLoadingPgs] = useState(true)
  const [selectedPgId, setSelectedPgId] = useState(() => {
    const raw = activePgId || ''
    return raw && raw !== 'overall' ? raw : 'ALL'
  })

  const [manualReceiptId, setManualReceiptId] = useState(receiptParam)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const hasSearchedRef = useRef(false)
  const requestIdRef = useRef(0)

  // Load owner's approved PGs for top selector
  useEffect(() => {
    let active = true
    setLoadingPgs(true)
    getApprovedPgs()
      .then((data) => {
        if (!active) return
        const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : [])
        setPgs(list)
        setSelectedPgId((prev) => {
          if (prev === 'ALL') return 'ALL'
          return list.some((p) => p.id === prev) ? prev : 'ALL'
        })
      })
      .catch(() => {
        if (active) setPgs([])
      })
      .finally(() => {
        if (active) setLoadingPgs(false)
      })
    return () => { active = false }
  }, [])

  const pgDropdownOptions = useMemo(
    () => pgs.map((pg) => ({ id: pg.id, label: pg.pgName })),
    [pgs]
  )

  const selectedPgName = useMemo(() => {
    if (!selectedPgId || selectedPgId === 'ALL') return 'All Properties'
    return pgs.find((p) => p.id === selectedPgId)?.pgName || 'Selected PG'
  }, [pgs, selectedPgId])

  const effectivePgId = selectedPgId && selectedPgId !== 'ALL' && selectedPgId !== 'overall'
    ? selectedPgId
    : ''

  const runVerification = useCallback(async ({ useQrParams = false, receiptText = '', pgScopeId = '' }) => {
    const reqId = ++requestIdRef.current
    setLoading(true)
    setError('')
    try {
      let data
      if (useQrParams && receiptParam && sigParam) {
        data = await verifyPaymentReceipt({
          receipt: receiptParam,
          v: versionParam,
          sig: sigParam,
          pgId: pgScopeId,
        })
      } else {
        const trimmed = receiptText.trim().toUpperCase()
        if (!trimmed) {
          setLoading(false)
          return
        }
        data = await lookupPaymentReceipt(trimmed, pgScopeId)
      }
      if (reqId === requestIdRef.current) {
        setResult(data)
        hasSearchedRef.current = true
      }
    } catch (err) {
      if (reqId === requestIdRef.current) {
        setResult(null)
        setError(err?.response?.data?.message || err?.message || 'Verification failed or unauthorized.')
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [receiptParam, sigParam, versionParam])

  // Auto-verify when opened via QR URL
  useEffect(() => {
    if (!receiptParam || !sigParam) return
    runVerification({ useQrParams: true, pgScopeId: effectivePgId })
  }, [receiptParam, sigParam, effectivePgId, runVerification])

  const handlePgChange = (val) => {
    const nextPg = val || 'ALL'
    setSelectedPgId(nextPg)
    if (nextPg !== 'ALL') {
      setActivePgId(nextPg)
    }
    const nextScope = nextPg !== 'ALL' && nextPg !== 'overall' ? nextPg : ''
    const trimmed = manualReceiptId.trim().toUpperCase()
    if (receiptParam && sigParam && trimmed === receiptParam) {
      // QR effect re-runs automatically via effectivePgId dependency
      return
    }
    if (hasSearchedRef.current && trimmed) {
      runVerification({ useQrParams: false, receiptText: trimmed, pgScopeId: nextScope })
    }
  }

  const handleManualLookup = async (e) => {
    e.preventDefault()
    const trimmed = manualReceiptId.trim().toUpperCase()
    if (!trimmed) return
    setManualReceiptId(trimmed)
    const isMatchingQr = Boolean(receiptParam && sigParam && trimmed === receiptParam)
    await runVerification({ useQrParams: isMatchingQr, receiptText: trimmed, pgScopeId: effectivePgId })
  }

  const handleClear = () => {
    requestIdRef.current += 1
    hasSearchedRef.current = false
    setLoading(false)
    setResult(null)
    setError('')
    setManualReceiptId('')
  }

  const handleDownloadPdf = async () => {
    if (!result?.receiptId) return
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

  const statusConfig = {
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

  const cfg = statusConfig[result?.status] || statusConfig.INVALID
  const StatusIcon = cfg.icon
  const isShortTerm = result?.stayType === 'DAILY' || result?.stayType === 'WEEKLY'
  const stayTypeLabel = getStayTypeLabel(result?.stayType)
  const isPgMismatch = result?.status === 'INVALID' && /current pg/i.test(result?.message || '')

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO title="Verify Payment Receipt" description="Owner verification for ManageMyPG rent receipts." />

      {/* Sticky Header with PG Selector */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1d7af2]">
                <ShieldCheck size={15} />
                <span>Owner Receipt Verification</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5">
                Verify Receipt
              </h1>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Confirm authenticity of a payment slip against your PG ledger records.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <CustomDropdown
                label="Property Scope"
                value={selectedPgId}
                options={pgDropdownOptions}
                onChange={handlePgChange}
                icon={Building2}
                showAll={true}
                allLabel="All Properties"
                disabled={loadingPgs}
                className="w-full sm:w-64"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">

        {/* Quick Nav Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/rents"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#1d7af2] transition-colors"
          >
            <ArrowLeft size={15} /> Back to Rent Payments
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/80 text-[11px] font-semibold text-slate-600 shadow-2xs">
            <Building2 size={13} className="text-[#1d7af2]" />
            Checking: <span className="font-bold text-[#172033]">{selectedPgName}</span>
          </span>
        </div>

        {/* Receipt Lookup Form */}
        <form
          onSubmit={handleManualLookup}
          className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="receipt-id-input" className="text-xs font-bold text-[#172033]">
              Lookup by Receipt ID
            </label>
            <span className="text-[11px] font-medium text-slate-400">
              Format: MMP-YYYYMM-XXXXXX
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="receipt-id-input"
                type="text"
                value={manualReceiptId}
                onChange={(e) => setManualReceiptId(e.target.value.toUpperCase())}
                placeholder="Enter Receipt ID (e.g. MMP-202612-7F3A9C)"
                className="w-full pl-11 pr-10 py-3 rounded-xl bg-[#f8fafc] border border-slate-200 text-sm font-bold tracking-wide text-[#172033] placeholder:text-slate-400 placeholder:font-medium placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-[#1d7af2]/15 focus:border-[#1d7af2] transition-all"
              />
              {manualReceiptId && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                  title="Clear"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !manualReceiptId.trim()}
              className="px-6 py-3 rounded-xl bg-[#0b1220] hover:bg-[#1d7af2] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold tracking-wide transition-all shadow-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={15} />
                  <span>Verify Receipt</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-2xl border border-[#e7edf5] p-12 flex flex-col items-center gap-3 shadow-xs">
            <Loader2 className="animate-spin text-[#1d7af2]" size={32} />
            <p className="text-sm font-bold text-[#172033]">Verifying against backend ledger...</p>
            <p className="text-xs font-medium text-slate-500">Checking {selectedPgName}</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 flex items-start gap-3 shadow-xs">
            <AlertTriangle className="text-rose-600 shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-bold text-rose-900">Verification Error</h3>
              <p className="text-xs font-medium text-rose-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Authoritative Result Card */}
        {!loading && result && (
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
                  {isPgMismatch && selectedPgId !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => handlePgChange('ALL')}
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
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={downloading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1d7af2] hover:bg-[#1565d8] disabled:opacity-60 text-white text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                  >
                    {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                    <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
                  </button>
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
                    <div className="p-2.5 rounded-xl bg-[#eaf3ff] text-[#1d7af2] shrink-0">
                      <User size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-400">Resident & Bed</div>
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
        )}

        {/* How It Works Guide (shown when no result or error) */}
        {!loading && !result && !error && (
          <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <h2 className="text-sm font-bold text-[#172033] mb-4">How Verification Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-100 bg-[#f8fafc] p-4 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#eaf3ff] text-[#1d7af2] flex items-center justify-center">
                  <Building2 size={18} />
                </div>
                <div className="text-xs font-bold text-[#172033]">1. Choose Property Scope</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Select a specific PG from the top dropdown, or choose <span className="font-semibold text-slate-700">All Properties</span> to verify across your PGs.
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#f8fafc] p-4 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <QrCode size={18} />
                </div>
                <div className="text-xs font-bold text-[#172033]">2. Enter Receipt ID or Scan QR</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Type the receipt number printed on the slip (e.g. <span className="font-semibold text-slate-700">MMP-202612-7F3A9C</span>) or open the QR link directly.
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#f8fafc] p-4 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 size={18} />
                </div>
                <div className="text-xs font-bold text-[#172033]">3. Match Ledger Record</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Confirm the resident name, stay type (Daily / Weekly / Monthly), amount, and period match the presented receipt.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
