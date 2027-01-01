import React, { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAppScope } from '../context/AppScopeContext'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import PageHeader from '../components/PageHeader'
import AuthImage from '../components/AuthImage'
import SEO from '../components/SEO'
import {
  markRentAsPaid,
  updateVacatingDate,
  extendShortTermStay,
  getBedDetails,
  getAllTenants,
  getUnassignedTenants,
  assignTenantToBed,
  getPgDetailsById,
  getOwnerProfile
} from '../api/ownerAuth'
import {
  fmt,
  fmtShort,
  hasVacated
} from "../components/utills/dateUtils"
import {
  buildBillingPeriods,
  dueStatus
} from "../components/utills/billingUtils"
import { numberToWords } from '../components/utills/numberUtils'
import { formatRoomName } from '../components/utills/stringUtils'
import PageLoader from '../components/PageLoader'
import { printRentReceipt } from '../components/PrintRentReceipt'
import QuickAssignModal from '../components/models/QuickAssignModal'
import TenantModal from '../components/models/TenantModal'
import PaymentModal from '../components/models/PaymentModal'
import HistoryDetailsModal from '../components/models/HistoryDetailsModal'
import ConfirmModal from '../components/models/ConfirmModal'
import VacateTenantModal from '../components/models/VacateTenantModal'
import {
  User,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  History,
  ArrowLeft,
  Download,
  Printer,
  ChevronRight,
  TrendingUp,
  Percent,
  Bed as BedIcon,
  ShieldCheck,
  Building2,
  MapPin,
  Clock,
  Briefcase,
  AlertCircle,
  IndianRupee,
  Plus,
  Loader2,
  CheckCircle2,
  ArrowUpRight,
  RefreshCcw,
  FileSpreadsheet
} from 'lucide-react'
import { downloadStyledExcel } from '../utils/xlsxExport'

/* -------------------------------------------------- */
/* Helpers                                            */
/* -------------------------------------------------- */

function normalizeBed(data) {
  if (!data) return null
  const tenant = data.tenantDetails
  return {
    ...data,
    deleted: Boolean(data.isDeleted || data.deleted),
    occupied: Boolean(data.occupied),
    tenantDetails: tenant
      ? {
          ...tenant,
          start: tenant.dateOfJoining,
          end: tenant.dateOfVacate,
          mobileNumber: tenant.mobileNumber,
          company: tenant.workCompany,
        }
      : null,
    bedHistory: Array.isArray(data.bedHistory)
      ? data.bedHistory.map(h => ({
          ...h,
          tenantName: h.tenantName || h.tenant?.name || h.name,
          start: h.startDate,
          end: h.endDate,
        }))
      : [],
  }
}

function buildPaymentsFromRentResponse(rentResponse = []) {
  const map = {}
  rentResponse.forEach(r => {
    const key = dayjs(r.rentMonth + '-01').format('YYYY-MM')
    const rentAmt = Number(r.rentAmount ?? 0)
    const refDiscount = Number(r.referralDiscountAmount ?? 0)
    const netPayable = r.netPayableAmount != null ? Number(r.netPayableAmount) : Math.max(0, rentAmt - refDiscount)
    const paidAmt = Number(r.paidAmount ?? 0)
    map[key] = {
      key,
      paymentId: r.id,
      amountPaid: r.paidAmount,
      pending: r.pending != null ? Number(r.pending) : Math.max(0, netPayable - paidAmt),
      rent: r.rentAmount,
      referralDiscountAmount: refDiscount,
      referralCode: r.referralCode || '',
      netPayableAmount: netPayable,
      appliedReferrals: Array.isArray(r.appliedReferrals) ? r.appliedReferrals : [],
      remarks: r.remarks || '',
      dueDate: r.dueDate,
      modeOfPayment: r.modeOfPayment,
      paidAt: r.paidDate,
      status: r.status,
      receiptDownloadable: Boolean(r.receiptDownloadable),
      historicalRecord: Boolean(r.historicalRecord),
      receipts: Array.isArray(r.receipts) ? r.receipts : [],
    }
  })
  return map
}

function TopStat({ label, value, icon: Icon, colorClass = 'text-[#1d7af2]', bgClass = 'bg-[#eaf3ff]', borderClass = 'border-[#cce1fb]', isAccent = false }) {
  if (isAccent) {
    colorClass = 'text-white'
    bgClass = 'bg-[#1d7af2]'
    borderClass = 'border-[#1d7af2]'
  }
  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 transition-all shadow-xs min-w-0">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${bgClass} ${colorClass} ${borderClass}`}>
        <Icon size={18} strokeWidth={2.2} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-black text-slate-400 tracking-wider leading-none mb-1.5 truncate">{label}</p>
        <p className="text-sm sm:text-base font-black text-slate-900 truncate leading-none">{value}</p>
      </div>
    </div>
  )
}

function InfoRow({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100/80 last:border-0">
      <div className="flex items-center gap-2 text-slate-400">
        {Icon && <Icon size={14} />}
        <span className="text-[9px] font-black tracking-normal">{label}</span>
      </div>
      <div className="text-xs font-black text-slate-900 truncate ml-3">
        {value || '—'}
      </div>
    </div>
  )
}

