import React, { useEffect, useState, useCallback, useRef } from 'react'
import { toast } from 'react-hot-toast'
import dayjs from 'dayjs'
import {
  CreditCard,
  Plus,
  Search,
  Download,
  RefreshCw,
  Edit3,
  Eye,
  XCircle,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  Receipt,
  ShieldCheck,
  X,
  ChevronDown,
  Check,
  FileSpreadsheet,
} from 'lucide-react'
import { downloadStyledExcel, parseCsvText } from '../utils/xlsxExport'
import SEO from '../components/SEO'
import {
  getAdminSubscriptionSummary,
  getAdminSubscriptionPlans,
  createAdminSubscriptionPlan,
  updateAdminSubscriptionPlan,
  toggleAdminSubscriptionPlanStatus,
  getAdminSubscriptions,
  getAdminSubscriptionById,
  updateAdminPgSubscription,
  cancelAdminPgSubscription,
  getAdminSubscriptionPayments,
  exportAdminSubscriptionsCsv,
  previewSubscriptionPricing,
} from '../api/subscriptions'

const inr = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const SUB_BADGE = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING_PAYMENT: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_APPROVAL: 'bg-slate-100 text-slate-600 border-slate-200',
  EXPIRED: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
}

const PAY_BADGE = {
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  REFUNDED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
}

const SUB_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses', dot: 'bg-slate-400' },
  { value: 'PENDING_PAYMENT', label: 'Pending Payment', dot: 'bg-amber-500' },
  { value: 'ACTIVE', label: 'Active', dot: 'bg-emerald-500' },
  { value: 'EXPIRED', label: 'Expired', dot: 'bg-rose-500' },
  { value: 'CANCELLED', label: 'Cancelled', dot: 'bg-slate-400' },
]

const PAY_STATUS_OPTIONS = [
  { value: '', label: 'All Payment Statuses', dot: 'bg-slate-400' },
  { value: 'SUCCESS', label: 'Success', dot: 'bg-emerald-500' },
  { value: 'PENDING', label: 'Pending', dot: 'bg-amber-500' },
  { value: 'FAILED', label: 'Failed', dot: 'bg-rose-500' },
  { value: 'CANCELLED', label: 'Cancelled', dot: 'bg-slate-400' },
  { value: 'REFUNDED', label: 'Refunded', dot: 'bg-indigo-500' },
]

const PRICING_TYPE_OPTIONS = [
  { value: 'STANDARD', label: 'Standard Pricing' },
  { value: 'DISCOUNT_AMOUNT', label: 'Discount Amount (before GST)' },
  { value: 'CUSTOM_BASE_PRICE', label: 'Custom Base Price (before GST)' },
]

