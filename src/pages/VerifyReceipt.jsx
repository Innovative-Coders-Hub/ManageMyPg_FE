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
  History,
  RefreshCw,
  X
} from 'lucide-react'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import api from '../api/api'
import { getApprovedPgs } from '../api/ownerAuth'
import {
  verifyPaymentReceipt,
  lookupPaymentReceipt,
  voidPaymentReceipt,
  getReceiptVerificationLogs
} from '../api/ownerRentApi'
import { useAppScope } from '../context/AppScopeContext'
import CustomDropdown from '../components/CustomDropdown'
import ReceiptVerificationCard from '../components/ReceiptVerificationCard'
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
  const [voidModalOpen, setVoidModalOpen] = useState(false)
  const [voidReason, setVoidReason] = useState('')
  const [voiding, setVoiding] = useState(false)
  const [logs, setLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const hasSearchedRef = useRef(false)
  const requestIdRef = useRef(0)

  const fetchLogs = useCallback(async (filterReceipt = '') => {
    setLoadingLogs(true)
    try {
      const data = await getReceiptVerificationLogs({ receiptNumber: filterReceipt, limit: 25 })
      setLogs(Array.isArray(data) ? data : [])
    } catch {
      setLogs([])
    } finally {
      setLoadingLogs(false)
    }
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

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
        fetchLogs()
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
  }, [receiptParam, sigParam, versionParam, fetchLogs])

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

  const handleVoidConfirm = async (e) => {
    e.preventDefault()
    if (!result?.receiptId) return
    const trimmedReason = voidReason.trim()
    if (!trimmedReason) {
      toast.error('Please enter a reason to void this receipt.')
      return
    }
    setVoiding(true)
    try {
      await voidPaymentReceipt(result.receiptId, trimmedReason)
      toast.success('Receipt voided successfully.')
      setVoidModalOpen(false)
      setVoidReason('')
      await runVerification({
        useQrParams: false,
        receiptText: result.receiptNumber || manualReceiptId,
        pgScopeId: effectivePgId,
      })
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to void receipt.')
    } finally {
      setVoiding(false)
    }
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
          <ReceiptVerificationCard
            result={result}
            showCheckAllButton={selectedPgId !== 'ALL'}
            onCheckAllProperties={() => handlePgChange('ALL')}
            onVoided={async () => {
              await fetchLogs()
              await runVerification({
                useQrParams: false,
                receiptText: result.receiptNumber || manualReceiptId,
                pgScopeId: effectivePgId,
              })
            }}
          />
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

        {/* Verification Scan History */}
        <div className="bg-white rounded-2xl border border-[#e7edf5] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                <History size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#172033]">Verification History</h2>
                <p className="text-[11px] font-medium text-slate-500">Unauthorized, voided, or invalid receipt checks only</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchLogs()}
              disabled={loadingLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={loadingLogs ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {loadingLogs ? (
            <div className="p-8 flex items-center justify-center text-xs font-medium text-slate-500 gap-2">
              <Loader2 size={15} className="animate-spin text-[#1d7af2]" /> Loading scan logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-xs font-medium text-slate-400">
              No receipt verification scans recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f8fafc] border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date & Time</th>
                    <th className="px-5 py-3">Receipt ID</th>
                    <th className="px-5 py-3">Outcome</th>
                    <th className="px-5 py-3">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => {
                    const outcomeStyles = {
                      VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                      VOIDED: 'bg-rose-50 text-rose-700 border-rose-200',
                      NOT_SETTLED: 'bg-amber-50 text-amber-700 border-amber-200',
                      INVALID_SIGNATURE: 'bg-rose-50 text-rose-700 border-rose-200',
                      NOT_FOUND: 'bg-slate-100 text-slate-600 border-slate-200',
                      UNAUTHORIZED_PG: 'bg-rose-50 text-rose-700 border-rose-200',
                    }
                    const badgeCls = outcomeStyles[log.outcome] || 'bg-slate-100 text-slate-600 border-slate-200'
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3 text-slate-600 font-medium whitespace-nowrap">
                          {log.verifiedAt ? dayjs(log.verifiedAt).format('DD MMM YYYY, hh:mm A') : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              setManualReceiptId(log.receiptNumber || '')
                              runVerification({ useQrParams: false, receiptText: log.receiptNumber || '', pgScopeId: effectivePgId })
                            }}
                            className="font-bold text-[#1d7af2] hover:underline cursor-pointer"
                          >
                            {log.receiptNumber || '—'}
                          </button>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${badgeCls}`}>
                            {String(log.outcome || '').replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-slate-500 font-mono text-[11px]">
                          {log.ipAddress || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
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
                  <p className="text-[11px] font-medium text-rose-700">{result?.receiptNumber}</p>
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
    </div>
  )
}