export default function BedDetail() {
  const { bedId: routeBedId } = useParams()
  const { activeBedId } = useAppScope()
  const bedId = routeBedId || activeBedId
  const navigate = useNavigate()
  const [printedSlips, setPrintedSlips] = useState({})
  const [bed, setBed] = useState(null)
  const [loading, setLoading] = useState(true)
  const [vacateModalOpen, setVacateModalOpen] = useState(false)
  const [payments, setPayments] = useState({})
  const [tenants, setTenants] = useState([])
  const [selectedTenant, setSelectedTenant] = useState(null)
  const [quickAssignOpen, setQuickAssignOpen] = useState(false)
  const [tenantModalOpen, setTenantModalOpen] = useState(false)
  const [activePeriod, setActivePeriod] = useState(null)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [historyItem, setHistoryItem] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [extendingStay, setExtendingStay] = useState(false)

  const handleExtendStay = async (extraDays) => {
    const targetTenantId = current?.id || current?.tenantId
    if (!targetTenantId || extendingStay) return
    setExtendingStay(true)
    try {
      await extendShortTermStay(targetTenantId, { extraDays })
      toast.success(`Stay extended by ${extraDays} day${extraDays > 1 ? 's' : ''}!`)
      await fetchBed(true)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to extend stay')
    } finally {
      setExtendingStay(false)
    }
  }

  const fetchBed = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const data = await getBedDetails(bedId)
      const normalized = normalizeBed(data)

      let pgInfo = null
      let ownerInfo = null
      if (normalized?.pgId) {
        try {
          const [pgRes, ownerRes] = await Promise.all([
            getPgDetailsById(normalized.pgId).catch(() => null),
            getOwnerProfile().catch(() => null)
          ])
          pgInfo = pgRes
          ownerInfo = ownerRes
        } catch (e) {
          console.error(e)
        }
      }

      const mergedBed = {
        ...normalized,
        pgName: pgInfo?.pgName || pgInfo?.name || normalized?.pgName || localStorage.getItem('selectedPgName') || localStorage.getItem('businessName') || 'Manage My PG',
        pgAddress: pgInfo?.address || pgInfo?.fullAddress || normalized?.pgAddress || localStorage.getItem('pgAddress') || '',
        pgPhone: pgInfo?.phone || pgInfo?.mobile || normalized?.pgPhone || '',
        ownerName: ownerInfo?.fullName || ownerInfo?.businessName || pgInfo?.ownerName || normalized?.ownerName || localStorage.getItem('fullName') || 'Property Owner'
      }

      setBed(mergedBed)
      if (mergedBed?.tenantDetails?.rentResponse) {
        setPayments(
          buildPaymentsFromRentResponse(mergedBed.tenantDetails.rentResponse)
        )
      }
    } catch (e) {
      toast.error('Failed to load bed details')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    if (!bedId) {
      navigate('/my-pgs', { replace: true })
      return
    }
    fetchBed()
  }, [bedId, navigate])

  useEffect(() => {
    if (!bed?.pgId || !quickAssignOpen) return
    getUnassignedTenants(bed.pgId).then(setTenants).catch(() => setTenants([]))
  }, [bed?.pgId, quickAssignOpen])

  const current = bed?.occupied ? bed.tenantDetails : null
  const isVacated = hasVacated(current?.end)
  const defaultRent = current?.monthlyRent
  const firstAdvance = current?.rentResponse?.[0]?.advance ?? null

  const isShortTermStay =
    current?.joiningType === 'DAILY' || current?.joiningType === 'WEEKLY'

  const periods = useMemo(() => {
    if (!current?.start) return []
    const endDate =
      current.end ??
      (isShortTermStay ? dayjs().endOf('month').toISOString() : undefined)
    return buildBillingPeriods(current.start, endDate, { isShortTerm: isShortTermStay })
  }, [current?.start, current?.end, isShortTermStay])

  const visiblePeriods = useMemo(() => {
    const limit = isShortTermStay
      ? dayjs().endOf('month')
      : dayjs().add(1, 'month').endOf('month')
    return periods.filter(
      p => !dayjs(p.from).isAfter(limit) || (isShortTermStay && Boolean(payments[p.key]))
    )
  }, [periods, isShortTermStay, payments])

  function handleTransferTenant(data) {
    const dueMonths = visiblePeriods.filter(p => {
      if (dayjs(p.from).isAfter(dayjs(), 'day')) return false
      const pay = payments[p.key]
      if (!pay) return true
      return pay.status !== 'PAID' && Number(pay.pending || 0) > 0
    })
    if (dueMonths.length > 0) {
      const labels = dueMonths.map(p => p.label || dayjs(p.from).format('MMM YYYY')).join(', ')
      toast.error(
        `There is pending rent for ${labels} — please complete all pending payments before transferring.`,
        { duration: 5000 }
      )
      return
    }
    navigate('/tenant-transfer', {
      state: {
        ...data,
        pgId: bed?.pgId
      }
    });
  }

  const totals = useMemo(() => {
    let due = 0, paid = 0, pending = 0
    periods.forEach(p => {
      const pay = payments[p.key]
      if (pay) {
        paid += Number(pay.amountPaid) || 0
        pending += Number(pay.pending) || 0
      } else if (current) {
        due += current.monthlyRent
      }
    })
    return { due, paid, pending }
  }, [periods, payments, current])

  const sortedHistory = useMemo(() => {
    return [...(bed?.bedHistory || [])].sort(
      (a, b) =>
        dayjs(b.end || b.start).valueOf() -
        dayjs(a.end || a.start).valueOf()
    )
  }, [bed])

  function handleEditPayment(period) {
    setActivePeriod({
      ...period,
      __existing: payments[period.key],
    })
    setPaymentModalOpen(true)
  }

  function csvCell(val) {
    let s = String(val ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
    return `"${s.replace(/"/g, '""')}"`
  }

  function exportPaymentsCSV() {
    if (!visiblePeriods.length) {
      toast.error('No payment records to export')
      return
    }
    const safeBed = String(bed.bedName || 'bed').replace(/[^a-zA-Z0-9_-]/g, '_')
    const rows = visiblePeriods.map(p => {
      const pay = payments[p.key]
      const statusRaw = String(pay ? pay.status : 'DUE').toUpperCase().trim()
      return {
        bedName: bed.bedName || '—',
        tenantName: current?.name || '—',
        period: p.label || '—',
        from: fmtShort(p.from),
        to: fmtShort(p.to),
        status: statusRaw.replace(/_/g, ' '),
        _rawStatus: statusRaw,
        paid: pay ? Number(pay.amountPaid) || 0 : 0,
        pending: pay ? Number(pay.pending) || 0 : Number(current?.monthlyRent) || 0,
        mode: pay?.modeOfPayment ? String(pay.modeOfPayment).replace(/_/g, ' ').toUpperCase() : '—',
        paidAt: pay?.paidAt ? fmtShort(pay.paidAt) : '—',
      }
    })
    downloadStyledExcel({
      filename: `ManageMyPG_Bed_Payments_${safeBed}_${dayjs().format('YYYYMMDD')}.xlsx`,
      sheetName: 'Rent Ledger',
      title: `ManageMyPG — Tenant Rent Ledger (${bed.bedName || 'Bed'})`,
      subtitle: `Tenant: ${current?.name || 'Unassigned'}  |  Records: ${rows.length}  |  Generated: ${dayjs().format('DD MMM YYYY, hh:mm A')}`,
      totalLabel: `Total (${rows.length} ${rows.length === 1 ? 'Period' : 'Periods'})`,
      columns: [
        { key: 'bedName', label: 'Bed', type: 'bold', minWidth: 12, maxWidth: 20 },
        { key: 'tenantName', label: 'Tenant', type: 'bold', minWidth: 18, maxWidth: 32 },
        { key: 'period', label: 'Period', type: 'text', minWidth: 16, maxWidth: 24 },
        { key: 'from', label: 'From', type: 'center', minWidth: 13, maxWidth: 18 },
        { key: 'to', label: 'To', type: 'center', minWidth: 13, maxWidth: 18 },
        { key: 'status', label: 'Status', type: 'status', minWidth: 16, maxWidth: 22 },
        { key: 'paid', label: 'Paid Amount', type: 'currency', sumTotal: true, totalTone: 'emerald', minWidth: 15, maxWidth: 22 },
        { key: 'pending', label: 'Pending Amount', type: 'currency', sumTotal: true, totalTone: 'auto', minWidth: 16, maxWidth: 22 },
        { key: 'mode', label: 'Mode', type: 'center', minWidth: 14, maxWidth: 20 },
        { key: 'paidAt', label: 'Paid At', type: 'center', minWidth: 14, maxWidth: 18 },
      ],
      rows,
    })
    toast.success('Rent ledger exported as Excel (.xlsx)')
  }

  function printPayments() {
    document.getElementById('mmp-print-frame')?.remove()

    const iframe = document.createElement('iframe')
    iframe.id = 'mmp-print-frame'
    iframe.setAttribute('aria-hidden', 'true')
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = '0'
    document.body.appendChild(iframe)

    const doc = iframe.contentDocument
    const win = iframe.contentWindow
    if (!doc || !win) {
      iframe.remove()
      toast.error('Unable to open print preview')
      return
    }

    const bedName = String(bed?.bedName ?? '')
    doc.title = `Payments - ${bedName}`

    const styleEl = doc.createElement('style')
    styleEl.textContent = `
      body { font: 14px system-ui, sans-serif; padding: 16px; color: #111827; }
      h3 { margin: 0 0 12px; }
      table { border-collapse: collapse; width: 100%; }
      th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }
      th { background: #f3f4f6; }
    `
    doc.head.appendChild(styleEl)

    const heading = doc.createElement('h3')
    heading.textContent = `Payments — ${bedName}`
    doc.body.appendChild(heading)

    const table = doc.createElement('table')
    const thead = doc.createElement('thead')
    const headerRow = doc.createElement('tr')
    ;['Period', 'From', 'To', 'Status', 'Paid', 'Pending', 'Mode'].forEach(label => {
      const th = doc.createElement('th')
      th.textContent = label
      headerRow.appendChild(th)
    })
    thead.appendChild(headerRow)
    table.appendChild(thead)

    const tbody = doc.createElement('tbody')
    visiblePeriods.forEach(p => {
      const pay = payments[p.key]
      const tr = doc.createElement('tr')
      const cells = [
        p.label,
        fmtShort(p.from),
        fmtShort(p.to),
        pay ? pay.status : 'DUE',
        `₹${pay ? pay.amountPaid : 0}`,
        `₹${pay ? pay.pending : current?.monthlyRent || 0}`,
        pay?.modeOfPayment || '—'
      ]
      cells.forEach(val => {
        const td = doc.createElement('td')
        td.textContent = String(val ?? '')
        tr.appendChild(td)
      })
      tbody.appendChild(tr)
    })
    table.appendChild(tbody)
    doc.body.appendChild(table)

    let cleaned = false
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      iframe.remove()
    }
    win.addEventListener('afterprint', cleanup, { once: true })
    setTimeout(cleanup, 60000)

    win.focus()
    win.print()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center">
        <PageLoader show={true} fullScreen={false} message="Loading bed allocation" />
      </div>
    )
  }

  if (!bed) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center p-4">
        <div className="bg-white p-12 rounded-3xl border border-slate-200/80 text-center shadow-xl max-w-md">
          <AlertCircle size={48} className="mx-auto text-rose-500 mb-6" />
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Bed Allocation Not Found</h2>
          <p className="text-slate-500 font-medium text-sm mt-2 mb-8">The requested bed space could not be found or has been unassigned.</p>
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 w-full px-6 py-3.5 bg-slate-900 text-white rounded-2xl font-black text-[10px] tracking-normal hover:bg-indigo-600 transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <ArrowLeft size={16} /> Return Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-24">
      <SEO
        title={`Bed ${bed.bedName} | ${bed.roomName}`}
        description={`Details for Bed ${bed.bedName} in ${formatRoomName(bed.roomName)} at ${bed.pgName || 'ManageMyPg'}. View resident info, payment history, and bed status.`}
        canonical={`/bed/${bedId}`}
      />

      {/* HEADER BAR */}
      <div className="mmp-page-header py-4 sm:py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 md:gap-4 min-w-0">
              <button
                onClick={() => navigate(-1)}
                className="h-9 w-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-all shrink-0 cursor-pointer active:scale-95"
                title="Back to PG Layout"
              >
                <ArrowLeft size={16} />
              </button>

              <div className="h-12 w-12 rounded-2xl bg-white/10 border border-white/15 text-blue-300 flex items-center justify-center font-black shrink-0">
                <BedIcon size={22} />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-[9px] font-black text-blue-200 tracking-normal bg-[#1d7af2]/25 px-2.5 py-0.5 rounded-md border border-blue-400/30 shrink-0">
                    {bed.pgName || 'ManageMyPg'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-black tracking-wider border ${
 bed.deleted
 ? 'bg-rose-500/20 text-rose-200 border-rose-400/30'
 : bed.occupied
 ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
 : 'bg-[#1d7af2]/25 text-blue-200 border-blue-400/30'
 }`}>
                    {bed.deleted ? 'Deleted' : bed.occupied ? 'Occupied' : 'Available'}
                  </span>
                </div>
                <h1 className="text-lg md:text-xl font-black text-white tracking-tight truncate leading-tight">
                  Bed {bed.bedName} <span className="text-slate-300 font-bold text-sm md:text-base">({bed.roomName})</span>
                </h1>
                <p className="text-[10px] font-bold text-slate-300 tracking-wider truncate mt-0.5">
                  {bed.floorName} • {formatRoomName(bed.roomName)} • Space {bed.bedName}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            {!bed.occupied && !bed.deleted && (
              <div className="flex items-center gap-3 self-start sm:self-center shrink-0">
                <button
                  onClick={() => setQuickAssignOpen(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1d7af2] text-white rounded-xl font-black text-[10px] tracking-normal hover:bg-[#1665d8] transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <Plus size={14} /> Quick Assign Resident
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 space-y-6">
        {/* Quick Executive Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <TopStat label="Space Status" value={bed.deleted ? 'Deleted' : bed.occupied ? 'Occupied' : 'Open'} icon={ShieldCheck} isAccent={bed.occupied || bed.deleted} />
          <TopStat
            label={
              current?.joiningType === 'DAILY'
                ? 'Daily Rent'
                : current?.joiningType === 'WEEKLY'
                  ? 'Weekly Rent'
                  : 'Monthly Rent'
            }
            value={`₹${(current?.monthlyRent || bed?.monthlyRent || bed?.rent || 0).toLocaleString()}`}
            icon={IndianRupee}
          />
          <TopStat label="Total Paid" value={`₹${totals.paid.toLocaleString()}`} icon={TrendingUp} colorClass="text-emerald-600" bgClass="bg-emerald-50" borderClass="border-emerald-100" />
          <TopStat label="Pending Dues" value={`₹${totals.pending.toLocaleString()}`} icon={AlertCircle} isAccent={totals.pending > 0} colorClass="text-rose-600" bgClass="bg-rose-50" borderClass="border-rose-100" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* LEFT COLUMN: RESIDENT PROFILE & HISTORY (4 COLS) */}
          <div className="lg:col-span-4 space-y-6">

            {/* RESIDENT PROFILE CARD */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black text-slate-900 tracking-normal flex items-center gap-2">
                  <User size={16} className="text-[#1d7af2]" /> Assigned Resident
                </h3>
                {current && (
                  <span className={`px-2.5 py-0.5 rounded-md text-[8px] font-black tracking-normal border ${
 isVacated ? 'bg-slate-50 text-slate-500 border-slate-200' : 'bg-emerald-50 text-emerald-600 border-emerald-100'
 }`}>
                    {isVacated ? 'Vacated' : 'Active'}
                  </span>
                )}
              </div>

              {current ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5 p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80">
                    <div className="w-11 h-11 bg-[#1d7af2] text-white rounded-xl flex items-center justify-center text-lg font-black shrink-0 shadow-xs overflow-hidden relative border border-[#1565d8]/20">
                      {current.profileImageUrl ? (
                        <AuthImage
                          src={current.profileImageUrl}
                          alt={current.name}
                          className="h-full w-full object-cover"
                          fallback={<span>{current.name ? current.name.charAt(0).toUpperCase() : '?'}</span>}
                        />
                      ) : (
                        <span>{current.name ? current.name.charAt(0).toUpperCase() : '?'}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/tenant/${current.id}`} className="group flex items-center gap-1 hover:text-[#1d7af2] transition-colors">
                        <span className="text-xs font-black text-slate-900 truncate group-hover:text-[#1d7af2]">{current.name}</span>
                        <ArrowUpRight size={12} className="text-slate-400 group-hover:text-[#1d7af2] shrink-0" />
                      </Link>
                      <span className="text-[9px] font-bold text-slate-400 tracking-normal block">{current.mobileNumber}</span>
                    </div>
                  </div>

                  {(current.joiningType === 'DAILY' || current.joiningType === 'WEEKLY') && (
                    <div className="rounded-xl p-3 bg-amber-50 border border-amber-300 space-y-2">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9px] font-black tracking-wider">
                        {current.joiningType} Stay
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-[9px] font-bold text-slate-500 tracking-wider">Joined Date</p>
                          <p className="text-xs font-extrabold text-slate-900 mt-0.5">{fmt(current.start)}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold text-amber-700 tracking-wider">Expected Checkout</p>
                          <p className="text-xs font-extrabold text-amber-800 mt-0.5">
                            {current.expectedCheckoutDate ? fmt(current.expectedCheckoutDate) : 'N/A'}
                          </p>
                        </div>
                      </div>
                      {!isVacated && (current.id || current.tenantId) && (
                        <div className="pt-2 border-t border-amber-200 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-semibold text-amber-800 mr-1">Extend:</span>
                          {[
                            { days: 1, label: '+1 Day' },
                            { days: 3, label: '+3 Days' },
                            { days: 7, label: '+1 Week' },
                          ].map((opt) => (
                            <button
                              key={opt.days}
                              type="button"
                              disabled={extendingStay}
                              onClick={() => handleExtendStay(opt.days)}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-400 text-amber-800 hover:text-slate-950 border border-amber-300 text-[10px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1">
                    <InfoRow label="Joining Date" value={fmt(current.start)} icon={Calendar} />
                    <InfoRow label="Vacating Date" value={fmt(current.end)} icon={Clock} />
                    {current.expectedVacatingDate && (
                      <InfoRow label="Expected Vacating" value={fmt(current.expectedVacatingDate)} icon={Clock} />
                    )}
                    {current.expectedCheckoutDate && current.joiningType !== 'DAILY' && current.joiningType !== 'WEEKLY' && (
                      <InfoRow label="Expected Checkout" value={fmt(current.expectedCheckoutDate)} icon={Clock} />
                    )}
                    <InfoRow label="Workplace / College" value={current.company} icon={Briefcase} />
                    <InfoRow label="Email Address" value={current.email} icon={Mail} />
                    <InfoRow label="Emergency Contact" value={current.parentNumber} icon={Phone} />
                  </div>

                  {current && (
                    <div className="pt-3 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setVacateModalOpen(true)}
                        className="py-2.5 px-3 bg-slate-50 text-slate-800 rounded-xl text-[9px] font-black tracking-wider hover:bg-slate-100 transition-all border border-slate-200 shadow-xs cursor-pointer text-center whitespace-nowrap"
                      >
                        {current?.end ? 'Update Vacate' : 'Set Vacate'}
                      </button>
                      <button
                        onClick={() => handleTransferTenant({
                          floorId: bed.floorId,
                          floorName: bed.floorName,
                          roomId: bed.roomId,
                          roomName: bed.roomName,
                          bedId: bed.id,
                          bedName: bed.bedName,
                          tenantId: current?.id,
                          tenantName: current?.name
                        })}
                        className="py-2.5 px-3 bg-[#eaf3ff] text-[#1d7af2] rounded-xl text-[9px] font-black tracking-wider hover:bg-[#dcebff] transition-all border border-[#cce1fb] shadow-xs cursor-pointer text-center flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <RefreshCcw size={12} /> Transfer Tenant
                      </button>
                    </div>
                  )}
                </div>
              ) : bed.deleted ? (
                <div className="text-center py-6 px-3 space-y-3">
                  <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto border border-rose-100 shadow-xs">
                    <BedIcon size={28} />
                  </div>
                  <div>
                    <span className="px-2.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-md text-[8px] font-black tracking-normal inline-block mb-1.5">
                      Bed Deleted
                    </span>
                    <h4 className="text-xs font-black text-slate-900 tracking-tight">Bed Deleted from Inventory</h4>
                    <p className="text-[10px] font-medium text-slate-500 max-w-xs mx-auto mt-1 leading-relaxed">
                      This bed space has been deleted or transferred. Quick assign is disabled for deleted beds.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 px-3 space-y-4">
                  <div className="w-14 h-14 bg-[#eaf3ff] text-[#1d7af2] rounded-2xl flex items-center justify-center mx-auto border border-[#cce1fb] shadow-xs">
                    <BedIcon size={28} />
                  </div>
                  <div>
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-md text-[8px] font-black tracking-normal inline-block mb-1.5">
                      Vacant & Available
                    </span>
                    <h4 className="text-xs font-black text-slate-900 tracking-tight">No Resident Assigned</h4>
                    <p className="text-[10px] font-medium text-slate-500 max-w-xs mx-auto mt-1 leading-relaxed">
                      Assign an existing resident from your directory or onboard a new tenant to activate this bed space.
                    </p>
                  </div>
                  <div className="pt-1">
                    <button
                      onClick={() => setQuickAssignOpen(true)}
                      className="w-full py-2.5 bg-[#1d7af2] text-white rounded-xl text-[9px] font-black tracking-normal shadow-xs hover:bg-[#1665d8] transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Plus size={14} /> Quick Assign Resident
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* OCCUPANCY HISTORY CARD */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black text-slate-900 tracking-normal flex items-center gap-2">
                  <History size={16} className="text-[#1d7af2]" /> Occupancy History
                </h3>
                <span className="text-[9px] font-black text-slate-400 tracking-normal">{sortedHistory.length} Records</span>
              </div>

              <div className="space-y-2">
                {sortedHistory.length === 0 ? (
                  <div className="text-center py-6 border-2 border-dashed border-slate-100 rounded-xl text-slate-400 text-[9px] font-black tracking-normal">
                    No historical logs found
                  </div>
                ) : (
                  sortedHistory.map((h, i) => (
                    <div
                      key={i}
                      className="group p-3 rounded-xl border border-slate-100 hover:border-[#cce1fb] hover:bg-[#eaf3ff]/30 transition-all cursor-pointer"
                      onClick={() => { setHistoryItem(h); setHistoryOpen(true); }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[11px] font-black text-slate-900 tracking-tight">{h.tenantName}</div>
                          <div className="text-[8px] font-black text-slate-400 tracking-normal mt-0.5">
                            {fmtShort(h.start)} — {h.end ? fmtShort(h.end) : 'Present'}
                          </div>
                        </div>
                        <ChevronRight size={14} className="text-slate-300 group-hover:text-[#1d7af2] group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: FINANCIAL LEDGER & REVENUE COLLECTION (8 COLS) */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/40">
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                    <CreditCard size={18} className="text-[#1d7af2]" /> Tenant Rent Ledger
                  </h3>
                  <p className="text-[9px] font-black text-slate-400 tracking-normal mt-0.5">Audit Trail & Billing Collections</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={exportPaymentsCSV}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-700 text-[9px] font-black tracking-normal hover:bg-slate-50 transition-all border border-slate-200 shadow-xs cursor-pointer"
                  >
                    <FileSpreadsheet size={13} className="text-emerald-600" /> Excel
                  </button>
                  <button
                    onClick={printPayments}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-700 text-[9px] font-black tracking-normal hover:bg-slate-50 transition-all border border-slate-200 shadow-xs cursor-pointer"
                  >
                    <Printer size={13} /> Print
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {!current || visiblePeriods.length === 0 ? (
                  <div className="text-center py-16 px-4 border-2 border-dashed border-slate-200/80 rounded-2xl bg-slate-50/50 space-y-3">
                    <div className="w-14 h-14 bg-white text-slate-400 rounded-2xl flex items-center justify-center mx-auto border border-slate-200 shadow-xs">
                      <CreditCard size={28} />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 tracking-tight">Financial Ledger Inactive</h4>
                      <p className="text-[10px] font-medium text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                        Monthly rent tracking, payment ledger, and billing statements will activate automatically as soon as a resident is assigned to Bed {bed.bedName}.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {visiblePeriods.map(p => {
                      const paid = payments[p.key]
                      const status = dueStatus(p, paid)
                      const dueDate = isShortTermStay ? (paid?.dueDate || p.from) : p.from
                      const isBeforeDueDate = dayjs(dueDate).startOf('day').isAfter(dayjs().startOf('day'), 'day')

                      const toneStyles = {
                        green: 'bg-emerald-50 text-emerald-600 border-emerald-100',
                        red: 'bg-rose-50 text-rose-600 border-rose-100',
                        amber: 'bg-amber-50 text-amber-600 border-amber-100',
                        gray: 'bg-slate-50 text-slate-400 border-slate-100'
                      }

                      return (
                        <div key={p.key} className="group p-4 rounded-xl border border-slate-200/80 hover:border-[#cce1fb] hover:shadow-xs transition-all bg-white">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                              <div className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0 ${toneStyles[status.tone]}`}>
                                <div className="text-sm font-black leading-none">{dayjs(p.from).format('DD')}</div>
                                <div className="text-[7px] font-black tracking-normal mt-0.5">{dayjs(p.from).format('MMM')}</div>
                              </div>
                              <div>
                                <h4 className="text-xs font-black text-slate-900 tracking-tight">{p.label}</h4>
                                <p className="text-[9px] font-bold text-slate-400 tracking-normal mt-0.5">
                                  {fmt(p.from, 'DD MMM')} — {fmt(p.to, 'DD MMM')}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 sm:gap-6 sm:justify-end flex-1">
                              <div className="sm:text-right">
                                <div className="text-[8px] font-black text-slate-400 tracking-normal mb-0.5">Status</div>
                                <div className={`inline-flex px-2 py-0.5 rounded-md text-[8px] font-black tracking-normal border ${toneStyles[status.tone]}`}>
                                  {status.label}
                                </div>
                              </div>

                              <div className="sm:text-right">
                                <div className="text-[8px] font-black text-slate-400 tracking-normal mb-0.5">Collection</div>
                                <div className="text-xs font-black text-slate-900">
                                  ₹{(paid ? Number(paid.amountPaid || 0) : Number(current.monthlyRent || 0)).toLocaleString('en-IN')}
                                  {paid?.pending > 0 && <span className="text-[9px] text-amber-600 font-bold ml-1">(-₹{Number(paid.pending).toLocaleString('en-IN')})</span>}
                                </div>
                                {paid?.referralDiscountAmount > 0 && (
                                  <div className="text-[9px] font-bold text-emerald-700 mt-0.5">
                                    Rent ₹{Number(paid.rent || 0).toLocaleString('en-IN')} • Coupon {paid.referralCode || 'Applied'} (-₹{Number(paid.referralDiscountAmount).toLocaleString('en-IN')})
                                  </div>
                                )}
                              </div>

                                <div className="flex items-center gap-2 flex-wrap justify-end">
                                {paid ? (
                                  <>
                                    {paid.status === 'PAID' && Number(paid.pending || 0) <= 0 ? (
                                      (paid.receipts && paid.receipts.length > 0 ? paid.receipts : [null]).map((r, rIdx) => {
                                        const isHist = !r || !r.verificationUrl
                                        return (
                                          <button
                                            key={r?.id || r?.receiptNumber || `hist-${rIdx}`}
                                            onClick={async () => {
                                              let pgInfo = { name: bed.pgName, address: bed.pgAddress, phone: bed.pgPhone }
                                              let ownerInfo = { name: bed.ownerName }

                                              try {
                                                const [pgRes, ownerRes] = await Promise.all([
                                                  bed?.pgId ? getPgDetailsById(bed.pgId).catch(() => null) : null,
                                                  getOwnerProfile().catch(() => null)
                                                ])
                                                if (pgRes) {
                                                  pgInfo = {
                                                    name: pgRes.pgName || pgRes.name || pgInfo.name,
                                                    address: pgRes.address || pgRes.fullAddress || pgInfo.address,
                                                    phone: pgRes.phone || pgRes.mobile || pgInfo.phone
                                                  }
                                                }
                                                if (ownerRes) {
                                                  ownerInfo.name = ownerRes.fullName || ownerRes.businessName || ownerInfo.name
                                                }
                                              } catch (e) {
                                                console.error('Receipt API fetch error', e)
                                              }

                                              const amt = r?.amountPaid ?? paid.amountPaid
                                              const effectiveStayType = r?.stayType || current.joiningType || 'MONTHLY'
                                              const isShortTermReceipt = effectiveStayType === 'DAILY' || effectiveStayType === 'WEEKLY'
                                              const receiptData = {
                                                receipt: {
                                                  id: r?.id || null,
                                                  receiptNumber: r?.receiptNumber || '',
                                                  stayType: effectiveStayType,
                                                  verificationUrl: r?.verificationUrl || null,
                                                  isHistorical: isHist,
                                                  issuedAt: r?.paidAt || paid.paidAt,
                                                },
                                                pg: pgInfo,
                                                owner: ownerInfo,
                                                tenant: {
                                                  name: current.name,
                                                  mobile: current.mobileNumber,
                                                  dateOfJoining: current.dateOfJoining,
                                                  expectedCheckoutDate: current.expectedCheckoutDate,
                                                  joiningType: current.joiningType
                                                },
                                                bed: { roomName: bed.roomName, bedName: bed.bedName },
                                                billing: {
                                                  stayType: effectiveStayType,
                                                  status: paid.status,
                                                  pending: paid.pending,
                                                  period: {
                                                    from: r?.billingPeriodFrom || (isShortTermReceipt ? current.dateOfJoining : p.from),
                                                    to: r?.billingPeriodTo || (isShortTermReceipt ? (current.expectedCheckoutDate || current.dateOfJoining) : p.to)
                                                  },
                                                  amount: {
                                                    paid: amt,
                                                    totalPaid: paid.amountPaid,
                                                    monthlyRent: paid.rent,
                                                    referralDiscountAmount: paid.referralDiscountAmount || 0,
                                                    referralCode: paid.referralCode || '',
                                                    netPayable: paid.netPayableAmount ?? Math.max(0, Number(paid.rent || 0) - Number(paid.referralDiscountAmount || 0)),
                                                    appliedReferrals: paid.appliedReferrals || [],
                                                    inWords: `${numberToWords(amt)} only`
                                                  },
                                                  payment: { mode: r?.paymentMode || paid.modeOfPayment || 'CASH', paidAt: r?.paidAt || paid.paidAt },
                                                  remarks: r?.remarks || ''
                                                }
                                              }
                                              await printRentReceipt(receiptData)
                                            }}
                                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-all border cursor-pointer shadow-xs font-black text-[9px] tracking-wider ${
 isHist
 ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200'
 : 'bg-slate-50 text-slate-700 hover:text-[#1d7af2] hover:bg-[#eaf3ff] hover:border-[#cce1fb] border-slate-200'
 }`}
                                            title={isHist ? 'Download Historical Record (Pre-Verification)' : `Download ${r.receiptNumber} • ₹${Number(r.amountPaid || 0).toLocaleString()} • ${r.paymentMode || 'CASH'}`}
                                          >
                                            <Download size={13} />
                                            {isHist ? 'Download Receipt' : `${r.receiptNumber} (₹${Number(r.amountPaid || 0).toLocaleString()})`}
                                          </button>
                                        )
                                      })
                                    ) : (
                                      <button
                                        disabled
                                        className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 text-slate-400 rounded-lg border border-slate-200 cursor-not-allowed opacity-50 font-black text-[9px] tracking-wider"
                                        title={isShortTermStay ? 'Receipt download is only available after the full stay rent is paid' : 'Receipt download is only available after the full monthly rent is paid'}
                                      >
                                        <Download size={13} /> Download
                                      </button>
                                    )}
                                    {!(paid.status === 'PAID' && Number(paid.pending || 0) <= 0) && (
                                      isBeforeDueDate ? (
                                        <span className="px-3 py-1.5 text-[9px] font-black tracking-normal text-slate-400">
                                          Available on {dayjs(dueDate).format('DD MMM YYYY')}
                                        </span>
                                      ) : (
                                        <button
                                          onClick={() => handleEditPayment(p)}
                                          className="px-3 py-1.5 bg-slate-100 text-slate-800 text-[9px] font-black tracking-normal rounded-lg hover:bg-slate-200 transition-colors shadow-xs cursor-pointer"
                                        >
                                          Edit
                                        </button>
                                      )
                                    )}
                                  </>
                                ) : (
                                  isBeforeDueDate ? (
                                    <span className="px-3 py-1.5 text-[9px] font-black tracking-normal text-slate-400">
                                      Available on {dayjs(dueDate).format('DD MMM YYYY')}
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setActivePeriod(p)
                                        setPaymentModalOpen(true)
                                      }}
                                      className="px-3 py-1.5 bg-[#1d7af2] text-white text-[9px] font-black tracking-normal rounded-lg hover:bg-[#1665d8] transition-colors shadow-xs cursor-pointer flex items-center gap-1"
                                    >
                                      <CreditCard size={13} /> Mark Paid
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODALS */}
      <QuickAssignModal
        open={quickAssignOpen}
        onClose={() => setQuickAssignOpen(false)}
        bed={bed}
        tenants={tenants}
        onAssignSuccess={async (selectedTenantId) => {
          try {
            await assignTenantToBed(bed.id, selectedTenantId)
            toast.success('Resident assigned successfully!')
            setQuickAssignOpen(false)
            fetchBed(true)
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to assign resident')
          }
        }}
        onAddNewTenant={() => {
          setQuickAssignOpen(false)
          setTenantModalOpen(true)
        }}
      />

      <TenantModal
        open={tenantModalOpen}
        onClose={() => setTenantModalOpen(false)}
        pgId={bed.pgId}
        defaultBedId={bed.id}
        onSuccess={() => {
          setTenantModalOpen(false)
          fetchBed(true)
        }}
      />

      <PaymentModal
        isOpen={paymentModalOpen}
        tenantId={current?.id}
        onClose={() => setPaymentModalOpen(false)}
        period={activePeriod}
        defaultRent={defaultRent}
        firstAdvance={firstAdvance}
        onSave={async (payload) => {
          try {
            const requestBody = {
              paymentId: activePeriod?.__existing?.paymentId || null,
              rentMonth: activePeriod?.key,
              rent: payload.rent,
              paidAmount: payload.paidAmount,
              advance: payload.advance,
              pending: payload.pending,
              modeOfPayment: payload.modeOfPayment,
              paidDate: payload.paidDate,
              remarks: payload.remarks,
              referralRewardIds: payload.referralRewardIds || []
            }
            await markRentAsPaid(current.id, requestBody)
            setPaymentModalOpen(false)
            toast.success('Payment recorded successfully!')
            fetchBed(true)
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to record payment')
          }
        }}
      />

      <HistoryDetailsModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        historyItem={historyItem}
      />

      <ConfirmModal
        open={Boolean(confirm)}
        title={confirm?.title || ''}
        message={confirm?.message || ''}
        confirmText="Confirm"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.action()
          setConfirm(null)
        }}
      />

      <VacateTenantModal
        open={vacateModalOpen}
        onClose={(didSettle) => {
          setVacateModalOpen(false)
          if (didSettle === true) {
            fetchBed(true)
          }
        }}
        tenant={current}
        currentDate={current?.end}
        onSave={async (vacatingDate) => {
          try {
            const res = await updateVacatingDate(current.id, vacatingDate)
            if (res?.vacated || res?.isVacated) {
              toast.success('Resident vacated & final settlement confirmed!')
            } else {
              toast.success('Vacating date updated successfully!')
              setVacateModalOpen(false)
              fetchBed(true)
            }
            return res
          } catch (err) {
            toast.error('Failed to update vacating date')
            throw err
          }
        }}
      />
    </div>
  )
}