function AdminSelect({ value, options, onChange, ariaLabel, className = '', align = 'right' }) {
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

  const selected = options.find((o) => o.value === value) || options[0]

  return (
    <div ref={ref} className={`relative ${open ? 'z-40' : 'z-10'} ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`w-full min-h-[38px] sm:min-h-[36px] flex items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer ${
          open
            ? 'border-indigo-500 ring-2 ring-indigo-500/20 text-slate-900'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected?.dot && <span className={`h-2 w-2 rounded-full shrink-0 ${selected.dot}`} />}
          <span className="truncate">{selected?.label || 'Select'}</span>
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-slate-400 transition-transform duration-150 ${open ? 'rotate-180 text-indigo-600' : ''}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute ${align === 'left' ? 'left-0 right-0' : 'left-0 right-0 sm:left-auto sm:right-0 sm:min-w-[210px]'} top-full mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10 ring-1 ring-slate-900/5 max-h-60 overflow-y-auto`}
        >
          {options.map((opt) => {
            const active = opt.value === value
            return (
              <li key={opt.value || '__all__'} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`w-full min-h-[36px] sm:min-h-[34px] flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-50 font-semibold text-indigo-700'
                      : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {opt.dot && <span className={`h-2 w-2 rounded-full shrink-0 ${opt.dot}`} />}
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

export default function AdminSubscriptions() {
  const [tab, setTab] = useState('SUBSCRIPTIONS')
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState(null)
  const [plans, setPlans] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [payments, setPayments] = useState([])

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [expiringSoonOnly, setExpiringSoonOnly] = useState(false)
  const [paySearch, setPaySearch] = useState('')
  const [payStatusFilter, setPayStatusFilter] = useState('')

  // Modals / Drawer
  const [detailSub, setDetailSub] = useState(null)
  const [planModal, setPlanModal] = useState(null) // { mode: 'create'|'edit', data }
  const [editSubModal, setEditSubModal] = useState(null)
  const [cancelModal, setCancelModal] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [saving, setSaving] = useState(false)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [sumRes, planRes, subRes, payRes] = await Promise.all([
        getAdminSubscriptionSummary(),
        getAdminSubscriptionPlans(false),
        getAdminSubscriptions({
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          expiringSoonOnly: expiringSoonOnly || undefined,
          size: 50,
        }),
        getAdminSubscriptionPayments({
          search: paySearch.trim() || undefined,
          status: payStatusFilter || undefined,
          size: 50,
        }),
      ])
      setSummary(sumRes.data?.data || null)
      setPlans(planRes.data?.data || [])
      setSubscriptions(subRes.data?.data?.content || [])
      setPayments(payRes.data?.data?.content || [])
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to load subscription data')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, expiringSoonOnly, paySearch, payStatusFilter])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  async function openDetail(id) {
    try {
      const res = await getAdminSubscriptionById(id)
      setDetailSub(res.data?.data || null)
    } catch {
      toast.error('Failed to load subscription details')
    }
  }

  async function handleExport() {
    try {
      const res = await exportAdminSubscriptionsCsv()
      const csvText = res.data instanceof Blob ? await res.data.text() : String(res.data || '')
      const parsed = parseCsvText(csvText)
      const dataRows = parsed.slice(1)
      if (dataRows.length === 0) {
        toast.error('No subscription records to export')
        return
      }

      const fmtDate = (val) => {
        if (!val) return '—'
        const d = dayjs(val)
        return d.isValid() ? d.format('DD MMM YYYY') : val
      }

      const rows = dataRows.map((cols) => {
        const statusRaw = String(cols[11] || '').toUpperCase().trim()
        return {
          invoice: cols[0] || '—',
          pgName: cols[1] || '—',
          ownerName: cols[2] || '—',
          plan: cols[3] || '—',
          pricingMode: (cols[4] || '—').replace(/_/g, ' '),
          baseAmount: Number(cols[5]) || 0,
          discount: Number(cols[6]) || 0,
          salePrice: Number(cols[7]) || 0,
          gstPercent: Number(cols[8]) || 0,
          gstAmount: Number(cols[9]) || 0,
          finalAmount: Number(cols[10]) || 0,
          status: statusRaw.replace(/_/g, ' ') || '—',
          _rawStatus: statusRaw,
          startDate: fmtDate(cols[12]),
          endDate: fmtDate(cols[13]),
          approvedBy: cols[14] || '—',
          approvedAt: fmtDate(cols[15]),
        }
      })

      downloadStyledExcel({
        filename: `ManageMyPG_Subscriptions_${dayjs().format('YYYYMMDD')}.xlsx`,
        sheetName: 'Subscriptions',
        title: 'ManageMyPG — PG Subscriptions Report',
        subtitle: `Total Subscriptions: ${rows.length}  |  Generated: ${dayjs().format('DD MMM YYYY, hh:mm A')}`,
        totalLabel: `Total (${rows.length} ${rows.length === 1 ? 'Subscription' : 'Subscriptions'})`,
        columns: [
          { key: 'invoice', label: 'Invoice', type: 'bold', minWidth: 18, maxWidth: 24 },
          { key: 'pgName', label: 'PG Name', type: 'bold', minWidth: 18, maxWidth: 30 },
          { key: 'ownerName', label: 'Owner Name', type: 'text', minWidth: 16, maxWidth: 28 },
          { key: 'plan', label: 'Plan', type: 'text', minWidth: 14, maxWidth: 22 },
          { key: 'pricingMode', label: 'Pricing Mode', type: 'center', minWidth: 15, maxWidth: 20 },
          { key: 'baseAmount', label: 'Base (excl GST)', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 17, maxWidth: 22 },
          { key: 'discount', label: 'Discount', type: 'currency', sumTotal: true, totalTone: 'amber', minWidth: 14, maxWidth: 20 },
          { key: 'salePrice', label: 'Sale (excl GST)', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 17, maxWidth: 22 },
          { key: 'gstPercent', label: 'GST %', type: 'percent', minWidth: 10, maxWidth: 12 },
          { key: 'gstAmount', label: 'GST Amount', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 14, maxWidth: 20 },
          { key: 'finalAmount', label: 'Total (incl GST)', type: 'currency', sumTotal: true, totalTone: 'emerald', minWidth: 18, maxWidth: 24 },
          { key: 'status', label: 'Status', type: 'status', minWidth: 17, maxWidth: 22 },
          { key: 'startDate', label: 'Start Date', type: 'center', minWidth: 14, maxWidth: 18 },
          { key: 'endDate', label: 'End Date', type: 'center', minWidth: 14, maxWidth: 18 },
          { key: 'approvedBy', label: 'Approved By', type: 'text', minWidth: 18, maxWidth: 30 },
          { key: 'approvedAt', label: 'Approved At', type: 'center', minWidth: 14, maxWidth: 18 },
        ],
        rows,
      })
      toast.success('Subscriptions exported as Excel (.xlsx)')
    } catch {
      toast.error('Failed to export Excel report')
    }
  }

  async function handleSavePlan(form) {
    setSaving(true)
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description || '',
        durationMonths: Number(form.durationMonths),
        basePrice: Number(form.basePrice),
        gstApplicable: Boolean(form.gstApplicable),
        gstPercent: form.gstApplicable ? Number(form.gstPercent) : 0,
        sacCode: form.sacCode || '',
        active: Boolean(form.active),
      }
      if (planModal.mode === 'edit') {
        await updateAdminSubscriptionPlan(planModal.data.id, payload)
        toast.success('Subscription plan updated')
      } else {
        await createAdminSubscriptionPlan(payload)
        toast.success('Subscription plan created')
      }
      setPlanModal(null)
      loadAll()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to save plan')
    } finally {
      setSaving(false)
    }
  }

  async function handleTogglePlan(plan) {
    try {
      await toggleAdminSubscriptionPlanStatus(plan.id, !plan.active)
      toast.success(`Plan ${plan.active ? 'disabled' : 'enabled'}`)
      loadAll()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to update plan status')
    }
  }

  async function handleUpdateSubPricing(form) {
    setSaving(true)
    try {
      await updateAdminPgSubscription(editSubModal.id, {
        pgId: editSubModal.pgId,
        planId: form.planId,
        pricingType: form.pricingType,
        discountAmount: form.pricingType === 'DISCOUNT_AMOUNT' ? Number(form.discountAmount || 0) : null,
        customBaseAmount: form.pricingType === 'CUSTOM_BASE_PRICE' ? Number(form.customBaseAmount || 0) : null,
        discountReason: form.pricingType !== 'STANDARD' ? form.discountReason : null,
        ownerGstin: form.ownerGstin || null,
        notes: form.notes || null,
      })
      toast.success('Subscription pricing updated')
      setEditSubModal(null)
      loadAll()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to update pricing')
    } finally {
      setSaving(false)
    }
  }

  async function handleCancelSub() {
    if (!cancelReason.trim()) return
    setSaving(true)
    try {
      await cancelAdminPgSubscription(cancelModal.id, cancelReason.trim())
      toast.success('Subscription cancelled')
      setCancelModal(null)
      setCancelReason('')
      loadAll()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to cancel subscription')
    } finally {
      setSaving(false)
    }
  }

  const activePlans = plans.filter((p) => p.active)

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO title="Subscriptions | Admin" description="Manage PG subscription plans, negotiated pricing, GST, and payment history." />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 flex items-center gap-1.5">
              <ShieldCheck size={14} /> Platform Billing Control
            </p>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">PG Subscriptions</h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {summary && (
              <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                summary.razorpayEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                Gateway: {summary.razorpayEnabled ? `Enabled (${summary.razorpayKeyMode})` : `Disabled (${summary.razorpayKeyMode})`}
              </span>
            )}
            <button
              onClick={loadAll}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              onClick={handleExport}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-indigo-600 flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet size={14} /> Export Excel
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <KpiCard label="Active" value={summary.activeSubscriptions} icon={CheckCircle2} tone="emerald" />
            <KpiCard label="Pending Payment" value={summary.pendingPaymentSubscriptions} sub={inr(summary.pendingReceivables)} icon={Clock} tone="amber" />
            <KpiCard label="Revenue (incl. GST)" value={inr(summary.totalRevenueCollected)} sub={`GST: ${inr(summary.totalGstCollected)}`} icon={CreditCard} tone="indigo" />
            <KpiCard
              label="Expiring (30d) / Alerts"
              value={summary.expiringSoonSubscriptions}
              sub={summary.duplicatePaymentsNeedingRefund > 0 ? `${summary.duplicatePaymentsNeedingRefund} duplicate refund!` : `Failed: ${summary.failedPayments}`}
              icon={AlertTriangle}
              tone={summary.duplicatePaymentsNeedingRefund > 0 ? 'rose' : 'slate'}
            />
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200">
          {[
            { id: 'SUBSCRIPTIONS', label: `Subscriptions (${subscriptions.length})`, icon: CreditCard },
            { id: 'PLANS', label: `Plans (${plans.length})`, icon: Layers },
            { id: 'PAYMENTS', label: `Payment History (${payments.length})`, icon: Receipt },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <t.icon size={15} /> {t.label}
            </button>
          ))}
        </div>

        {/* SUBSCRIPTIONS TAB */}
        {tab === 'SUBSCRIPTIONS' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[220px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search PG, owner, invoice #, plan..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-indigo-500"
                />
              </div>
              <AdminSelect
                value={statusFilter}
                options={SUB_STATUS_OPTIONS}
                onChange={setStatusFilter}
                ariaLabel="Filter subscriptions by status"
                className="w-full sm:w-48 shrink-0"
              />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={expiringSoonOnly}
                  onChange={(e) => setExpiringSoonOnly(e.target.checked)}
                />
                Expiring in 30d
              </label>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">PG & Owner</th>
                    <th className="px-4 py-3">Plan & Term</th>
                    <th className="px-4 py-3">Pricing (before GST)</th>
                    <th className="px-4 py-3">GST / Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Approved</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptions.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">No subscriptions found. Assign a plan while approving a PG in All Owners.</td></tr>
                  ) : subscriptions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{s.pgName}</p>
                        <p className="text-[11px] text-slate-500">{s.ownerName}</p>
                        {s.invoiceNumber && <p className="text-[10px] font-mono text-indigo-600">{s.invoiceNumber}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{s.planName} ({s.durationMonths}m)</p>
                        {s.startDate && s.endDate ? (
                          <p className="text-[11px] text-slate-500">{dayjs(s.startDate).format('DD MMM YY')} – {dayjs(s.endDate).format('DD MMM YY')}</p>
                        ) : (
                          <p className="text-[11px] text-slate-400">Starts on payment</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-700">Base: {inr(s.originalBaseAmount)}</p>
                        {Number(s.discountAmount) > 0 && <p className="text-[11px] text-emerald-600">Disc: −{inr(s.discountAmount)}</p>}
                        <p className="font-semibold text-slate-900">Sale: {inr(s.salePriceBeforeGst)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[11px] text-slate-500">GST {s.gstPercent}%: {inr(s.gstAmount)}</p>
                        <p className="font-black text-slate-900">{inr(s.finalAmountInclGst)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${SUB_BADGE[s.effectiveStatus] || SUB_BADGE.PENDING_APPROVAL}`}>
                          {s.effectiveStatus?.replace('_', ' ')}
                        </span>
                        {s.pricingLocked && <p className="text-[9px] text-slate-400 mt-1">Snapshot locked</p>}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">
                        <p>{s.approvedByEmail || '—'}</p>
                        <p>{s.approvedAt ? dayjs(s.approvedAt).format('DD MMM YY HH:mm') : ''}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => openDetail(s.id)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 cursor-pointer" title="View details & audit">
                            <Eye size={14} />
                          </button>
                          {!s.pricingLocked && s.subscriptionStatus === 'PENDING_PAYMENT' && (
                            <button onClick={() => setEditSubModal(s)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 text-slate-600 hover:text-amber-600 cursor-pointer" title="Edit unpaid pricing">
                              <Edit3 size={14} />
                            </button>
                          )}
                          {s.subscriptionStatus !== 'CANCELLED' && (
                            <button onClick={() => setCancelModal(s)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-600 hover:text-rose-600 cursor-pointer" title="Cancel subscription">
                              <XCircle size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PLANS TAB */}
        {tab === 'PLANS' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => setPlanModal({
                  mode: 'create',
                  data: { code: '', name: '', description: '', durationMonths: 1, basePrice: 1500, gstApplicable: false, gstPercent: 0, sacCode: '', active: true },
                })}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} /> Add Plan
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600">{p.code}</p>
                      <h3 className="text-base font-black text-slate-900">{p.name}</h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${p.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                      {p.active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{p.description || `${p.durationMonths} month term`}</p>
                  <div className="bg-slate-50 rounded-xl p-3 space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">Base (excl. GST)</span><span className="font-bold">{inr(p.basePrice)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">GST ({p.gstApplicable ? `${p.gstPercent}%` : 'N/A'})</span><span>{inr(p.gstAmount)}</span></div>
                    <div className="flex justify-between pt-1 border-t border-slate-200 font-black text-slate-900"><span>Total Payable</span><span>{inr(p.totalAmountInclGst)}</span></div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button onClick={() => setPlanModal({ mode: 'edit', data: p })} className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold hover:bg-slate-50 cursor-pointer">Edit</button>
                    <button onClick={() => handleTogglePlan(p)} className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold hover:bg-slate-50 cursor-pointer">{p.active ? 'Disable' : 'Enable'}</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PAYMENTS TAB */}
        {tab === 'PAYMENTS' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[220px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={paySearch}
                  onChange={(e) => setPaySearch(e.target.value)}
                  placeholder="Search order ID, payment ID, PG, owner..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-indigo-500"
                />
              </div>
              <AdminSelect
                value={payStatusFilter}
                options={PAY_STATUS_OPTIONS}
                onChange={setPayStatusFilter}
                ariaLabel="Filter payments by status"
                className="w-full sm:w-52 shrink-0"
              />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">PG & Owner</th>
                    <th className="px-4 py-3">Order / Payment ID</th>
                    <th className="px-4 py-3">Amount (incl. GST)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Notes / Failure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400 font-semibold">No subscription payment attempts recorded yet.</td></tr>
                  ) : payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-[11px] text-slate-600">{dayjs(p.paidAt || p.createdAt).format('DD MMM YY HH:mm')}</td>
                      <td className="px-4 py-3"><p className="font-bold text-slate-900">{p.pgName}</p><p className="text-[11px] text-slate-500">{p.ownerName}</p></td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-700"><p>{p.razorpayOrderId || '—'}</p><p className="text-indigo-600">{p.razorpayPaymentId || ''}</p></td>
                      <td className="px-4 py-3"><p className="font-black text-slate-900">{inr(p.finalAmount)}</p><p className="text-[10px] text-slate-500">Base {inr(p.taxableAmount)} + GST {inr(p.gstAmount)}</p></td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${PAY_BADGE[p.paymentStatus] || PAY_BADGE.PENDING}`}>{p.paymentStatus}</span>
                        {p.duplicateNeedsRefund && <p className="text-[10px] font-black text-rose-600 mt-1">DUPLICATE — REFUND</p>}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-500 max-w-[240px]">{p.failureReason || p.rawStatusNote || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* PLAN MODAL */}
      {planModal && <PlanModal mode={planModal.mode} initial={planModal.data} saving={saving} onClose={() => setPlanModal(null)} onSave={handleSavePlan} />}

      {/* EDIT SUB PRICING MODAL */}
      {editSubModal && (
        <EditSubPricingModal sub={editSubModal} plans={activePlans} saving={saving} onClose={() => setEditSubModal(null)} onSave={handleUpdateSubPricing} />
      )}

      {/* CANCEL MODAL */}
      {cancelModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 flex items-center justify-center p-4" onClick={() => setCancelModal(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-black text-slate-900">Cancel Subscription — {cancelModal.pgName}</h3>
            <p className="text-xs text-slate-500">Payment history and audit records are preserved permanently.</p>
            <textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} rows={3} placeholder="Cancellation reason (required)..." className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-rose-500" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setCancelModal(null)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">Close</button>
              <button disabled={!cancelReason.trim() || saving} onClick={handleCancelSub} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">Confirm Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL & AUDIT DRAWER */}
      {detailSub && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 flex justify-end" onClick={() => setDetailSub(null)}>
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 space-y-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600">{detailSub.invoiceNumber || 'Unpaid Term'}</p>
                <h3 className="text-lg font-black text-slate-900">{detailSub.pgName}</h3>
                <p className="text-xs text-slate-500">{detailSub.ownerName} • {detailSub.ownerEmail}</p>
              </div>
              <button onClick={() => setDetailSub(null)} className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 space-y-1.5 text-xs">
              <div className="flex justify-between"><span>Plan</span><span className="font-bold">{detailSub.planName} ({detailSub.durationMonths}m)</span></div>
              <div className="flex justify-between"><span>Pricing Mode</span><span className="font-bold">{detailSub.pricingType}</span></div>
              <div className="flex justify-between"><span>Original Base (excl. GST)</span><span>{inr(detailSub.originalBaseAmount)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span className="text-emerald-600">−{inr(detailSub.discountAmount)}</span></div>
              <div className="flex justify-between font-semibold"><span>Amount before GST</span><span>{inr(detailSub.salePriceBeforeGst)}</span></div>
              <div className="flex justify-between"><span>GST ({detailSub.gstPercent}%)</span><span>{inr(detailSub.gstAmount)}</span></div>
              <div className="flex justify-between pt-2 border-t font-black text-slate-900"><span>Total Payable (incl. GST)</span><span>{inr(detailSub.finalAmountInclGst)}</span></div>
              {detailSub.discountReason && <p className="text-[11px] text-slate-500 pt-1">Reason: {detailSub.discountReason}</p>}
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">Payment Attempts ({detailSub.payments?.length || 0})</h4>
              <div className="space-y-2">
                {(detailSub.payments || []).length === 0 ? <p className="text-xs text-slate-400">No payment attempts yet.</p> : detailSub.payments.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3 text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${PAY_BADGE[p.paymentStatus]}`}>{p.paymentStatus}</span>
                      <span className="font-bold">{inr(p.finalAmount)}</span>
                    </div>
                    <p className="font-mono text-[10px] text-slate-600">Order: {p.razorpayOrderId || '—'}</p>
                    {p.razorpayPaymentId && <p className="font-mono text-[10px] text-indigo-600">Payment: {p.razorpayPaymentId}</p>}
                    {p.duplicateNeedsRefund && <p className="text-[10px] font-black text-rose-600">DUPLICATE CAPTURE — REFUND NEEDED</p>}
                    {p.failureReason && <p className="text-[11px] text-rose-500">{p.failureReason}</p>}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">Audit Log ({detailSub.auditLogs?.length || 0})</h4>
              <div className="space-y-2">
                {(detailSub.auditLogs || []).map((a) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] space-y-0.5">
                    <div className="flex justify-between font-bold text-slate-800"><span>{a.action}</span><span className="text-slate-400">{dayjs(a.changedAt).format('DD MMM YY HH:mm')}</span></div>
                    <p className="text-slate-500">By: {a.changedBy || 'SYSTEM'}</p>
                    {a.reason && <p className="text-slate-600">Note: {a.reason}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function KpiCard({ label, value, sub, icon: Icon, tone }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  }
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start gap-3">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${tones[tone] || tones.slate}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-lg font-black text-slate-900 truncate">{value}</p>
        {sub && <p className="text-[10px] font-semibold text-slate-500 truncate">{sub}</p>}
      </div>
    </div>
  )
}

function PlanModal({ mode, initial, saving, onClose, onSave }) {
  const [form, setForm] = useState({ ...initial })
  const preview = previewSubscriptionPricing({
    basePrice: form.basePrice,
    pricingType: 'STANDARD',
    gstApplicable: form.gstApplicable,
    gstPercent: form.gstPercent,
  })
  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-black text-slate-900">{mode === 'edit' ? 'Edit Plan' : 'Create Plan'}</h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="Code (e.g. MONTHLY)" className="rounded-xl border p-2.5 font-semibold" />
          <input value={form.durationMonths} type="number" min={1} max={60} onChange={(e) => setForm({ ...form, durationMonths: e.target.value })} placeholder="Months" className="rounded-xl border p-2.5 font-semibold" />
        </div>
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Plan Name" className="w-full rounded-xl border p-2.5 text-xs font-semibold" />
        <input value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full rounded-xl border p-2.5 text-xs" />
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span className="font-bold text-slate-600">Base Price (before GST)</span><input type="number" min={0} step="0.01" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} className="w-full rounded-xl border p-2.5 font-semibold" /></label>
          <label className="space-y-1"><span className="font-bold text-slate-600">GST %</span><input type="number" min={0} max={100} step="0.01" disabled={!form.gstApplicable} value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: e.target.value })} className="w-full rounded-xl border p-2.5 font-semibold disabled:bg-slate-100" /></label>
        </div>
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={form.gstApplicable} onChange={(e) => setForm({ ...form, gstApplicable: e.target.checked })} /> GST Applicable</label>
          <input value={form.sacCode || ''} onChange={(e) => setForm({ ...form, sacCode: e.target.value })} placeholder="SAC Code" className="w-28 rounded-xl border p-2 text-xs" />
        </div>
        <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1">
          <div className="flex justify-between"><span>Amount before GST</span><span>{inr(preview.salePrice)}</span></div>
          <div className="flex justify-between"><span>GST ({preview.gstPercent}%)</span><span>{inr(preview.gstAmount)}</span></div>
          <div className="flex justify-between font-black"><span>Total Payable (incl. GST)</span><span>{inr(preview.finalAmount)}</span></div>
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">Cancel</button>
          <button disabled={saving || !form.code || !form.name} onClick={() => onSave(form)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">Save Plan</button>
        </div>
      </div>
    </div>
  )
}

function EditSubPricingModal({ sub, plans, saving, onClose, onSave }) {
  const [form, setForm] = useState({
    planId: sub.planId || (plans[0]?.id || ''),
    pricingType: sub.pricingType || 'STANDARD',
    discountAmount: sub.discountAmount || 0,
    customBaseAmount: sub.salePriceBeforeGst || 0,
    discountReason: sub.discountReason || '',
    ownerGstin: sub.ownerGstin || '',
    notes: sub.notes || '',
  })
  const selectedPlan = plans.find((p) => p.id === form.planId)
  const preview = previewSubscriptionPricing({
    basePrice: selectedPlan?.basePrice ?? sub.originalBaseAmount,
    pricingType: form.pricingType,
    discountAmount: form.discountAmount,
    customBaseAmount: form.customBaseAmount,
    gstApplicable: selectedPlan?.gstApplicable ?? sub.gstApplicable,
    gstPercent: selectedPlan?.gstPercent ?? sub.gstPercent,
  })
  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-black text-slate-900">Edit Unpaid Pricing — {sub.pgName}</h3>
        <AdminSelect
          value={form.planId}
          options={plans.map((p) => ({ value: p.id, label: `${p.name} — ${inr(p.basePrice)} + GST` }))}
          onChange={(val) => setForm({ ...form, planId: val })}
          ariaLabel="Select subscription plan"
          align="left"
          className="w-full"
        />
        <AdminSelect
          value={form.pricingType}
          options={PRICING_TYPE_OPTIONS}
          onChange={(val) => setForm({ ...form, pricingType: val })}
          ariaLabel="Select pricing type"
          align="left"
          className="w-full"
        />
        {form.pricingType === 'DISCOUNT_AMOUNT' && (
          <input type="number" min={0} step="0.01" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} placeholder="Discount Amount (before GST)" className="w-full rounded-xl border p-2.5 text-xs font-semibold" />
        )}
        {form.pricingType === 'CUSTOM_BASE_PRICE' && (
          <input type="number" min={0} step="0.01" value={form.customBaseAmount} onChange={(e) => setForm({ ...form, customBaseAmount: e.target.value })} placeholder="Custom Base Price (before GST)" className="w-full rounded-xl border p-2.5 text-xs font-semibold" />
        )}
        {form.pricingType !== 'STANDARD' && (
          <input value={form.discountReason} onChange={(e) => setForm({ ...form, discountReason: e.target.value })} placeholder="Reason for discount/custom price (required)" className="w-full rounded-xl border p-2.5 text-xs font-semibold" />
        )}
        <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1">
          <div className="flex justify-between"><span>Base (excl. GST)</span><span>{inr(preview.base)}</span></div>
          <div className="flex justify-between"><span>Discount</span><span className="text-emerald-600">−{inr(preview.discount)}</span></div>
          <div className="flex justify-between font-semibold"><span>Amount before GST</span><span>{inr(preview.salePrice)}</span></div>
          <div className="flex justify-between"><span>GST ({preview.gstPercent}%)</span><span>{inr(preview.gstAmount)}</span></div>
          <div className="flex justify-between font-black"><span>Total Payable (incl. GST)</span><span>{inr(preview.finalAmount)}</span></div>
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">Cancel</button>
          <button disabled={saving || (form.pricingType !== 'STANDARD' && !form.discountReason.trim())} onClick={() => onSave(form)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">Save Pricing</button>
        </div>
      </div>
    </div>
  )
}
