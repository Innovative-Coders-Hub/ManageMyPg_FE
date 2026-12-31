import React, { useMemo, useState, useEffect, useCallback } from 'react'
import { jsPDF } from 'jspdf'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import {
  Building2,
  IndianRupee,
  Wallet,
  TrendingUp,
  TrendingDown,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Users,
  Settings,
  X,
  Info,
  Loader2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  UserMinus,
  UserPlus,
  CalendarCheck,
  MessageSquare,
  Gift
} from 'lucide-react'
import api from '../api/api'
import { getFinancialReport, updateBuildingRent } from '../api/ownerDashboardApi'
import CustomDropdown from '../components/CustomDropdown'
import PageLoader from '../components/PageLoader'
import SEO from '../components/SEO'
import LogoImg from '../assets/managemypg.png'
import { downloadStyledWorkbook } from '../utils/xlsxExport'

const formatInr = (value = 0) =>
  `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`

const formatPdfInr = (value = 0) =>
  `INR ${Math.round(Number(value) || 0).toLocaleString('en-IN')}`

const formatCompact = (value = 0) => {
  const num = Number(value) || 0
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(1)}K`
  return `₹${Math.round(num)}`
}

const csvCell = (val) => {
  let s = String(val ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}

const n = (val) => Number(val || 0)

function KpiCard({ label, value, subtitle, icon: Icon, iconBg, iconColor, valueColor = 'text-[#172033]' }) {
  return (
    <div className="bg-white rounded-2xl border border-[#e7edf5] p-3.5 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-start justify-between gap-2 min-w-0">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">{label}</p>
        <p className={`text-base sm:text-2xl font-black mt-1 tracking-tight tabular-nums truncate ${valueColor}`}>{value}</p>
        {subtitle && <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 mt-1 truncate">{subtitle}</p>}
      </div>
      <div className={`hidden min-[360px]:flex w-8 h-8 sm:w-10 sm:h-10 rounded-xl items-center justify-center shrink-0 ${iconBg} ${iconColor}`}>
        <Icon size={17} strokeWidth={2.2} className="sm:w-5 sm:h-5" />
      </div>
    </div>
  )
}

function TallyRow({ label, sublabel, value, bold = false, accent = 'text-[#172033]', borderTop = false }) {
  return (
    <div className={`flex items-center justify-between py-2 ${borderTop ? 'border-t border-slate-200 mt-1 pt-2.5' : ''}`}>
      <div className="min-w-0 pr-3">
        <span className={`text-xs ${bold ? 'font-bold text-[#172033]' : 'font-medium text-slate-600'}`}>{label}</span>
        {sublabel && <span className="block text-[10.5px] font-medium text-slate-400">{sublabel}</span>}
      </div>
      <span className={`text-xs sm:text-sm shrink-0 ${bold ? 'font-black' : 'font-bold'} ${accent}`}>{value}</span>
    </div>
  )
}

export default function Reports() {
  const [selectedPgId, setSelectedPgId] = useState('ALL')
  const [selectedMonth, setSelectedMonth] = useState(dayjs().format('YYYY-MM'))
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [report, setReport] = useState(null)
  const [allPgList, setAllPgList] = useState([])
  const [monthlyHistory, setMonthlyHistory] = useState([])

  // Building Rent Config Modal
  const [rentModalPg, setRentModalPg] = useState(null) // { pgId, pgName, buildingRented, monthlyBuildingRent }
  const [rentFlag, setRentFlag] = useState(false)
  const [rentAmount, setRentAmount] = useState('')
  const [savingRent, setSavingRent] = useState(false)

  const loadReports = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    try {
      const [repRes, historyRes] = await Promise.all([
        getFinancialReport(selectedPgId, selectedMonth).catch(() => null),
        api.get('/mmp/owner/monthly-history?months=6').then((r) => r.data).catch(() => null),
      ])
      const repData = repRes?.data ?? null
      setReport(repData)
      if (selectedPgId === 'ALL' && Array.isArray(repData?.pgBreakdowns)) {
        setAllPgList(repData.pgBreakdowns)
      } else if (Array.isArray(repData?.pgBreakdowns) && repData.pgBreakdowns.length > 0 && allPgList.length === 0) {
        // Fetch unfiltered list once so dropdown always has all properties
        const allRes = await getFinancialReport('ALL', selectedMonth).catch(() => null)
        if (Array.isArray(allRes?.data?.pgBreakdowns)) {
          setAllPgList(allRes.data.pgBreakdowns)
        }
      }
      const histList = historyRes?.data?.monthlyHistory ?? historyRes?.monthlyHistory ?? []
      setMonthlyHistory(Array.isArray(histList) ? [...histList].reverse() : [])
    } catch {
      toast.error('Failed to load financial report')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [selectedPgId, selectedMonth, allPgList.length])

  useEffect(() => {
    loadReports(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPgId, selectedMonth])

  const pgBreakdowns = useMemo(
    () => (Array.isArray(report?.pgBreakdowns) ? report.pgBreakdowns : []),
    [report]
  )

  const dropdownList = allPgList.length > 0 ? allPgList : pgBreakdowns
  const pgOptions = useMemo(
    () => dropdownList.map((p) => ({ id: p.pgId, label: p.pgName })),
    [dropdownList]
  )

  const selectedPgBreakdown = useMemo(() => {
    if (selectedPgId === 'ALL') return null
    return pgBreakdowns.find((p) => p.pgId === selectedPgId)
      || dropdownList.find((p) => p.pgId === selectedPgId)
      || null
  }, [selectedPgId, pgBreakdowns, dropdownList])

  const scopeLabel = report?.scopeName || (selectedPgId === 'ALL' ? 'All Properties' : selectedPgBreakdown?.pgName || 'Selected PG')
  const monthLabel = dayjs(`${selectedMonth}-01`).isValid()
    ? dayjs(`${selectedMonth}-01`).format('MMM YYYY')
    : selectedMonth

  const maxAllowedMonth = dayjs().add(1, 'month').format('YYYY-MM')
  const currentMonthStr = dayjs().format('YYYY-MM')
  const isPastMonth = selectedMonth < currentMonthStr
  const asOfLabel = dayjs().format('DD MMM YYYY')

  const shiftMonth = (delta) => {
    const next = dayjs(`${selectedMonth}-01`).add(delta, 'month').format('YYYY-MM')
    if (delta > 0 && next > maxAllowedMonth) return
    setSelectedMonth(next)
  }

  const openBuildingRentModal = (pgItem) => {
    if (!pgItem?.pgId) return
    setRentModalPg(pgItem)
    setRentFlag(Boolean(pgItem.buildingRented))
    setRentAmount(pgItem.monthlyBuildingRent != null && n(pgItem.monthlyBuildingRent) > 0 ? String(pgItem.monthlyBuildingRent) : '')
  }

  const handleSaveBuildingRent = async (e) => {
    e.preventDefault()
    if (!rentModalPg?.pgId) return
    const parsedAmount = rentFlag ? Math.max(0, Number(rentAmount || 0)) : 0
    if (rentFlag && (Number.isNaN(parsedAmount) || parsedAmount <= 0)) {
      toast.error('Enter a valid monthly building rent amount')
      return
    }
    setSavingRent(true)
    try {
      await updateBuildingRent(rentModalPg.pgId, {
        buildingRented: rentFlag,
        monthlyBuildingRent: parsedAmount,
      })
      toast.success(`Building rent updated for ${rentModalPg.pgName}`)
      setRentModalPg(null)
      // Update cached dropdown list immediately
      setAllPgList((prev) =>
        prev.map((p) =>
          p.pgId === rentModalPg.pgId
            ? { ...p, buildingRented: rentFlag, monthlyBuildingRent: parsedAmount }
            : p
        )
      )
      await loadReports(true)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update building rent')
    } finally {
      setSavingRent(false)
    }
  }

  const summary = useMemo(() => {
    const r = report || {}
    return {
      totalActiveStrength: n(r.totalActiveStrength),
      monthlyCount: n(r.monthlyCount),
      weeklyCount: n(r.weeklyCount),
      dailyCount: n(r.dailyCount),
      grossExpectedRent: n(r.grossExpectedRent),
      monthlyExpectedRent: n(r.monthlyExpectedRent),
      weeklyExpectedRent: n(r.weeklyExpectedRent),
      dailyExpectedRent: n(r.dailyExpectedRent),
      referralDiscounts: n(r.referralDiscounts),
      netExpectedRent: n(r.netExpectedRent),
      collectedFromActive: n(r.collectedFromActive),
      collectedFromVacated: n(r.collectedFromVacated),
      totalCollected: n(r.totalCollected),
      totalPending: n(r.totalPending),
      buildingRentPaid: n(r.buildingRentPaid),
      buildingRentPending: n(r.buildingRentPending),
      buildingRentTotal: n(r.buildingRentTotal),
      workerSalariesPaid: n(r.workerSalariesPaid),
      workerSalariesConfigured: n(r.workerSalariesConfigured),
      staffExpensesUnlinked: n(r.staffExpensesUnlinked),
      otherExpenses: n(r.otherExpenses),
      totalExpensesPaid: n(r.totalExpensesPaid),
      totalExpenses: n(r.totalExpenses),
      cashProfitToday: n(r.cashProfitToday),
      projectedProfit: n(r.projectedProfit),
      refundableAdvancesHeld: n(r.refundableAdvancesHeld),
      noticeVacatingCount: n(r.noticeVacatingCount),
      expectedAdvanceRefund: n(r.expectedAdvanceRefund),
      suddenVacateCount: n(r.suddenVacateCount),
      suddenVacateRefundedAdvance: n(r.suddenVacateRefundedAdvance),
      suddenVacateRetainedAdvance: n(r.suddenVacateRetainedAdvance),
      normalVacateCount: n(r.normalVacateCount),
      normalVacateRefundedAdvance: n(r.normalVacateRefundedAdvance),
      normalVacateRetainedAdvance: n(r.normalVacateRetainedAdvance),
      totalRetainedAdvanceIncome: n(r.totalRetainedAdvanceIncome),
      totalComplaints: n(r.totalComplaints),
      openComplaints: n(r.openComplaints),
      totalVacated: n(r.totalVacated),
      totalJoinings: n(r.totalJoinings),
      totalBookings: n(r.totalBookings),
      totalEnquiries: n(r.totalEnquiries),
      totalReferrals: n(r.totalReferrals),
    }
  }, [report])

  const collectionRatePct = summary.netExpectedRent > 0
    ? Math.min(100, Math.round((summary.collectedFromActive / summary.netExpectedRent) * 100))
    : 0

  const cashMarginPct = summary.totalCollected > 0
    ? Math.round((summary.cashProfitToday / summary.totalCollected) * 100)
    : 0

  const maxHistoryRevenue = useMemo(
    () => Math.max(1, ...monthlyHistory.map((h) => n(h.revenue))),
    [monthlyHistory]
  )

  const handleExportCSV = () => {
    const generatedAt = dayjs().format('DD MMM YYYY, hh:mm A')
    const isAllScope = selectedPgId === 'ALL'
    const pgNames = (isAllScope ? pgBreakdowns : (selectedPgBreakdown ? [selectedPgBreakdown] : []))
      .map((p) => p.pgName)
      .filter(Boolean)
    const pgNamesText = pgNames.length > 0 ? pgNames.join(', ') : scopeLabel
    const displayScope = isAllScope && pgNames.length === 1
      ? pgNames[0]
      : isAllScope && pgNames.length > 1
        ? `All Properties (${pgNamesText})`
        : scopeLabel
    const metaSubtitle = `Property: ${displayScope}  |  Period: ${monthLabel}  |  Generated: ${generatedAt}`
    const summaryTabName = isAllScope && pgNames.length !== 1
      ? 'All PGs Summary'
      : (pgNames[0] || scopeLabel || 'Financial Summary')

    const summaryRows = [
      ...(pgNames.length > 0
        ? [
            {
              section: 'Overview',
              metric: isAllScope && pgNames.length > 1 ? `Included Properties (${pgNames.length})` : 'Property Name',
              value: pgNamesText,
              _highlight: true,
              _cellTypes: { value: 'text' },
            },
          ]
        : []),
      { section: 'Strength', metric: 'Total Active Strength', value: n(summary.totalActiveStrength), _highlight: true, _cellTypes: { value: 'integer' } },
      { section: 'Strength', metric: 'Monthly Residents', value: n(summary.monthlyCount), _cellTypes: { value: 'integer' } },
      { section: 'Strength', metric: 'Weekly Residents', value: n(summary.weeklyCount), _cellTypes: { value: 'integer' } },
      { section: 'Strength', metric: 'Daily Residents', value: n(summary.dailyCount), _cellTypes: { value: 'integer' } },

      { section: 'Rent Tally', metric: 'Monthly Expected Rent', value: n(summary.monthlyExpectedRent), _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Weekly Expected Rent', value: n(summary.weeklyExpectedRent), _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Daily Expected Rent', value: n(summary.dailyExpectedRent), _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Gross Expected Rent', value: n(summary.grossExpectedRent), _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Referral Discounts', value: -n(summary.referralDiscounts), _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Net Expected Rent', value: n(summary.netExpectedRent), _highlight: true, _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Collected (Active)', value: n(summary.collectedFromActive), _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Collected (Vacated)', value: n(summary.collectedFromVacated), _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Total Collected', value: n(summary.totalCollected), _highlight: true, _cellTypes: { value: 'currency' } },
      { section: 'Rent Tally', metric: 'Total Pending', value: n(summary.totalPending), _highlight: true, _cellTypes: { value: 'currency' } },

      { section: 'Expenses Tally', metric: 'Building Rent (Paid)', value: n(summary.buildingRentPaid), _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Building Rent (Pending Configured)', value: n(summary.buildingRentPending), _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Building Rent (Total)', value: n(summary.buildingRentTotal), _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Worker Salaries (Paid)', value: n(summary.workerSalariesPaid), _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Worker Salaries (Configured)', value: n(summary.workerSalariesConfigured), _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Staff Expenses (Unlinked)', value: n(summary.staffExpensesUnlinked), _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Other Expenses', value: n(summary.otherExpenses), _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Total Expenses Paid', value: n(summary.totalExpensesPaid), _highlight: true, _cellTypes: { value: 'currency' } },
      { section: 'Expenses Tally', metric: 'Total Expenses (Committed)', value: n(summary.totalExpenses), _highlight: true, _cellTypes: { value: 'currency' } },

      { section: 'Profit Tally', metric: 'Retained Advance Income (Sudden + Normal)', value: n(summary.totalRetainedAdvanceIncome), _cellTypes: { value: 'currency' } },
      { section: 'Profit Tally', metric: 'Cash Profit Today (Collected + Retained Adv - Paid Exp)', value: n(summary.cashProfitToday), _highlight: true, _cellTypes: { value: 'currency' } },
      { section: 'Profit Tally', metric: 'Projected Profit (Expected + Vacated + Retained - Total)', value: n(summary.projectedProfit), _highlight: true, _cellTypes: { value: 'currency' } },

      { section: 'Advances & Vacates', metric: 'Refundable Advances Held (Liability Memo)', value: n(summary.refundableAdvancesHeld), _cellTypes: { value: 'currency' } },
      { section: 'Advances & Vacates', metric: `Expected Advance Refund (${n(summary.noticeVacatingCount)} Notice)`, value: n(summary.expectedAdvanceRefund), _cellTypes: { value: 'currency' } },
      { section: 'Advances & Vacates', metric: 'Sudden Vacates (Count)', value: n(summary.suddenVacateCount), _cellTypes: { value: 'integer' } },
      { section: 'Advances & Vacates', metric: 'Sudden Vacate Refunded Advance', value: n(summary.suddenVacateRefundedAdvance), _cellTypes: { value: 'currency' } },
      { section: 'Advances & Vacates', metric: 'Sudden Vacate Retained Advance (In Profit)', value: n(summary.suddenVacateRetainedAdvance), _cellTypes: { value: 'currency' } },
      { section: 'Advances & Vacates', metric: 'Normal Notice Vacates (Count)', value: n(summary.normalVacateCount), _cellTypes: { value: 'integer' } },
      { section: 'Advances & Vacates', metric: 'Normal Vacate Refunded Advance', value: n(summary.normalVacateRefundedAdvance), _cellTypes: { value: 'currency' } },
      { section: 'Advances & Vacates', metric: 'Normal Vacate Retained Advance (In Profit)', value: n(summary.normalVacateRetainedAdvance), _cellTypes: { value: 'currency' } },

      { section: 'Operations Activity', metric: 'Total Complaints (In Month)', value: n(summary.totalComplaints), _cellTypes: { value: 'integer' } },
      { section: 'Operations Activity', metric: 'Open Complaints (Current)', value: n(summary.openComplaints), _cellTypes: { value: 'integer' } },
      { section: 'Operations Activity', metric: 'Total Vacated', value: n(summary.totalVacated), _cellTypes: { value: 'integer' } },
      { section: 'Operations Activity', metric: 'Total Joinings', value: n(summary.totalJoinings), _cellTypes: { value: 'integer' } },
      { section: 'Operations Activity', metric: 'Total Bookings', value: n(summary.totalBookings), _cellTypes: { value: 'integer' } },
      { section: 'Operations Activity', metric: 'Total Enquiries', value: n(summary.totalEnquiries), _cellTypes: { value: 'integer' } },
      { section: 'Operations Activity', metric: 'Total Referrals', value: n(summary.totalReferrals), _cellTypes: { value: 'integer' } },
    ]

    const sheets = [
      {
        sheetName: summaryTabName,
        title: isAllScope && pgNames.length !== 1
          ? `ManageMyPG — Overall Financial Tally (${monthLabel})`
          : `ManageMyPG — ${pgNames[0] || scopeLabel} Financial Tally (${monthLabel})`,
        subtitle: metaSubtitle,
        showTotals: false,
        columns: [
          { key: 'section', label: 'Section', type: 'bold', minWidth: 20, maxWidth: 26 },
          { key: 'metric', label: 'Metric', type: 'text', minWidth: 38, maxWidth: 58 },
          { key: 'value', label: 'Value', align: 'right', type: 'currency', minWidth: 20, maxWidth: 44 },
        ],
        rows: summaryRows,
      },
    ]

    if (pgBreakdowns.length > 0 && selectedPgId === 'ALL') {
      sheets.push({
        sheetName: 'Property Breakdown',
        title: `ManageMyPG — Property Breakdown (${monthLabel})`,
        subtitle: metaSubtitle,
        totalLabel: `Total (${pgBreakdowns.length} Properties)`,
        columns: [
          { key: 'pgName', label: 'Property', type: 'bold', minWidth: 20, maxWidth: 32 },
          { key: 'totalActiveStrength', label: 'Strength', type: 'integer', sumTotal: true, minWidth: 11, maxWidth: 14 },
          { key: 'monthlyCount', label: 'Monthly', type: 'integer', sumTotal: true, minWidth: 11, maxWidth: 14 },
          { key: 'weeklyCount', label: 'Weekly', type: 'integer', sumTotal: true, minWidth: 10, maxWidth: 14 },
          { key: 'dailyCount', label: 'Daily', type: 'integer', sumTotal: true, minWidth: 10, maxWidth: 14 },
          { key: 'netExpectedRent', label: 'Expected Rent', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 16, maxWidth: 22 },
          { key: 'totalCollected', label: 'Collected', type: 'currency', sumTotal: true, totalTone: 'emerald', minWidth: 16, maxWidth: 22 },
          { key: 'totalPending', label: 'Pending', type: 'currency', sumTotal: true, totalTone: 'auto', minWidth: 16, maxWidth: 22 },
          { key: 'buildingRentTotal', label: 'Building Rent', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 16, maxWidth: 22 },
          { key: 'workerSalariesPaid', label: 'Worker Salaries', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 16, maxWidth: 22 },
          { key: 'otherExpenses', label: 'Other Expenses', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 16, maxWidth: 22 },
          { key: 'totalExpenses', label: 'Total Expenses', type: 'currency', sumTotal: true, totalTone: 'amber', minWidth: 16, maxWidth: 22 },
          { key: 'cashProfitToday', label: 'Cash Profit', type: 'currency', sumTotal: true, totalTone: 'emerald', minWidth: 16, maxWidth: 22 },
          { key: 'projectedProfit', label: 'Projected Profit', type: 'currency', sumTotal: true, totalTone: 'navy', minWidth: 16, maxWidth: 22 },
        ],
        rows: pgBreakdowns.map((p) => ({
          pgName: p.pgName,
          totalActiveStrength: n(p.totalActiveStrength),
          monthlyCount: n(p.monthlyCount),
          weeklyCount: n(p.weeklyCount),
          dailyCount: n(p.dailyCount),
          netExpectedRent: n(p.netExpectedRent),
          totalCollected: n(p.totalCollected),
          totalPending: n(p.totalPending),
          buildingRentTotal: n(p.buildingRentTotal),
          workerSalariesPaid: n(p.workerSalariesPaid),
          otherExpenses: n(p.otherExpenses),
          totalExpenses: n(p.totalExpenses),
          cashProfitToday: n(p.cashProfitToday),
          projectedProfit: n(p.projectedProfit),
        })),
      })
    }

    if (monthlyHistory.length > 0) {
      sheets.push({
        sheetName: 'Monthly Trend',
        title: `ManageMyPG — Monthly Performance Trend`,
        subtitle: metaSubtitle,
        totalLabel: `Total (${monthlyHistory.length} Months)`,
        columns: [
          { key: 'month', label: 'Month', type: 'bold', minWidth: 14, maxWidth: 20 },
          { key: 'revenue', label: 'Revenue', type: 'currency', sumTotal: true, totalTone: 'emerald', minWidth: 16, maxWidth: 22 },
          { key: 'occupancy', label: 'Occupancy (%)', type: 'percent', minWidth: 15, maxWidth: 18 },
          { key: 'newJoinings', label: 'New Joinings', type: 'integer', sumTotal: true, minWidth: 14, maxWidth: 18 },
          { key: 'vacatedTenants', label: 'Vacated', type: 'integer', sumTotal: true, minWidth: 13, maxWidth: 16 },
        ],
        rows: monthlyHistory.map((h) => ({
          month: h.yearMonth || h.month,
          revenue: n(h.revenue),
          occupancy: Math.round(n(h.occupancy)),
          newJoinings: n(h.newJoinings),
          vacatedTenants: n(h.vacatedTenants),
        })),
      })
    }

    const safeScope = scopeLabel.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'Report'
    downloadStyledWorkbook({
      filename: `ManageMyPG_Financial_Report_${safeScope}_${selectedMonth}.xlsx`,
      sheets,
    })
    toast.success('Excel report downloaded')
  }

  const loadLogoDataUrl = (src) =>
    new Promise((resolve) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        try {
          const size = 256
          const canvas = document.createElement('canvas')
          canvas.width = size
          canvas.height = size
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, size, size)
          resolve(canvas.toDataURL('image/png'))
        } catch {
          resolve(null)
        }
      }
      img.onerror = () => resolve(null)
      img.src = src
    })

  const handleExportPDF = async () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    doc.setFillColor(19, 37, 68)
    doc.rect(0, 0, 210, 34, 'F')

    // White rounded badge behind the app logo for crisp contrast on dark navy
    const logoDataUrl = await loadLogoDataUrl(LogoImg)
    let textStartX = 16
    if (logoDataUrl) {
      doc.setFillColor(255, 255, 255)
      doc.roundedRect(14, 7.5, 19, 19, 4, 4, 'F')
      doc.addImage(logoDataUrl, 'PNG', 15, 8.5, 17, 17)
      textStartX = 38
    }

    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.text('ManageMyPG', textStartX, 15.5)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(`Financial Tally Report — ${monthLabel}`, textStartX, 23)
    doc.setFontSize(8.5)
    doc.text(`Scope: ${scopeLabel}`, 194, 15, { align: 'right' })
    doc.text(`Generated: ${dayjs().format('DD MMM YYYY, hh:mm A')}`, 194, 23, { align: 'right' })

    let y = 45
    const drawSection = (title, items) => {
      doc.setTextColor(23, 32, 51)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.text(title, 16, y)
      y += 5.5
      doc.setFontSize(9)
      items.forEach(([k, v], i) => {
        if (i % 2 === 0) {
          doc.setFillColor(248, 250, 252)
          doc.rect(16, y - 4, 178, 6.8, 'F')
        }
        doc.setFont('helvetica', i === items.length - 1 ? 'bold' : 'normal')
        doc.setTextColor(i === items.length - 1 ? 23 : 100, i === items.length - 1 ? 32 : 116, i === items.length - 1 ? 51 : 139)
        doc.text(k, 20, y + 0.8)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(23, 32, 51)
        doc.text(String(v), 190, y + 0.8, { align: 'right' })
        y += 6.8
      })
      y += 6
    }

    drawSection('1. Active Strength', [
      ['Monthly Residents', summary.monthlyCount],
      ['Weekly Residents', summary.weeklyCount],
      ['Daily Residents', summary.dailyCount],
      ['Total Active Strength', summary.totalActiveStrength],
    ])

    drawSection('2. Rent Tally', [
      ['Monthly Expected Rent', formatPdfInr(summary.monthlyExpectedRent)],
      ['Weekly Expected Rent', formatPdfInr(summary.weeklyExpectedRent)],
      ['Daily Expected Rent', formatPdfInr(summary.dailyExpectedRent)],
      ['Referral Discounts', `-${formatPdfInr(summary.referralDiscounts)}`],
      ['Net Expected Rent', formatPdfInr(summary.netExpectedRent)],
      ['Collected (Active Residents)', formatPdfInr(summary.collectedFromActive)],
      ['Collected (Vacated in Month)', formatPdfInr(summary.collectedFromVacated)],
      ['Total Collected', formatPdfInr(summary.totalCollected)],
      ['Pending Rent', formatPdfInr(summary.totalPending)],
    ])

    drawSection('3. Expenses Tally (Zero Double-Counting)', [
      ['Building Rent (Paid)', formatPdfInr(summary.buildingRentPaid)],
      ['Building Rent (Pending Configured)', formatPdfInr(summary.buildingRentPending)],
      ['Worker Salaries (Paid)', formatPdfInr(summary.workerSalariesPaid)],
      ['Staff Expenses (Unlinked)', formatPdfInr(summary.staffExpensesUnlinked)],
      ['Other Expenses', formatPdfInr(summary.otherExpenses)],
      ['Total Expenses Paid', formatPdfInr(summary.totalExpensesPaid)],
      ['Total Expenses (Committed)', formatPdfInr(summary.totalExpenses)],
    ])

    drawSection('4. Advances & Vacate Settlements', [
      ['Refundable Advances Held (All Active)', formatPdfInr(summary.refundableAdvancesHeld)],
      [`Expected Advance Refund (${summary.noticeVacatingCount} Notice)`, formatPdfInr(summary.expectedAdvanceRefund)],
      [`Sudden Vacates (${summary.suddenVacateCount}) - Refunded`, formatPdfInr(summary.suddenVacateRefundedAdvance)],
      [`Sudden Vacates (${summary.suddenVacateCount}) - Retained (In Profit)`, formatPdfInr(summary.suddenVacateRetainedAdvance)],
      [`Normal Vacates (${summary.normalVacateCount}) - Refunded`, formatPdfInr(summary.normalVacateRefundedAdvance)],
      [`Normal Vacates (${summary.normalVacateCount}) - Retained (In Profit)`, formatPdfInr(summary.normalVacateRetainedAdvance)],
    ])

    drawSection('5. Net Profit Summary', [
      ['Retained Advance Income', formatPdfInr(summary.totalRetainedAdvanceIncome)],
      ['Cash Profit Today (Collected + Retained - Paid Exp)', formatPdfInr(summary.cashProfitToday)],
      ['Projected Profit (Expected + Vacated + Retained - Total)', formatPdfInr(summary.projectedProfit)],
    ])

    drawSection('6. Operations Activity', [
      ['Total Complaints (Open Currently)', `${summary.totalComplaints} (${summary.openComplaints} open)`],
      ['Total Vacated', summary.totalVacated],
      ['Total Joinings', summary.totalJoinings],
      ['Total Bookings', summary.totalBookings],
      ['Total Enquiries', summary.totalEnquiries],
      ['Total Referrals', summary.totalReferrals],
    ])

    const safeScope = scopeLabel.replace(/[^a-zA-Z0-9_-]/g, '_')
    doc.save(`ManageMyPG_Financial_Report_${safeScope}_${selectedMonth}.pdf`)
    toast.success('PDF report downloaded')
  }

  if (loading && !report) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center">
        <PageLoader show={true} fullScreen={false} message="Calculating financial tally" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO title="Reports - ManageMyPG" description="Real-time PG strength, rent collection, expenses, and net profit tally." />

      {/* Sticky Header */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1d7af2]">
                <TrendingUp size={15} />
                <span>Real-Time P&amp;L Tally</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#eaf3ff] border border-[#cce1fb] text-[#1d7af2] text-[10.5px] font-bold">
                  As of {asOfLabel}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5">
                Financial Reports
              </h1>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 pt-2.5 sm:pt-0 w-full xl:w-auto shrink-0">
              <div className="w-full sm:w-52">
                <CustomDropdown
                  label="Property Scope"
                  value={selectedPgId}
                  options={pgOptions}
                  onChange={(val) => setSelectedPgId(val || 'ALL')}
                  icon={Building2}
                  showAll={true}
                  allLabel="All Properties"
                  className="w-full"
                />
              </div>

              {/* Month Picker */}
              <div className="flex items-center justify-between sm:justify-start gap-1 w-full sm:w-auto bg-white border border-slate-200 rounded-xl px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#1d7af2] hover:bg-slate-50 cursor-pointer"
                  title="Previous month"
                >
                  <ChevronLeft size={15} />
                </button>
                <input
                  type="month"
                  value={selectedMonth}
                  max={maxAllowedMonth}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v && v <= maxAllowedMonth) setSelectedMonth(v)
                  }}
                  className="bg-transparent text-xs font-bold text-[#172033] outline-none px-1 cursor-pointer text-center"
                />
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  disabled={selectedMonth >= maxAllowedMonth}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#1d7af2] hover:bg-slate-50 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  title="Next month"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
                {selectedPgBreakdown && (
                  <button
                    type="button"
                    onClick={() => openBuildingRentModal(selectedPgBreakdown)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-[#1d7af2] hover:border-[#cce1fb] text-xs font-bold transition-colors cursor-pointer"
                    title="Configure building rent for selected PG"
                  >
                    <Settings size={15} />
                    <span>Building Rent</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => loadReports(true)}
                  disabled={refreshing}
                  className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-[#1d7af2] hover:border-[#cce1fb] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  title="Refresh report"
                  aria-label="Refresh report"
                >
                  <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors cursor-pointer"
                >
                  <FileSpreadsheet size={15} className="text-emerald-600" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1d7af2] hover:bg-[#1565d8] text-white text-xs font-bold shadow-[0_4px_12px_rgba(29,122,242,0.28)] transition-colors cursor-pointer"
                >
                  <Download size={15} />
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {isPastMonth && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-800">
            <Info size={14} className="shrink-0" />
            <span>
              Viewing <strong>{monthLabel}</strong>. Collections, expenses, and vacate settlements reflect that month&apos;s dates; Active Strength and Refundable Advances Held reflect today&apos;s active roster ({asOfLabel}).
            </span>
          </div>
        )}
        {/* 4 Core KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <KpiCard
            label="Active Strength"
            value={`${summary.totalActiveStrength}`}
            subtitle={`M: ${summary.monthlyCount} • W: ${summary.weeklyCount} • D: ${summary.dailyCount}`}
            icon={Users}
            iconBg="bg-indigo-50"
            iconColor="text-indigo-600"
          />
          <KpiCard
            label="Rent Collected"
            value={formatInr(summary.totalCollected)}
            subtitle={`${collectionRatePct}% of ${formatInr(summary.netExpectedRent)} expected`}
            icon={IndianRupee}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
            valueColor="text-emerald-700"
          />
          <KpiCard
            label="Total Expenses"
            value={formatInr(summary.totalExpenses)}
            subtitle={
              summary.buildingRentPending > 0
                ? `Paid: ${formatInr(summary.totalExpensesPaid)} • Rent due: ${formatInr(summary.buildingRentPending)}`
                : `Paid out: ${formatInr(summary.totalExpensesPaid)}`
            }
            icon={Wallet}
            iconBg="bg-amber-50"
            iconColor="text-amber-600"
          />
          <KpiCard
            label="Cash Profit Today"
            value={formatInr(summary.cashProfitToday)}
            subtitle={
              summary.totalRetainedAdvanceIncome > 0
                ? `Incl. ${formatInr(summary.totalRetainedAdvanceIncome)} retained adv • Proj ${formatInr(summary.projectedProfit)}`
                : `Projected: ${formatInr(summary.projectedProfit)}`
            }
            icon={summary.cashProfitToday >= 0 ? TrendingUp : TrendingDown}
            iconBg={summary.cashProfitToday >= 0 ? 'bg-[#eaf3ff]' : 'bg-rose-50'}
            iconColor={summary.cashProfitToday >= 0 ? 'text-[#1d7af2]' : 'text-rose-600'}
            valueColor={summary.cashProfitToday >= 0 ? 'text-[#172033]' : 'text-rose-700'}
          />
        </div>

        {/* Full Tally Ledger (Rent Tally vs Expenses & Profit Tally) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Rent Tally Card */}
          <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-bold text-[#172033]">Rent Tally ({monthLabel})</h2>
                <p className="text-xs text-slate-500 mt-0.5">Calculated from each resident&apos;s actual agreed rent</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-[10.5px] font-bold">M {summary.monthlyCount}</span>
                <span className="px-2 py-1 rounded-lg bg-violet-50 text-violet-700 text-[10.5px] font-bold">W {summary.weeklyCount}</span>
                <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 text-[10.5px] font-bold">D {summary.dailyCount}</span>
              </div>
            </div>

            <div>
              <TallyRow label="Monthly Residents Expected" sublabel={`${summary.monthlyCount} resident(s)`} value={formatInr(summary.monthlyExpectedRent)} />
              <TallyRow label="Weekly Residents Expected" sublabel={`${summary.weeklyCount} resident(s)`} value={formatInr(summary.weeklyExpectedRent)} />
              <TallyRow label="Daily Residents Expected" sublabel={`${summary.dailyCount} resident(s)`} value={formatInr(summary.dailyExpectedRent)} />
              <TallyRow label="Gross Expected Rent" value={formatInr(summary.grossExpectedRent)} borderTop bold />
              <TallyRow
                label="Less: Referral Discounts"
                value={summary.referralDiscounts > 0 ? `-${formatInr(summary.referralDiscounts)}` : '₹0'}
                accent={summary.referralDiscounts > 0 ? 'text-amber-600' : 'text-slate-400'}
              />
              <TallyRow label="Net Expected Rent" value={formatInr(summary.netExpectedRent)} borderTop bold accent="text-[#1d7af2]" />

              <div className="mt-4 pt-3 border-t border-dashed border-slate-200">
                <TallyRow label="Collected (Active Residents)" value={formatInr(summary.collectedFromActive)} accent="text-emerald-700" />
                {summary.collectedFromVacated > 0 && (
                  <TallyRow label="Collected (Vacated This Month)" value={formatInr(summary.collectedFromVacated)} accent="text-emerald-600" />
                )}
                <TallyRow label="Total Collected" value={formatInr(summary.totalCollected)} bold accent="text-emerald-700" borderTop />
                <TallyRow label="Pending to Collect" value={formatInr(summary.totalPending)} bold accent={summary.totalPending > 0 ? 'text-rose-600' : 'text-emerald-600'} />
              </div>
            </div>

            {/* Collection progress bar */}
            <div className="mt-4">
              <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1.5">
                <span>Collection progress (Active)</span>
                <span>{collectionRatePct}%</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                  style={{ width: `${collectionRatePct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Expenses & Net Profit Tally Card */}
          <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-bold text-[#172033]">Expenses &amp; Profit Tally</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Linked worker salaries are never double-counted</p>
                </div>
                {selectedPgBreakdown && (
                  <button
                    type="button"
                    onClick={() => openBuildingRentModal(selectedPgBreakdown)}
                    className="text-xs font-bold text-[#1d7af2] hover:underline cursor-pointer shrink-0"
                  >
                    {selectedPgBreakdown.buildingRented ? 'Edit Rent' : '+ Building Rent'}
                  </button>
                )}
              </div>

              <div>
                <TallyRow
                  label="Building Rent (Paid)"
                  sublabel="Logged under Building Rent category"
                  value={formatInr(summary.buildingRentPaid)}
                />
                {summary.buildingRentPending > 0 && (
                  <TallyRow
                    label="Building Rent (Pending)"
                    sublabel="Configured monthly rent not yet logged"
                    value={formatInr(summary.buildingRentPending)}
                    accent="text-amber-600"
                  />
                )}
                <TallyRow
                  label="Worker Salaries (Paid)"
                  sublabel={
                    summary.workerSalariesConfigured > 0
                      ? `Monthly payroll configured: ${formatInr(summary.workerSalariesConfigured)}`
                      : 'From worker salary payouts'
                  }
                  value={formatInr(summary.workerSalariesPaid)}
                />
                {summary.staffExpensesUnlinked > 0 && (
                  <TallyRow
                    label="Staff Expenses (Unlinked)"
                    sublabel="Manual staff expenses outside payroll"
                    value={formatInr(summary.staffExpensesUnlinked)}
                  />
                )}
                <TallyRow
                  label="Other Expenses"
                  sublabel="Food, utilities, maintenance, misc"
                  value={formatInr(summary.otherExpenses)}
                />
                <TallyRow
                  label="Total Expenses Paid"
                  value={formatInr(summary.totalExpensesPaid)}
                  borderTop
                  bold
                />
                <TallyRow
                  label="Total Expenses (Committed)"
                  sublabel="Paid + pending building rent"
                  value={formatInr(summary.totalExpenses)}
                  bold
                  accent="text-rose-600"
                />
              </div>

              {/* Net Profit Box */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={`rounded-xl p-3.5 border ${summary.cashProfitToday >= 0 ? 'bg-[#eaf3ff]/70 border-[#cce1fb]' : 'bg-rose-50 border-rose-200'}`}>
                  <p className="text-[11px] font-semibold text-slate-600">Cash Profit Today</p>
                  <p className={`text-lg font-black mt-0.5 ${summary.cashProfitToday >= 0 ? 'text-[#172033]' : 'text-rose-700'}`}>
                    {formatInr(summary.cashProfitToday)}
                  </p>
                  <p className="text-[10.5px] font-medium text-slate-500 mt-0.5">
                    Collected + Retained Adv − Paid Exp{summary.totalCollected > 0 ? ` (${cashMarginPct}%)` : ''}
                  </p>
                </div>

                <div className={`rounded-xl p-3.5 border ${summary.projectedProfit >= 0 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                  <p className="text-[11px] font-semibold text-slate-600">Projected Profit</p>
                  <p className={`text-lg font-black mt-0.5 ${summary.projectedProfit >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                    {formatInr(summary.projectedProfit)}
                  </p>
                  <p className="text-[10.5px] font-medium text-slate-500 mt-0.5">
                    If pending rent &amp; building rent settle
                  </p>
                </div>
              </div>
            </div>

            {/* Refundable Advances Memo */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
              <Info size={15} className="text-slate-500 shrink-0 mt-0.5" />
              <div className="text-[11px] text-slate-600 leading-relaxed">
                <span className="font-bold text-[#172033]">Refundable Advances Held: {formatInr(summary.refundableAdvancesHeld)}</span>
                <span className="block text-slate-500">All active monthly deposits (liability, excluded from profit). Only retained vacate advances count as income.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Advances & Vacate Settlements Card */}
        <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#172033]">Advances &amp; Vacate Settlements ({monthLabel})</h2>
              <p className="text-xs text-slate-500 mt-0.5">Expected refunds for 30-day notice exits and retained advances from sudden/normal vacates</p>
            </div>
            {summary.totalRetainedAdvanceIncome > 0 && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold self-start sm:self-auto">
                +{formatInr(summary.totalRetainedAdvanceIncome)} added to profit
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
              <p className="text-xs font-bold text-amber-900">Expected Advance Refund</p>
              <p className="text-xl font-black text-amber-800 mt-1">{formatInr(summary.expectedAdvanceRefund)}</p>
              <p className="text-[11px] text-amber-700 mt-1">
                {summary.noticeVacatingCount} resident(s) with 30-day notice vacating this month (keep ready; before final dues)
              </p>
            </div>

            <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-rose-900">Sudden Vacates</p>
                <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10.5px] font-bold">
                  {summary.suddenVacateCount} exit(s)
                </span>
              </div>
              <div className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Non-Refunded (Retained)</span>
                  <span className="font-black text-emerald-700">{formatInr(summary.suddenVacateRetainedAdvance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Refunded</span>
                  <span className="font-semibold text-slate-700">{formatInr(summary.suddenVacateRefundedAdvance)}</span>
                </div>
              </div>
              <p className="text-[10.5px] text-slate-500 mt-2">
                Retained advance is counted as profit this month.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#172033]">Normal Notice Vacates</p>
                <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700 text-[10.5px] font-bold">
                  {summary.normalVacateCount} exit(s)
                </span>
              </div>
              <div className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Refunded</span>
                  <span className="font-semibold text-slate-700">{formatInr(summary.normalVacateRefundedAdvance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Deductions Retained</span>
                  <span className="font-bold text-emerald-700">{formatInr(summary.normalVacateRetainedAdvance)}</span>
                </div>
              </div>
              <p className="text-[10.5px] text-slate-500 mt-2">
                Full refunds have ₹0 impact on profit.
              </p>
            </div>
          </div>
        </div>

        {/* Operations Activity Section */}
        <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#172033]">Operations Activity ({monthLabel})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Monthly count of complaints, vacates, joinings, bookings, enquiries, and referrals</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Complaints', value: summary.totalComplaints, sub: `${summary.openComplaints} open now`, icon: AlertCircle, bg: 'bg-rose-50', color: 'text-rose-600' },
              { label: 'Total Vacated', value: summary.totalVacated, sub: 'In selected month', icon: UserMinus, bg: 'bg-slate-100', color: 'text-slate-600' },
              { label: 'Total Joinings', value: summary.totalJoinings, sub: 'In selected month', icon: UserPlus, bg: 'bg-emerald-50', color: 'text-emerald-600' },
              { label: 'Total Bookings', value: summary.totalBookings, sub: 'In selected month', icon: CalendarCheck, bg: 'bg-[#eaf3ff]', color: 'text-[#1d7af2]' },
              { label: 'Total Enquiries', value: summary.totalEnquiries, sub: 'In selected month', icon: MessageSquare, bg: 'bg-amber-50', color: 'text-amber-600' },
              { label: 'Total Referrals', value: summary.totalReferrals, sub: 'In selected month', icon: Gift, bg: 'bg-violet-50', color: 'text-violet-600' },
            ].map((item) => {
              const IconComp = item.icon
              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.bg} ${item.color}`}>
                      <IconComp size={16} strokeWidth={2.2} />
                    </div>
                    <span className="text-xl font-black text-[#172033]">{item.value}</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700 leading-tight">{item.label}</p>
                    <p className="text-[10.5px] font-medium text-slate-400 mt-0.5">{item.sub}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Property Breakdown Table */}
        {pgBreakdowns.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#e7edf5] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#172033]">Property Comparison ({monthLabel})</h2>
                <p className="text-xs text-slate-500 mt-0.5">Click any row to filter tally above, or configure building rent per PG</p>
              </div>
              {selectedPgId !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedPgId('ALL')}
                  className="text-xs font-bold text-[#1d7af2] hover:underline cursor-pointer"
                >
                  Show All
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f8fafc] border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Property</th>
                    <th className="px-3 py-3 text-center">Strength</th>
                    <th className="px-3 py-3 text-right">Expected</th>
                    <th className="px-3 py-3 text-right">Collected</th>
                    <th className="px-3 py-3 text-right">Pending</th>
                    <th className="px-3 py-3 text-right">Bldg Rent</th>
                    <th className="px-3 py-3 text-right">Salaries</th>
                    <th className="px-3 py-3 text-right">Other Exp</th>
                    <th className="px-3 py-3 text-right">Total Exp</th>
                    <th className="px-3 py-3 text-right">Cash Profit</th>
                    <th className="px-3 py-3 text-right">Projected</th>
                    <th className="px-4 py-3 text-center">Rent Setup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pgBreakdowns.map((pg) => {
                    const isSelected = selectedPgId === pg.pgId
                    const cashP = n(pg.cashProfitToday)
                    const projP = n(pg.projectedProfit)
                    return (
                      <tr
                        key={pg.pgId}
                        onClick={() => setSelectedPgId(isSelected ? 'ALL' : pg.pgId)}
                        className={`cursor-pointer transition-colors ${isSelected ? 'bg-[#eaf3ff]/60' : 'hover:bg-slate-50/70'}`}
                      >
                        <td className="px-5 py-3.5 font-bold text-[#172033] whitespace-nowrap">
                          {pg.pgName}
                        </td>
                        <td className="px-3 py-3.5 text-center whitespace-nowrap">
                          <span className="font-bold text-[#172033]">{n(pg.totalActiveStrength)}</span>
                          <span className="block text-[10px] text-slate-400">
                            {n(pg.monthlyCount)}M/{n(pg.weeklyCount)}W/{n(pg.dailyCount)}D
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold text-slate-700 whitespace-nowrap">
                          {formatInr(pg.netExpectedRent)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-bold text-emerald-700 whitespace-nowrap">
                          {formatInr(pg.totalCollected)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold text-rose-600 whitespace-nowrap">
                          {formatInr(pg.totalPending)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-medium text-slate-600 whitespace-nowrap">
                          {formatInr(pg.buildingRentTotal)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-medium text-slate-600 whitespace-nowrap">
                          {formatInr(pg.workerSalariesPaid)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-medium text-slate-600 whitespace-nowrap">
                          {formatInr(pg.otherExpenses)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-bold text-slate-800 whitespace-nowrap">
                          {formatInr(pg.totalExpenses)}
                        </td>
                        <td className={`px-3 py-3.5 text-right font-bold whitespace-nowrap ${cashP >= 0 ? 'text-[#1d7af2]' : 'text-rose-700'}`}>
                          {formatInr(cashP)}
                        </td>
                        <td className={`px-3 py-3.5 text-right font-bold whitespace-nowrap ${projP >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {formatInr(projP)}
                        </td>
                        <td
                          className="px-4 py-3.5 text-center whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openBuildingRentModal(pg)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${
                              pg.buildingRented
                                ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <Settings size={11} />
                            <span>{pg.buildingRented ? formatCompact(pg.monthlyBuildingRent) : 'Own'}</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6-Month Revenue Trend */}
        <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm font-bold text-[#172033]">Revenue Trend (Last 6 Months)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedPgId === 'ALL'
                  ? 'Combined collections across your properties'
                  : 'Portfolio-wide 6-month collection trend'}
              </p>
            </div>
          </div>

          {monthlyHistory.length === 0 ? (
            <div className="py-14 text-center text-xs font-medium text-slate-400 border border-dashed border-slate-200 rounded-xl">
              No monthly history available yet.
            </div>
          ) : (
            <div className="overflow-x-auto -mx-1 px-1">
              <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-52 pt-6 min-w-[360px]">
              {monthlyHistory.map((item, idx) => {
                const rev = n(item.revenue)
                const heightPct = Math.max(rev > 0 ? 8 : 2, Math.round((rev / maxHistoryRevenue) * 100))
                return (
                  <div key={item.yearMonth || idx} className="flex flex-col items-center h-full justify-end gap-1.5 min-w-0">
                    <span className="text-[10px] font-bold text-slate-600 truncate max-w-full">
                      {formatCompact(rev)}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 bg-slate-100 rounded-t-xl flex items-end overflow-hidden">
                      <div
                        className="w-full bg-gradient-to-t from-[#1d7af2] to-[#4f9cf9] rounded-t-xl transition-all duration-500"
                        style={{ height: `${heightPct}%` }}
                        title={`${item.yearMonth}: ${formatInr(rev)} • ${Math.round(n(item.occupancy))}% occ`}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-700">{item.month}</span>
                    <span className="text-[10px] font-medium text-slate-400 hidden sm:block">
                      +{item.newJoinings || 0} / -{item.vacatedTenants || 0}
                    </span>
                  </div>
                )
              })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Building Rent Configuration Modal */}
      {rentModalPg && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !savingRent && setRentModalPg(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0b1220] text-white flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">Building Rent Settings</h3>
                <p className="text-[11px] text-blue-200 truncate">{rentModalPg.pgName}</p>
              </div>
              <button
                type="button"
                onClick={() => setRentModalPg(null)}
                disabled={savingRent}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveBuildingRent} className="p-5 space-y-4">
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rentFlag}
                  onChange={(e) => setRentFlag(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1d7af2] focus:ring-[#1d7af2]"
                />
                <div className="text-xs">
                  <span className="font-bold text-[#172033] block">This PG building is taken on rent</span>
                  <span className="text-slate-500">
                    When enabled, the configured monthly rent is included in expenses tally until a Building Rent expense is logged for that month.
                  </span>
                </div>
              </label>

              {rentFlag && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    Monthly Building Rent (₹)
                  </label>
                  <div className="relative flex items-center">
                    <IndianRupee size={15} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={rentAmount}
                      onChange={(e) => setRentAmount(e.target.value)}
                      placeholder="e.g. 85000"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-bold text-[#172033] outline-none focus:ring-2 focus:ring-[#1d7af2]/20 focus:border-[#1d7af2]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRentModalPg(null)}
                  disabled={savingRent}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRent}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1d7af2] hover:bg-[#1565d8] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingRent ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  <span>{savingRent ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
