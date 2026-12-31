import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import dayjs from 'dayjs'
import {
  Building2,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  ShieldCheck,
  Receipt,
  Copy,
  Check,
  Search,
  X,
  ArrowRight,
  ExternalLink,
  Wallet,
} from 'lucide-react'
import SEO from '../components/SEO'
import {
  getOwnerSubscriptions,
  createOwnerSubscriptionOrder,
  verifyOwnerSubscriptionPayment,
  markOwnerSubscriptionPaymentFailed,
} from '../api/subscriptions'
import { notifyPgReadinessChanged } from '../context/PgReadinessContext'

const PAGE_SIZE = 10

const inr = (v) =>
  `₹${Number(v || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const existing = document.getElementById('razorpay-checkout-js')
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true })
      existing.addEventListener('error', () => resolve(false), { once: true })
      return
    }
    const script = document.createElement('script')
    script.id = 'razorpay-checkout-js'
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

const STATUS_STYLE = {
  ACTIVE: {
    label: 'Active',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  },
  PENDING_PAYMENT: {
    label: 'Pending Payment',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  EXPIRED: {
    label: 'Expired',
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
  CANCELLED: {
    label: 'Cancelled',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  },
}

const PAY_STYLE = {
  SUCCESS: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  PENDING: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  REFUNDED: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
}

const STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All statuses', dot: 'bg-slate-400' },
  { value: 'ACTIVE', label: 'Active', dot: 'bg-emerald-500' },
  { value: 'PENDING_PAYMENT', label: 'Pending Payment', dot: 'bg-amber-500' },
  { value: 'EXPIRED', label: 'Expired', dot: 'bg-rose-500' },
  { value: 'CANCELLED', label: 'Cancelled', dot: 'bg-slate-400' },
]

function StatusDropdown({ value, onChange, className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('touchstart', onOutside)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('touchstart', onOutside)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const selected = STATUS_FILTER_OPTIONS.find((o) => o.value === value) || STATUS_FILTER_OPTIONS[0]

  return (
    <div ref={ref} className={`relative ${open ? 'z-40' : 'z-10'} ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full min-h-[38px] sm:min-h-[34px] flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors cursor-pointer ${
          open
            ? 'border-indigo-500 ring-2 ring-indigo-500/20 text-slate-900'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className={`h-2 w-2 rounded-full shrink-0 ${selected.dot}`} />
          <span className="truncate">{selected.label}</span>
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-slate-400 transition-transform duration-150 ${open ? 'rotate-180 text-indigo-600' : ''}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Filter by status"
          className="absolute left-0 right-0 sm:left-auto sm:right-0 sm:min-w-[192px] top-full mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10 ring-1 ring-slate-900/5"
        >
          {STATUS_FILTER_OPTIONS.map((opt) => {
            const active = opt.value === value
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`w-full min-h-[38px] sm:min-h-[34px] flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 sm:py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-50 font-semibold text-indigo-700'
                      : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${opt.dot}`} />
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {active && <Check size={14} className="shrink-0 text-indigo-600" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.PENDING_PAYMENT
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  )
}

function PaymentBadge({ status }) {
  const cls = PAY_STYLE[status] || PAY_STYLE.PENDING
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap ${cls}`}>
      {status}
    </span>
  )
}

export default function OwnerSubscriptions() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [payingPgId, setPayingPgId] = useState(null)

  const [activeTab, setActiveTab] = useState('CURRENT') // CURRENT | HISTORY
  const [expandedAttempts, setExpandedAttempts] = useState({})
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [copiedKey, setCopiedKey] = useState('')

  // Current Plans filters
  const [currentQuery, setCurrentQuery] = useState('')
  const [currentStatus, setCurrentStatus] = useState('ALL')

  // Billing History filters & pagination
  const [historyQuery, setHistoryQuery] = useState('')
  const [historyStatus, setHistoryStatus] = useState('ALL')
  const [historyPage, setHistoryPage] = useState(1)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getOwnerSubscriptions()
      const list = Array.isArray(res.data?.data) ? res.data.data : []
      setItems(list)
      setSelectedInvoice((prev) => (prev ? list.find((x) => x.id === prev.id) || prev : null))
      setExpandedAttempts((prev) => {
        const next = { ...prev }
        list.forEach((s) => {
          if (next[s.id] === undefined) {
            const hasRetry = (s.payments || []).some(
              (p) => p.paymentStatus === 'FAILED' || p.paymentStatus === 'CANCELLED'
            )
            if (hasRetry && s.subscriptionStatus === 'PENDING_PAYMENT') {
              next[s.id] = true
            }
          }
        })
        return next
      })
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Unable to load subscriptions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!selectedInvoice) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedInvoice(null)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [selectedInvoice])

  const copyText = useCallback(async (val, label = 'Copied to clipboard') => {
    if (!val) return
    try {
      await navigator.clipboard.writeText(String(val))
      setCopiedKey(String(val))
      toast.success(label)
      setTimeout(() => setCopiedKey((c) => (c === String(val) ? '' : c)), 1500)
    } catch {
      toast.error('Unable to copy')
    }
  }, [])

  // Group by pgId: newest record per PG goes to Current Plans; all records remain accessible in Billing History.
  const { currentPlans, historyRows, stats } = useMemo(() => {
    const sorted = [...items].sort((a, b) => {
      const ta = dayjs(a.createdAt || a.approvedAt || 0).valueOf()
      const tb = dayjs(b.createdAt || b.approvedAt || 0).valueOf()
      return tb - ta
    })

    const latestByPg = new Map()
    sorted.forEach((s) => {
      if (!latestByPg.has(s.pgId)) {
        latestByPg.set(s.pgId, s)
      }
    })

    const priority = { PENDING_PAYMENT: 0, EXPIRED: 1, ACTIVE: 2, CANCELLED: 3 }
    const current = Array.from(latestByPg.values()).sort((a, b) => {
      const pa = priority[a.effectiveStatus] ?? 9
      const pb = priority[b.effectiveStatus] ?? 9
      if (pa !== pb) return pa - pb
      return (a.pgName || '').localeCompare(b.pgName || '')
    })

    let activePgs = 0
    let pendingPgs = 0
    let dueNow = 0
    current.forEach((s) => {
      if (s.effectiveStatus === 'ACTIVE') activePgs += 1
      if (s.subscriptionStatus === 'PENDING_PAYMENT') {
        pendingPgs += 1
        dueNow += Number(s.finalAmountInclGst || 0)
      }
    })

    let totalPaid = 0
    sorted.forEach((s) => {
      ;(s.payments || []).forEach((p) => {
        if (p.paymentStatus === 'SUCCESS' && !p.duplicateNeedsRefund) {
          totalPaid += Number(p.finalAmount || 0)
        }
      })
    })

    return {
      currentPlans: current,
      historyRows: sorted,
      stats: { activePgs, pendingPgs, dueNow, totalPaid },
    }
  }, [items])

  const filteredCurrent = useMemo(() => {
    const q = currentQuery.trim().toLowerCase()
    return currentPlans.filter((s) => {
      if (currentStatus !== 'ALL' && s.effectiveStatus !== currentStatus) return false
      if (!q) return true
      return (
        (s.pgName || '').toLowerCase().includes(q) ||
        (s.planName || '').toLowerCase().includes(q) ||
        (s.invoiceNumber || '').toLowerCase().includes(q)
      )
    })
  }, [currentPlans, currentQuery, currentStatus])

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase()
    return historyRows.filter((s) => {
      if (historyStatus !== 'ALL' && s.effectiveStatus !== historyStatus) return false
      if (!q) return true
      const paymentMatch = (s.payments || []).some(
        (p) =>
          (p.razorpayOrderId || '').toLowerCase().includes(q) ||
          (p.razorpayPaymentId || '').toLowerCase().includes(q)
      )
      return (
        paymentMatch ||
        (s.pgName || '').toLowerCase().includes(q) ||
        (s.planName || '').toLowerCase().includes(q) ||
        (s.invoiceNumber || '').toLowerCase().includes(q)
      )
    })
  }, [historyRows, historyQuery, historyStatus])

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE))
  const safePage = Math.min(historyPage, totalPages)
  const pagedHistory = filteredHistory.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  useEffect(() => {
    setHistoryPage(1)
  }, [historyQuery, historyStatus])

  async function handlePayNow(sub) {
    setPayingPgId(sub.pgId)
    try {
      const loaded = await loadRazorpayScript()
      if (!loaded) {
        toast.error('Unable to load Razorpay Checkout. Please check your connection.')
        return
      }
      const orderRes = await createOwnerSubscriptionOrder(sub.pgId)
      const order = orderRes.data?.data
      if (!order?.razorpayOrderId || !order?.razorpayKeyId) {
        toast.error('Payment order could not be initialized.')
        return
      }

      const rzp = new window.Razorpay({
        key: order.razorpayKeyId,
        amount: order.amountInPaise,
        currency: order.currency,
        name: 'ManageMyPG',
        description: `${order.planName} — ${order.pgName}`,
        order_id: order.razorpayOrderId,
        prefill: {
          name: order.ownerName || '',
          email: order.ownerEmail || '',
          contact: order.ownerPhone || '',
        },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          try {
            // Backend MUST verify HMAC signature & captured gateway status before activating.
            await verifyOwnerSubscriptionPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
            toast.success('Payment verified. Your subscription is now active.')
            notifyPgReadinessChanged()
            load()
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Payment verification failed. Please contact support.')
            load()
          }
        },
        modal: {
          backdropclose: false,
          escape: true,
          ondismiss: async () => {
            try {
              await markOwnerSubscriptionPaymentFailed(order.razorpayOrderId, {
                cancelled: true,
                failureReason: 'Checkout dismissed by owner',
              })
            } catch {
              // Non-fatal metadata log
            }
            load()
          },
        },
      })

      rzp.on('payment.failed', async (resp) => {
        try {
          await markOwnerSubscriptionPaymentFailed(order.razorpayOrderId, {
            cancelled: false,
            failureCode: resp?.error?.code || 'PAYMENT_FAILED',
            failureReason: resp?.error?.description || 'Payment failed',
          })
        } catch {
          // Non-fatal
        }
        toast.error(resp?.error?.description || 'Payment failed. You can retry safely.')
        load()
      })

      rzp.open()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Unable to start payment')
    } finally {
      setPayingPgId(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#eef2f6] pb-16">
      <SEO
        title="Billing & Subscriptions | ManageMyPG"
        description="Manage PG subscriptions, complete Razorpay payments, and view billing history."
      />

      {/* Page Header — Solid dark slate band matching ManageMyPG sidebar */}
      <div className="bg-[#0f172a] border-b border-slate-800 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                Billing &amp; Subscriptions
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Review active property plans, pending dues, and past invoices.
              </p>
            </div>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="self-start sm:self-center inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {/* Underline Tabs */}
          <nav className="flex items-center gap-5 sm:gap-6 -mb-px overflow-x-auto no-scrollbar" aria-label="Billing sections">
            {[
              { id: 'CURRENT', label: 'Current Plans', count: currentPlans.length },
              { id: 'HISTORY', label: 'Billing History', count: historyRows.length },
            ].map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-indigo-400 text-white'
                      : 'border-transparent text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                      active ? 'bg-indigo-500/25 text-indigo-200' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Flat KPI Summary Cards with Crisp Accent Icons */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-3.5 sm:p-5 flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Active PGs</p>
              <p className="mt-1 sm:mt-1.5 text-lg sm:text-2xl font-semibold text-slate-900 tabular-nums truncate">{stats.activePgs}</p>
            </div>
            <div className="hidden min-[360px]:flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 shrink-0">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-3.5 sm:p-5 flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Pending</p>
              <p className={`mt-1 sm:mt-1.5 text-lg sm:text-2xl font-semibold tabular-nums truncate ${stats.pendingPgs > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
                {stats.pendingPgs}
              </p>
            </div>
            <div className="hidden min-[360px]:flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100 shrink-0">
              <Clock size={16} />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-3.5 sm:p-5 flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Due Now</p>
              <p className="mt-1 sm:mt-1.5 text-base sm:text-2xl font-semibold text-slate-900 tabular-nums truncate">{inr(stats.dueNow)}</p>
            </div>
            <div className="hidden min-[360px]:flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0">
              <Wallet size={16} />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-3.5 sm:p-5 flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Total Paid</p>
              <p className="mt-1 sm:mt-1.5 text-base sm:text-2xl font-semibold text-slate-900 tabular-nums truncate">{inr(stats.totalPaid)}</p>
            </div>
            <div className="hidden min-[360px]:flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600 border border-sky-100 shrink-0">
              <ShieldCheck size={16} />
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && items.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 space-y-4 animate-pulse">
            <div className="h-5 w-44 rounded bg-slate-200" />
            <div className="h-24 w-full rounded-lg bg-slate-100" />
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 px-6 py-14 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <Receipt size={20} />
            </div>
            <h2 className="text-sm font-semibold text-slate-900">No subscriptions yet</h2>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Subscription plans appear here once an administrator approves your property and assigns billing terms.
            </p>
            <Link
              to="/my-pgs"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              Go to My PGs <ArrowRight size={14} />
            </Link>
          </div>
        ) : activeTab === 'CURRENT' ? (
          /* ================= TAB 1: CURRENT PLANS (1 card per PG) ================= */
          <div className="space-y-4">
            {currentPlans.length > 2 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="relative w-full sm:flex-1 sm:max-w-xs">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={currentQuery}
                    onChange={(e) => setCurrentQuery(e.target.value)}
                    placeholder="Filter by property or plan..."
                    className="w-full min-h-[38px] sm:min-h-[34px] rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <StatusDropdown
                  value={currentStatus}
                  onChange={setCurrentStatus}
                  className="w-full sm:w-44 shrink-0"
                />
              </div>
            )}

            {filteredCurrent.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No matching properties found.
              </div>
            ) : (
              filteredCurrent.map((sub) => (
                <CurrentPlanCard
                  key={sub.id}
                  sub={sub}
                  isOpen={!!expandedAttempts[sub.id]}
                  onToggle={() =>
                    setExpandedAttempts((prev) => ({ ...prev, [sub.id]: !prev[sub.id] }))
                  }
                  onPay={() => handlePayNow(sub)}
                  paying={payingPgId === sub.pgId}
                  onViewDetails={() => setSelectedInvoice(sub)}
                  copiedKey={copiedKey}
                  onCopy={copyText}
                />
              ))
            )}
          </div>
        ) : (
          /* ================= TAB 2: BILLING HISTORY (Compact Paginated Table) ================= */
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm">
            {/* Table Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-t-xl border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5">
              <div className="relative w-full sm:flex-1 sm:max-w-sm">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                  placeholder="Search invoice, property, order or payment ID..."
                  className="w-full min-h-[38px] sm:min-h-[34px] rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto min-w-0">
                <StatusDropdown
                  value={historyStatus}
                  onChange={setHistoryStatus}
                  className="flex-1 sm:flex-none sm:w-44 min-w-0"
                />
                <span className="shrink-0 text-xs font-medium text-slate-500 whitespace-nowrap tabular-nums">
                  {filteredHistory.length} {filteredHistory.length === 1 ? 'record' : 'records'}
                </span>
              </div>
            </div>

            {/* Mobile Card List (no horizontal scroll on phones) */}
            <div className={`md:hidden divide-y divide-slate-200 ${filteredHistory.length > PAGE_SIZE ? '' : 'rounded-b-xl overflow-hidden'}`}>
              {pagedHistory.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-slate-500">
                  No billing records match your filter.
                </div>
              ) : (
                pagedHistory.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setSelectedInvoice(row)}
                    className="w-full text-left p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{row.pgName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {row.planName} · {row.durationMonths} mo
                        </p>
                      </div>
                      <StatusBadge status={row.effectiveStatus} />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[11px] text-slate-600 truncate">
                        {row.invoiceNumber || 'Unbilled'}
                      </span>
                      <span className="text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                        {inr(row.finalAmountInclGst)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="tabular-nums">
                        {row.startDate && row.endDate
                          ? `${dayjs(row.startDate).format('DD MMM YY')} – ${dayjs(row.endDate).format('DD MMM YY')}`
                          : dayjs(row.createdAt || row.approvedAt).format('DD MMM YYYY')}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-indigo-600">
                        Details <ExternalLink size={11} />
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className={`hidden md:block overflow-x-auto ${filteredHistory.length > PAGE_SIZE ? '' : 'rounded-b-xl'}`}>
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-[#0f172a] text-[11px] font-medium uppercase tracking-wider text-slate-200">
                  <tr>
                    <th className="px-4 py-3 sm:px-5">Invoice</th>
                    <th className="px-4 py-3">Property &amp; Plan</th>
                    <th className="px-4 py-3">Billing Period</th>
                    <th className="px-4 py-3 text-right">Before GST</th>
                    <th className="px-4 py-3 text-right">GST</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right sm:px-5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {pagedHistory.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                        No billing records match your filter.
                      </td>
                    </tr>
                  ) : (
                    pagedHistory.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedInvoice(row)}
                        className="hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 sm:px-5 whitespace-nowrap">
                          {row.invoiceNumber ? (
                            <span className="font-mono text-[11px] font-medium text-slate-900">
                              {row.invoiceNumber}
                            </span>
                          ) : (
                            <span className="text-slate-400">Unbilled</span>
                          )}
                          <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                            {dayjs(row.createdAt || row.approvedAt).format('DD MMM YYYY')}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{row.pgName}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {row.planName} · {row.durationMonths} mo
                          </p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600 tabular-nums">
                          {row.startDate && row.endDate
                            ? `${dayjs(row.startDate).format('DD MMM YY')} – ${dayjs(row.endDate).format('DD MMM YY')}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 tabular-nums whitespace-nowrap">
                          {inr(row.salePriceBeforeGst)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {inr(row.gstAmount)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {inr(row.finalAmountInclGst)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={row.effectiveStatus} />
                        </td>
                        <td className="px-4 py-3 text-right sm:px-5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedInvoice(row)
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                          >
                            Details <ExternalLink size={12} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            {filteredHistory.length > PAGE_SIZE && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50/60 px-4 py-3 sm:px-5 text-xs text-slate-600">
                <span className="tabular-nums text-center sm:text-left">
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredHistory.length)} of {filteredHistory.length}
                </span>
                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft size={14} /> Previous
                  </button>
                  <span className="tabular-nums font-medium text-slate-700">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Invoice / Subscription Detail Slide-Over Drawer */}
      {selectedInvoice && (
        <InvoiceDrawer
          sub={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onPay={() => handlePayNow(selectedInvoice)}
          paying={payingPgId === selectedInvoice.pgId}
          copiedKey={copiedKey}
          onCopy={copyText}
        />
      )}
    </div>
  )
}

function CurrentPlanCard({ sub, isOpen, onToggle, onPay, paying, onViewDetails, copiedKey, onCopy }) {
  const canPay = sub.pgApproved && sub.subscriptionStatus === 'PENDING_PAYMENT'
  const payments = sub.payments || []
  const hasFailed = payments.some((p) => p.paymentStatus === 'FAILED' || p.paymentStatus === 'CANCELLED')

  const progressPct = useMemo(() => {
    if (!sub.startDate || !sub.endDate || sub.effectiveStatus !== 'ACTIVE') return 0
    const start = dayjs(sub.startDate)
    const end = dayjs(sub.endDate)
    const totalDays = Math.max(1, end.diff(start, 'day') + 1)
    const remaining = Math.max(0, Number(sub.daysRemaining ?? end.diff(dayjs(), 'day')))
    return Math.min(100, Math.max(4, Math.round((remaining / totalDays) * 100)))
  }, [sub.startDate, sub.endDate, sub.effectiveStatus, sub.daysRemaining])

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Header Row — Crisp dark slate band */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#1e293b] border-b border-slate-700 px-4 sm:px-5 py-4 text-white">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-indigo-300 shrink-0">
            <Building2 size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-semibold text-white truncate">{sub.pgName}</h2>
              <StatusBadge status={sub.effectiveStatus} />
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {sub.planName} · {sub.durationMonths} {sub.durationMonths === 1 ? 'month' : 'months'}
              {sub.sacCode ? ` · SAC ${sub.sacCode}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-wrap w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t border-slate-700/70 sm:border-t-0">
          {sub.invoiceNumber && (
            <button
              type="button"
              onClick={() => onCopy(sub.invoiceNumber, 'Invoice number copied')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 font-mono text-[11px] font-medium text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
              title="Copy invoice number"
            >
              {sub.invoiceNumber}
              {copiedKey === sub.invoiceNumber ? (
                <Check size={12} className="text-emerald-400" />
              ) : (
                <Copy size={12} className="text-slate-400" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onViewDetails}
            className="text-xs font-medium text-indigo-300 hover:text-white whitespace-nowrap cursor-pointer"
          >
            View statement
          </button>
        </div>
      </div>

      {/* Inline Notice when Write Operations are Restricted */}
      {sub.writeRestricted && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 sm:px-5 py-2.5 flex items-start sm:items-center gap-2 text-xs text-amber-800">
          <AlertCircle size={15} className="text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
          <span>
            Payment pending — adding tenants, beds, floors, and bookings is paused until payment is verified. Read-only access and existing resident rent management remain available.
          </span>
        </div>
      )}

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Left: Itemized Billing Summary */}
        <div className="lg:col-span-2 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-semibold text-slate-700">Price &amp; Tax Breakdown</h3>
            {sub.ownerGstin && (
              <span className="font-mono text-[11px] text-slate-500">GSTIN: {sub.ownerGstin}</span>
            )}
          </div>
          <dl className="divide-y divide-slate-100 text-xs sm:text-sm">
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">
                Original base price <span className="text-xs text-slate-400">(excl. GST)</span>
              </dt>
              <dd className="font-medium text-slate-900 tabular-nums">{inr(sub.originalBaseAmount)}</dd>
            </div>
            {Number(sub.discountAmount || 0) > 0 && (
              <div className="flex items-center justify-between py-2 gap-4">
                <dt className="text-slate-600">
                  Discount
                  {sub.discountReason && (
                    <span className="block text-xs text-slate-400">{sub.discountReason}</span>
                  )}
                </dt>
                <dd className="font-medium text-emerald-700 tabular-nums whitespace-nowrap">
                  −{inr(sub.discountAmount)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">Taxable amount (before GST)</dt>
              <dd className="font-medium text-slate-900 tabular-nums">{inr(sub.salePriceBeforeGst)}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">
                GST {sub.gstApplicable ? `(${sub.gstPercent}%)` : '(Not applicable)'}
              </dt>
              <dd className="font-medium text-slate-900 tabular-nums">{inr(sub.gstAmount)}</dd>
            </div>
            <div className="flex items-center justify-between pt-3 pb-2 px-2.5 sm:px-3 -mx-2 sm:-mx-3 rounded-lg bg-indigo-50/70 border border-indigo-100 mt-1">
              <dt className="font-semibold text-indigo-950">
                {canPay ? 'Total due (incl. GST)' : 'Total billed (incl. GST)'}
              </dt>
              <dd className="text-base font-semibold text-indigo-700 tabular-nums">
                {inr(sub.finalAmountInclGst)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Payment Action or Active Validity */}
        <div className="p-4 sm:p-5 flex flex-col justify-between bg-slate-50">
          {canPay ? (
            <>
              <div>
                <p className="text-xs font-medium text-slate-500">Amount due</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                  {inr(sub.finalAmountInclGst)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Activates automatically once payment is verified.
                </p>
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  disabled={paying || !sub.onlinePaymentEnabled}
                  onClick={onPay}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {paying ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Preparing checkout…
                    </>
                  ) : (
                    <>
                      <Lock size={14} />
                      {hasFailed ? 'Retry Payment' : `Pay ${inr(sub.finalAmountInclGst)}`}
                    </>
                  )}
                </button>
                {!sub.onlinePaymentEnabled ? (
                  <p className="flex items-center gap-1.5 text-xs text-amber-700">
                    <Clock size={13} className="shrink-0" /> Online payment is temporarily unavailable.
                  </p>
                ) : (
                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck size={13} className="text-slate-400" />
                    Secured by Razorpay · UPI, Cards, Netbanking
                  </p>
                )}
              </div>
            </>
          ) : sub.effectiveStatus === 'ACTIVE' ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Current billing cycle</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {sub.startDate && sub.endDate
                    ? `${dayjs(sub.startDate).format('DD MMM YYYY')} – ${dayjs(sub.endDate).format('DD MMM YYYY')}`
                    : 'Active'}
                </p>
              </div>

              {sub.startDate && sub.endDate && (
                <div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      style={{ width: `${progressPct}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        sub.daysRemaining != null && sub.daysRemaining <= 7
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                      }`}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
                    {sub.daysRemaining != null && sub.daysRemaining >= 0
                      ? `${sub.daysRemaining} ${sub.daysRemaining === 1 ? 'day' : 'days'} remaining`
                      : 'Active'}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium pt-2 border-t border-slate-200">
                <CheckCircle2 size={14} /> All property features unlocked
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-900">
                {STATUS_STYLE[sub.effectiveStatus]?.label || sub.effectiveStatus}
              </p>
              <p className="text-xs text-slate-500">
                {sub.cancellationReason || 'Contact support to assign or renew a subscription plan.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Payment Attempts */}
      <div className="border-t border-slate-200">
        <button
          type="button"
          onClick={onToggle}
          className="w-full flex items-center justify-between px-4 sm:px-5 py-3 text-xs font-medium text-slate-700 bg-slate-50/80 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <span>Payment attempts ({payments.length})</span>
          <ChevronDown
            size={15}
            className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isOpen && (
          <div className="border-t border-slate-200 overflow-x-auto">
            <PaymentsTable payments={payments} copiedKey={copiedKey} onCopy={onCopy} />
          </div>
        )}
      </div>
    </section>
  )
}

function PaymentsTable({ payments, copiedKey, onCopy }) {
  return (
    <>
      {/* Mobile Cards */}
      <div className="sm:hidden divide-y divide-slate-100 bg-white">
        {payments.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-slate-400">
            No payment attempts recorded.
          </p>
        ) : (
          payments.map((p) => (
            <div key={p.id} className="p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 tabular-nums">
                  {dayjs(p.paidAt || p.createdAt).format('DD MMM YY, HH:mm')}
                </span>
                <PaymentBadge status={p.paymentStatus} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase text-[10.5px] font-medium text-slate-500">
                  {p.paymentMode || 'Online'}
                </span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  {inr(p.finalAmount)}
                </span>
              </div>
              <div className="space-y-0.5 break-all">
                {p.razorpayOrderId && (
                  <p className="font-mono text-[10.5px] text-slate-600">{p.razorpayOrderId}</p>
                )}
                {p.razorpayPaymentId && (
                  <button
                    type="button"
                    onClick={() => onCopy(p.razorpayPaymentId, 'Payment ID copied')}
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] text-indigo-600 hover:underline cursor-pointer"
                  >
                    {p.razorpayPaymentId}
                    {copiedKey === p.razorpayPaymentId ? <Check size={10} /> : <Copy size={10} />}
                  </button>
                )}
              </div>
              {(p.failureReason || p.rawStatusNote) && (
                <p className="text-[11px] text-slate-500">{p.failureReason || p.rawStatusNote}</p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <table className="hidden sm:table w-full text-left text-xs min-w-[620px]">
      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-medium uppercase tracking-wider text-slate-500">
        <tr>
          <th className="px-5 py-2.5">Date</th>
          <th className="px-4 py-2.5">Order / Payment ID</th>
          <th className="px-4 py-2.5">Method</th>
          <th className="px-4 py-2.5 text-right">Amount</th>
          <th className="px-4 py-2.5">Status</th>
          <th className="px-5 py-2.5">Details</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">
        {payments.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-5 py-6 text-center text-slate-400">
              No payment attempts recorded.
            </td>
          </tr>
        ) : (
          payments.map((p) => (
            <tr key={p.id}>
              <td className="px-5 py-2.5 text-slate-600 whitespace-nowrap tabular-nums">
                {dayjs(p.paidAt || p.createdAt).format('DD MMM YY, HH:mm')}
              </td>
              <td className="px-4 py-2.5">
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-[11px] text-slate-700">{p.razorpayOrderId || '—'}</span>
                  {p.razorpayPaymentId && (
                    <button
                      type="button"
                      onClick={() => onCopy(p.razorpayPaymentId, 'Payment ID copied')}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-indigo-600 hover:underline w-fit cursor-pointer"
                    >
                      {p.razorpayPaymentId}
                      {copiedKey === p.razorpayPaymentId ? <Check size={10} /> : <Copy size={10} />}
                    </button>
                  )}
                </div>
              </td>
              <td className="px-4 py-2.5 text-slate-600 uppercase text-[11px]">
                {p.paymentMode || '—'}
              </td>
              <td className="px-4 py-2.5 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                {inr(p.finalAmount)}
              </td>
              <td className="px-4 py-2.5 whitespace-nowrap">
                <PaymentBadge status={p.paymentStatus} />
              </td>
              <td className="px-5 py-2.5 text-slate-500 max-w-[220px]">
                {p.failureReason || p.rawStatusNote || '—'}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
    </>
  )
}

function InvoiceDrawer({ sub, onClose, onPay, paying, copiedKey, onCopy }) {
  const canPay = sub.pgApproved && sub.subscriptionStatus === 'PENDING_PAYMENT'
  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-xl border-l border-slate-200">
        {/* Drawer Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-4 sm:px-6 py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Billing Statement
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900 flex items-center gap-2.5 flex-wrap">
              <span>{sub.invoiceNumber || 'Pending Invoice'}</span>
              <StatusBadge status={sub.effectiveStatus} />
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Close statement"
          >
            <X size={18} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
          {/* Metadata Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs">
            <div>
              <dt className="text-slate-500">Property</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{sub.pgName}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Plan</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {sub.planName} ({sub.durationMonths} mo)
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Validity Period</dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {sub.startDate && sub.endDate
                  ? `${dayjs(sub.startDate).format('DD MMM YYYY')} – ${dayjs(sub.endDate).format('DD MMM YYYY')}`
                  : 'Starts after payment'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Activated At</dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {sub.activatedAt ? dayjs(sub.activatedAt).format('DD MMM YYYY, HH:mm') : '—'}
              </dd>
            </div>
            {sub.sacCode && (
              <div>
                <dt className="text-slate-500">SAC Code</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">{sub.sacCode}</dd>
              </div>
            )}
            {sub.ownerGstin && (
              <div>
                <dt className="text-slate-500">Owner GSTIN</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">{sub.ownerGstin}</dd>
              </div>
            )}
          </dl>

          {/* Breakdown */}
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Charges
            </div>
            <dl className="divide-y divide-slate-100 px-4 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">Original base price (excl. GST)</dt>
                <dd className="font-medium text-slate-900 tabular-nums">{inr(sub.originalBaseAmount)}</dd>
              </div>
              {Number(sub.discountAmount || 0) > 0 && (
                <div className="flex justify-between py-2.5 gap-4">
                  <dt className="text-slate-600">
                    Discount{sub.discountReason ? ` (${sub.discountReason})` : ''}
                  </dt>
                  <dd className="font-medium text-emerald-700 tabular-nums whitespace-nowrap">
                    −{inr(sub.discountAmount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">Taxable amount (before GST)</dt>
                <dd className="font-medium text-slate-900 tabular-nums">{inr(sub.salePriceBeforeGst)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">
                  GST {sub.gstApplicable ? `(${sub.gstPercent}%)` : '(Not applicable)'}
                </dt>
                <dd className="font-medium text-slate-900 tabular-nums">{inr(sub.gstAmount)}</dd>
              </div>
              <div className="flex justify-between py-3 text-sm font-semibold text-slate-900">
                <dt>Total (incl. GST)</dt>
                <dd className="tabular-nums">{inr(sub.finalAmountInclGst)}</dd>
              </div>
            </dl>
          </div>

          {/* Payment Attempts */}
          <div>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Payment Attempts ({sub.payments?.length || 0})
            </h3>
            <div className="rounded-lg border border-slate-200 overflow-x-auto">
              <PaymentsTable payments={sub.payments || []} copiedKey={copiedKey} onCopy={onCopy} />
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 border-t border-slate-200 bg-slate-50 px-4 sm:px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          {canPay && (
            <button
              type="button"
              disabled={paying || !sub.onlinePaymentEnabled}
              onClick={onPay}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 sm:py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Lock size={13} />
              {paying ? 'Preparing…' : `Pay ${inr(sub.finalAmountInclGst)}`}
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
