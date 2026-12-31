import React, { useMemo, useState, useEffect, useRef } from 'react'
import AuthImage from '../components/AuthImage'
import { useNavigate } from 'react-router-dom'
import { useAppScope } from '../context/AppScopeContext'
import dayjs from 'dayjs'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import SEO from '../components/SEO'
import {
  Users,
  UserCheck,
  UserMinus,
  Search,
  Filter,
  ArrowRight,
  Phone,
  Calendar,
  Layers,
  MapPin,
  TrendingUp,
  CheckCircle2,
  X,
  Plus,
  Loader2,
  Building2,
  Briefcase,
  IndianRupee,
  User,
  Trash2,
  Edit2,
  Camera,
  MoreVertical,
  Clock,
  ShieldAlert,
  MessageSquare,
  Eye,
  Tag,
  ShieldCheck,
  ChevronDown,
  Check
} from 'lucide-react'
import {
  getWorkers,
  getApprovedPgs as getAllPgs,
  createWorker,
  updateWorker,
  updateWorkerStatus,
  deleteWorker,
  updateWorkerImage,
  recordWorkerSalary,
  getWorkerSalaryHistory,
  getPendingWorkerSalaries
} from '../api/ownerAuth'
import CustomDropdown from '../components/CustomDropdown'
import ConfirmModal from '../components/ConfirmModal'

/* =====================================================
   CONSTANTS & HELPERS
===================================================== */
const ROLES = ['MANAGER', 'SUPERVISOR', 'MAINTENANCE', 'COOK']
const STATUSES = ['ACTIVE', 'INACTIVE', 'ON_LEAVE']
const GENDERS = ['MALE', 'FEMALE', 'OTHER']
const PAYMENT_MODES = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
]

const getPaymentModeLabel = (value) =>
  PAYMENT_MODES.find((m) => m.value === value)?.label || value || 'Cash'

function PaymentModeDropdown({ value, onChange, disabled = false }) {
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

  const selected = PAYMENT_MODES.find((m) => m.value === value) || PAYMENT_MODES[0]

  return (
    <div ref={ref} className={`relative ${open ? 'z-30' : 'z-10'}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Payment Mode"
        className={`w-full min-h-[34px] flex items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-[#172033] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? 'border-[#1d7af2] ring-2 ring-[#1d7af2]/15'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <span className="truncate">{selected.label}</span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#1d7af2]' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Payment Mode"
          className="absolute right-0 min-w-full sm:left-0 sm:right-0 top-full mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10 ring-1 ring-slate-900/5 max-h-56 overflow-y-auto"
        >
          {PAYMENT_MODES.map((opt) => {
            const active = opt.value === value
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`w-full min-h-[36px] sm:min-h-[34px] flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#eaf3ff] font-semibold text-[#1d7af2]'
                      : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Check size={14} className="shrink-0 text-[#1d7af2]" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.managemypg.com/managemypg'

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(s => s[0]?.toUpperCase())
    .join('') || '?'

const getFullImageUrl = (path) => {
  if (!path) return null
  return path.startsWith('http') ? path : `${API_BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

/* =====================================================
   SUB-COMPONENTS
===================================================== */
function TopStat({ label, value, icon: Icon, colorClass = 'text-[#1d7af2]', bgClass = 'bg-[#eaf3ff]' }) {
  return (
    <div className="bg-white p-2.5 sm:p-3 lg:p-3.5 rounded-xl border border-[#e7edf5] shadow-sm flex items-center gap-2.5 sm:gap-3 hover:shadow-md transition-all cursor-default min-w-0 h-full">
      <div className={`h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10 rounded-xl ${bgClass} ${colorClass} flex items-center justify-center shrink-0`}>
        {React.isValidElement(Icon) ? Icon : <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px] lg:w-5 lg:h-5 stroke-[2.2]" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[8px] sm:text-[8.5px] lg:text-[9px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest truncate mb-0.5">{label}</div>
        <div className="text-sm sm:text-base lg:text-lg font-black text-slate-900 leading-tight truncate">{value}</div>
      </div>
    </div>
  )
}

function FilterPill({ active, onClick, label, icon: Icon, activeClass }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all ${
        active
          ? `${activeClass} shadow-sm`
          : 'bg-white border-slate-200/80 text-slate-500 hover:border-slate-300 hover:text-slate-800'
      }`}
    >
      <Icon size={13} strokeWidth={2.5} />
      {label}
    </button>
  )
}

function WorkerAvatar({ name, profileImageUrl, status, size = "w-12 h-12" }) {
  const [imageError, setImageError] = useState(false)

  useEffect(() => {
    setImageError(false)
  }, [profileImageUrl])

  const fullImageUrl = getFullImageUrl(profileImageUrl)

  return (
    <div className={`shrink-0 relative ${size} rounded-2xl border shadow-sm overflow-hidden bg-[#1d7af2] text-white border-[#1565d8] flex items-center justify-center`}>
      {fullImageUrl && !imageError ? (
        <AuthImage
          src={fullImageUrl}
          alt={name}
          className="absolute inset-0 h-full w-full object-cover"
          fallback={<span className="text-xs sm:text-sm font-black uppercase tracking-tight">{getInitials(name)}</span>}
        />
      ) : (
        <span className="text-xs sm:text-sm font-black uppercase tracking-tight">{getInitials(name)}</span>
      )}
    </div>
  )
}

/* =====================================================
   MAIN WORKERS PAGE COMPONENT
===================================================== */
export default function Workers() {
  const navigate = useNavigate()
  const { activePgId: pgId, setActivePgId } = useAppScope()

  const [pgs, setPgs] = useState([])
  const [workers, setWorkers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingWorker, setEditingWorker] = useState(null)
  const [workerToDelete, setWorkerToDelete] = useState(null)
  const [salaryWorker, setSalaryWorker] = useState(null)
  const [salaryHistory, setSalaryHistory] = useState([])
  const [pendingSalaries, setPendingSalaries] = useState([])
  const [loadingPendingSalaries, setLoadingPendingSalaries] = useState(false)
  const [loadingSalaries, setLoadingSalaries] = useState(false)
  const [payingSalary, setPayingSalary] = useState(false)
  const currentSalaryMonth = dayjs().format('YYYY-MM')
  const [salaryForm, setSalaryForm] = useState({
    salaryMonth: currentSalaryMonth,
    amount: '',
    paidDate: dayjs().format('YYYY-MM-DD'),
    paymentMethod: 'CASH',
    remarks: ''
  })

  const fetchPendingSalaries = async (targetPgId = pgId) => {
    if (!targetPgId) {
      setPendingSalaries([])
      return
    }
    setLoadingPendingSalaries(true)
    try {
      const list = await getPendingWorkerSalaries(targetPgId, currentSalaryMonth)
      setPendingSalaries(Array.isArray(list) ? list : [])
    } catch {
      setPendingSalaries([])
    } finally {
      setLoadingPendingSalaries(false)
    }
  }

  const getRemainingForMonth = (worker, history, month) => {
    const monthlySalary = Math.max(0, Number(worker?.salary || 0))
    const trimmedMonth = (month || '').trim()
    const alreadyPaid = (Array.isArray(history) ? history : [])
      .filter((p) => (p.salaryMonth || '').trim() === trimmedMonth)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)
    const remaining = Math.max(0, Number((monthlySalary - alreadyPaid).toFixed(2)))
    return {
      monthlySalary,
      alreadyPaid: Number(alreadyPaid.toFixed(2)),
      remaining,
      isFullyPaid: monthlySalary > 0 && remaining <= 0,
    }
  }

  const salarySummary = useMemo(
    () => getRemainingForMonth(salaryWorker, salaryHistory, salaryForm.salaryMonth),
    [salaryWorker, salaryHistory, salaryForm.salaryMonth]
  )

  const parsedSalaryAmount = parseFloat(salaryForm.amount)
  const salaryAmountError = useMemo(() => {
    if (!salaryWorker || loadingSalaries) return ''
    if (salarySummary.monthlySalary <= 0) {
      return 'Monthly salary is not set for this worker. Please update the worker profile first.'
    }
    if (salarySummary.isFullyPaid) {
      return `Salary for ${salaryForm.salaryMonth} is already fully paid (₹${salarySummary.monthlySalary.toLocaleString('en-IN')}).`
    }
    if (salaryForm.amount === '') return ''
    if (!Number.isFinite(parsedSalaryAmount) || parsedSalaryAmount <= 0) {
      return 'Enter a valid payout amount greater than ₹0.'
    }
    if (parsedSalaryAmount > salarySummary.remaining + 0.0001) {
      return salarySummary.alreadyPaid > 0
        ? `Amount cannot exceed remaining pending salary of ₹${salarySummary.remaining.toLocaleString('en-IN')} for ${salaryForm.salaryMonth}.`
        : `Amount cannot exceed monthly salary of ₹${salarySummary.monthlySalary.toLocaleString('en-IN')}.`
    }
    return ''
  }, [salaryWorker, loadingSalaries, salarySummary, salaryForm.amount, salaryForm.salaryMonth, parsedSalaryAmount])

  const openSalaryModal = async (worker, overrideAmount = null, overrideMonth = null) => {
    const targetMonth = overrideMonth || currentSalaryMonth
    setSalaryWorker(worker)
    setSalaryHistory([])
    setSalaryForm({
      salaryMonth: targetMonth,
      amount: overrideAmount != null ? String(overrideAmount) : (worker.salary ? String(worker.salary) : ''),
      paidDate: dayjs().format('YYYY-MM-DD'),
      paymentMethod: 'CASH',
      remarks: ''
    })
    setLoadingSalaries(true)
    try {
      const list = await getWorkerSalaryHistory(worker.id)
      const safeList = Array.isArray(list) ? list : []
      setSalaryHistory(safeList)
      if (overrideAmount == null) {
        const { remaining } = getRemainingForMonth(worker, safeList, targetMonth)
        setSalaryForm((prev) => ({
          ...prev,
          amount: remaining > 0 ? String(remaining) : ''
        }))
      }
    } catch {
      setSalaryHistory([])
    } finally {
      setLoadingSalaries(false)
    }
  }

  const handlePaySalary = async (e) => {
    e.preventDefault()
    if (!salaryWorker || loadingSalaries) return
    if (salarySummary.monthlySalary <= 0) {
      toast.error('Monthly salary is not set for this worker')
      return
    }
    if (salarySummary.isFullyPaid) {
      toast.error(`Salary for ${salaryForm.salaryMonth} is already fully paid`)
      return
    }
    const amt = parseFloat(salaryForm.amount)
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error('Enter a valid payout amount')
      return
    }
    if (amt > salarySummary.remaining + 0.0001) {
      toast.error(
        salarySummary.alreadyPaid > 0
          ? `Amount cannot exceed remaining pending salary of ₹${salarySummary.remaining.toLocaleString('en-IN')}`
          : `Amount cannot exceed monthly salary of ₹${salarySummary.monthlySalary.toLocaleString('en-IN')}`
      )
      return
    }
    setPayingSalary(true)
    try {
      await recordWorkerSalary(salaryWorker.id, {
        salaryMonth: salaryForm.salaryMonth,
        amount: amt,
        paidDate: salaryForm.paidDate,
        paymentMethod: salaryForm.paymentMethod,
        remarks: salaryForm.remarks.trim() || undefined,
      })
      toast.success('Salary payout recorded and added to Expenses')
      const list = await getWorkerSalaryHistory(salaryWorker.id)
      const safeList = Array.isArray(list) ? list : []
      setSalaryHistory(safeList)
      const { remaining } = getRemainingForMonth(salaryWorker, safeList, salaryForm.salaryMonth)
      setSalaryForm((prev) => ({
        ...prev,
        amount: remaining > 0 ? String(remaining) : '',
        remarks: ''
      }))
      fetchPendingSalaries(pgId)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to record salary payout')
    } finally {
      setPayingSalary(false)
    }
  }
  const [submitting, setSubmitting] = useState(false)

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    role: 'MAINTENANCE',
    salary: '',
    joiningDate: dayjs().format('YYYY-MM-DD'),
    gender: 'MALE',
    address: '',
    aadhaarNumber: ''
  })
  const [selectedFile, setSelectedFile] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        const pgsData = await getAllPgs()
        if (cancelled) return

        const finalPgs = Array.isArray(pgsData)
          ? pgsData
          : Array.isArray(pgsData?.data)
            ? pgsData.data
            : []
        setPgs(finalPgs)

        if (finalPgs.length > 0) {
          if (!pgId || !finalPgs.some(p => p.id === pgId)) {
            setActivePgId(finalPgs[0].id)
            return
          }
        } else if (pgId) {
          setActivePgId('')
          setLoading(false)
          return
        }

        if (!pgId) setLoading(false)
      } catch (e) {
        if (!cancelled) {
          console.error('Failed to load worker property options', e)
          if (!pgId) setLoading(false)
        }
      }
    }
    init()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (pgId) {
      fetchWorkers()
      fetchPendingSalaries(pgId)
    }
  }, [pgId, roleFilter, statusFilter])

  async function fetchWorkers() {
    try {
      setLoading(true)
      const params = {}
      if (roleFilter !== 'ALL') params.role = roleFilter
      if (statusFilter !== 'ALL') params.status = statusFilter

      const res = await getWorkers(pgId, params)
      setWorkers(res.data || [])
    } catch (e) {
      toast.error('Failed to fetch workers')
    } finally {
      setLoading(false)
    }
  }

  const filteredWorkers = useMemo(() => {
    if (!searchQuery.trim()) return workers
    const q = searchQuery.toLowerCase()
    return workers.filter(w =>
      (w.fullName || '').toLowerCase().includes(q) ||
      (w.mobileNumber || '').includes(q) ||
      (w.role || '').toLowerCase().includes(q)
    )
  }, [workers, searchQuery])

  const stats = useMemo(() => {
    return {
      total: workers.length,
      active: workers.filter(w => w.status === 'ACTIVE').length,
      onLeave: workers.filter(w => w.status === 'ON_LEAVE').length,
      inactive: workers.filter(w => w.status === 'INACTIVE').length,
    }
  }, [workers])

  const isLoginRole = (role) => role === 'SUPERVISOR' || role === 'MANAGER'
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    if (!formData.fullName || !formData.mobileNumber || !formData.salary) {
      toast.error('Please fill all required fields')
      return
    }
    const trimmedEmail = (formData.email || '').trim().toLowerCase()
    if (isLoginRole(formData.role) && !trimmedEmail) {
      toast.error('Email address is required for Supervisor and Manager roles')
      return
    }
    if (trimmedEmail && !emailRegex.test(trimmedEmail)) {
      toast.error('Please enter a valid email address')
      return
    }

    setSubmitting(true)
    try {
      const payload = { ...formData, email: trimmedEmail || null, pgId, salary: parseFloat(formData.salary) }
      await createWorker(payload, selectedFile)
      toast.success('Worker registered successfully')
      setShowAddModal(false)
      resetForm()
      fetchWorkers()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to add worker')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    const trimmedEmail = (formData.email || '').trim().toLowerCase()
    if (isLoginRole(formData.role) && !trimmedEmail) {
      toast.error('Email address is required for Supervisor and Manager roles')
      return
    }
    if (trimmedEmail && !emailRegex.test(trimmedEmail)) {
      toast.error('Please enter a valid email address')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        fullName: formData.fullName,
        email: trimmedEmail || null,
        role: formData.role,
        salary: parseFloat(formData.salary),
        address: formData.address
      }
      await updateWorker(editingWorker.id, payload)
      if (selectedFile) {
        await updateWorkerImage(editingWorker.id, selectedFile)
      }
      toast.success('Worker details updated')
      setEditingWorker(null)
      resetForm()
      fetchWorkers()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update worker')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (workerId, newStatus) => {
    try {
      await updateWorkerStatus(workerId, newStatus)
      toast.success(`Status updated to ${newStatus}`)
      fetchWorkers()
    } catch (e) {
      toast.error('Failed to update status')
    }
  }

  const handleDelete = async () => {
    try {
      await deleteWorker(workerToDelete.id)
      toast.success('Worker deactivated successfully')
      setWorkerToDelete(null)
      fetchWorkers()
    } catch (e) {
      toast.error('Failed to deactivate worker')
    }
  }

  const resetForm = () => {
    setFormData({
      fullName: '',
      mobileNumber: '',
      email: '',
      role: 'MAINTENANCE',
      salary: '',
      joiningDate: dayjs().format('YYYY-MM-DD'),
      gender: 'MALE',
      address: '',
      aadhaarNumber: ''
    })
    setSelectedFile(null)
  }

  const openEdit = (worker) => {
    setEditingWorker(worker)
    setFormData({
      fullName: worker.fullName || '',
      mobileNumber: worker.mobileNumber || '',
      email: worker.email || '',
      role: worker.role || 'MAINTENANCE',
      salary: worker.salary || '',
      joiningDate: worker.joiningDate || dayjs().format('YYYY-MM-DD'),
      gender: worker.gender || 'MALE',
      address: worker.address || '',
      aadhaarNumber: ''
    })
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO
        title="Worker Management - Staff Roster"
        description="Manage your PG staff, track roles, salaries, and work statuses across all PG properties."
      />

      {/* STICKY HEADER & PORTFOLIO METRICS */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="shrink-0">
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                <Briefcase size={14} />
                <span>Personnel Roster</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5 whitespace-nowrap">
                Staff & Workers
              </h1>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
              <TopStat label="Total Staff" value={stats.total} icon={Users} />
              <TopStat label="Active" value={stats.active} icon={UserCheck} colorClass="text-emerald-600" bgClass="bg-emerald-50" />
              <TopStat label="Inactive" value={stats.inactive} icon={UserMinus} colorClass="text-rose-600" bgClass="bg-rose-50" />
              <TopStat label="On Leave" value={stats.onLeave} icon={Clock} colorClass="text-amber-600" bgClass="bg-amber-50" />
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">

        {/* TOOLBAR: PROPERTY SCOPE, SEARCH, ROLE & STATUS FILTERS */}
        <div className="bg-white rounded-2xl border border-[#e7edf5] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3.5">
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
            <CustomDropdown
              label="Property Scope"
              value={pgId || ''}
              options={pgs.map(pg => ({ id: pg.id, label: pg.pgName }))}
              onChange={(val) => setActivePgId(val)}
              icon={Building2}
              className="w-full sm:w-56 shrink-0"
            />

            <div className="relative flex-1 min-w-0">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-[#172033] placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X size={14} />
                </button>
              )}
            </div>

            <CustomDropdown
              label="Staff Role"
              value={roleFilter}
              options={[
                { id: 'ALL', label: 'All Roles' },
                ...ROLES.map(r => ({ id: r, label: r }))
              ]}
              onChange={setRoleFilter}
              icon={Tag}
              className="w-full sm:w-48 shrink-0"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <FilterPill
                label="Active"
                icon={UserCheck}
                active={statusFilter === 'ACTIVE'}
                onClick={() => setStatusFilter(statusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
                activeClass="bg-[#168a58] border-[#168a58] text-white"
              />
              <FilterPill
                label="Inactive"
                icon={UserMinus}
                active={statusFilter === 'INACTIVE'}
                onClick={() => setStatusFilter(statusFilter === 'INACTIVE' ? 'ALL' : 'INACTIVE')}
                activeClass="bg-[#0b1220] border-[#0b1220] text-white"
              />
              <FilterPill
                label="On Leave"
                icon={Clock}
                active={statusFilter === 'ON_LEAVE'}
                onClick={() => setStatusFilter(statusFilter === 'ON_LEAVE' ? 'ALL' : 'ON_LEAVE')}
                activeClass="bg-[#c27a0c] border-[#c27a0c] text-white"
              />
            </div>

            <button
              onClick={() => { resetForm(); setShowAddModal(true); }}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#1d7af2] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1565d8] transition-all shadow-[0_4px_12px_rgba(29,122,242,0.25)] active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Plus size={15} /> Add Staff
            </button>
          </div>
        </div>

        {/* PENDING SALARIES BANNER */}
        {!loadingPendingSalaries && pendingSalaries.length > 0 && (
          <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0">
                  <IndianRupee size={15} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Pending Salaries • {dayjs(`${currentSalaryMonth}-01`).format('MMM YYYY')}
                  </h3>
                  <p className="text-xs font-medium text-amber-800">
                    {pendingSalaries.length} active {pendingSalaries.length === 1 ? 'worker has' : 'workers have'} unpaid salary totaling ₹
                    {pendingSalaries.reduce((sum, item) => sum + Number(item.pendingAmount || 0), 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {pendingSalaries.map((item) => {
                const matchedWorker = workers.find(w => w.id === item.workerId) || {
                  id: item.workerId,
                  fullName: item.workerName,
                  role: item.workerRole,
                  salary: item.monthlySalary,
                }
                return (
                  <div
                    key={item.workerId}
                    className="flex items-center justify-between gap-3 bg-white rounded-xl border border-amber-200/80 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#172033] truncate">{item.workerName}</div>
                      <div className="text-[11px] font-medium text-slate-500">
                        {item.workerRole || 'Staff'} • {item.status === 'PARTIALLY_PAID' ? `Paid ₹${Number(item.paidAmount || 0).toLocaleString('en-IN')} of ₹${Number(item.monthlySalary || 0).toLocaleString('en-IN')}` : `Due ₹${Number(item.pendingAmount || 0).toLocaleString('en-IN')}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openSalaryModal(matchedWorker, item.pendingAmount, item.salaryMonth)}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Pay ₹{Number(item.pendingAmount || 0).toLocaleString('en-IN')}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* WORKERS GRID */}
        <div>
          {loading && workers.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(255px,1fr))] gap-4" role="status" aria-label="Loading workers">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm h-56 animate-pulse">
                  <div className="flex items-center gap-3.5 mb-5">
                    <div className="h-12 w-12 rounded-2xl bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 rounded bg-slate-100" />
                      <div className="h-2.5 w-1/3 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="space-y-3 rounded-xl bg-slate-50 p-3">
                    <div className="h-2.5 w-full rounded bg-slate-100" />
                    <div className="h-2.5 w-4/5 rounded bg-slate-100" />
                    <div className="h-2.5 w-3/4 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredWorkers.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white rounded-2xl border-2 border-dashed border-slate-200 py-24 text-center px-6 shadow-sm"
                >
                  <div className="mx-auto w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mb-6 border border-slate-100">
                    <Briefcase size={36} />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">No Staff Members Found</h3>
                  <p className="mt-2 text-[10px] font-black text-slate-400 uppercase tracking-widest max-w-sm mx-auto">
                    Try adjusting search or role filters, or add a new staff member.
                  </p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(255px,1fr))] gap-4">
                  {filteredWorkers.map(worker => (
                    <motion.div
                      key={worker.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      onClick={() => openEdit(worker)}
                      className="group bg-white rounded-2xl border border-[#e7edf5] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-lg hover:border-[#cce1fb] transition-all duration-300 flex flex-col justify-between cursor-pointer relative overflow-hidden h-full"
                    >
                    <div>
                      {/* CARD HEADER: AVATAR, NAME & ROLE */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <WorkerAvatar
                            name={worker.fullName}
                            profileImageUrl={worker.profileImageUrl}
                            status={worker.status}
                          />
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-[#172033] uppercase tracking-tight truncate leading-tight group-hover:text-[#1d7af2] transition-colors">
                              {worker.fullName}
                            </h3>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest bg-[#eaf3ff] text-[#1d7af2] border border-[#cce1fb]">
                                {worker.role}
                              </span>
                            </div>
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest border shrink-0 ${
                          worker.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                          worker.status === 'ON_LEAVE' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                          'bg-slate-100 text-slate-500 border-slate-200'
                        }`}>
                          {worker.status === 'ACTIVE' ? 'Active' : worker.status === 'INACTIVE' ? 'Inactive' : 'On Leave'}
                        </span>
                      </div>

                      {/* CONTACT & SALARY PANE */}
                      <div className="space-y-2 bg-slate-50/70 p-3 rounded-xl border border-slate-100 mb-4">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Mobile</span>
                          <span className="font-black text-slate-900">{worker.mobileNumber}</span>
                        </div>
                        {worker.email && (
                          <div className="flex items-center justify-between text-[11px] gap-2">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest shrink-0">Email</span>
                            <span className="font-bold text-slate-700 truncate">{worker.email}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Monthly Salary</span>
                          <span className="font-black text-emerald-600">₹{worker.salary?.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Joining Date</span>
                          <span className="font-bold text-slate-700">{dayjs(worker.joiningDate).format('DD MMM YYYY')}</span>
                        </div>
                      </div>
                    </div>

                    {/* ACTION CONTROLS */}
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex-1 flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/60">
                        {['ACTIVE', 'INACTIVE', 'ON_LEAVE'].map(s => (
                          <button
                            key={s}
                            onClick={() => handleStatusChange(worker.id, s)}
                            className={`flex-1 py-1 rounded-lg text-[7px] font-black uppercase tracking-widest transition-all ${
                              worker.status === s
                                ? 'bg-white text-[#1d7af2] shadow-2xs'
                                : 'text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            {s === 'ACTIVE' ? 'Act' : s === 'INACTIVE' ? 'Inact' : 'Leave'}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => openSalaryModal(worker)}
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all cursor-pointer"
                        title="Pay Salary & History"
                      >
                        <IndianRupee size={15} />
                      </button>

                      <button
                        onClick={() => openEdit(worker)}
                        className="p-2 text-slate-400 hover:text-[#1d7af2] hover:bg-[#eaf3ff] rounded-xl transition-all cursor-pointer"
                        title="Edit Details"
                      >
                        <Edit2 size={15} />
                      </button>

                      <button
                        onClick={() => setWorkerToDelete(worker)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                        title="Deactivate"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Right Slide-Over Drawer - Add / Edit Staff */}
      <AnimatePresence>
        {(showAddModal || editingWorker) && (
          <div className="fixed inset-0 z-[100] overflow-hidden">
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setShowAddModal(false); setEditingWorker(null); }}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            />

            {/* Slide-Over Drawer Panel */}
            <div className="fixed inset-y-0 right-0 w-full flex justify-end pointer-events-none">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="pointer-events-auto w-full sm:max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200 relative z-10"
                onClick={e => e.stopPropagation()}
              >
                {/* Drawer Header */}
                <div className="px-6 py-5 bg-[#0b1220] text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-[#1d7af2] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Briefcase size={20} strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black uppercase tracking-tight text-white truncate">
                        {editingWorker ? 'Update Staff Member' : 'Add Staff Member'}
                      </h3>
                      <p className="text-[10px] font-black text-[#7dd3fc] uppercase tracking-widest mt-0.5 truncate">
                        {editingWorker ? 'Update staff details' : 'Add new staff member'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => { setShowAddModal(false); setEditingWorker(null); }}
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0 ml-2"
                    title="Close"
                  >
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>

                {/* Drawer Form Body */}
                <form onSubmit={editingWorker ? handleEditSubmit : handleAddSubmit} className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar bg-[#f4f7fb]">
                    
                    {/* PROFILE PHOTO CARD */}
                    <div className="bg-white p-5 rounded-2xl border border-[#e7edf5] shadow-xs flex flex-col items-center justify-center">
                      <div className="relative group">
                        <div className="w-20 h-20 rounded-2xl bg-[#eaf3ff] border border-[#cce1fb] shadow-xs flex items-center justify-center overflow-hidden">
                          {selectedFile ? (
                            <img src={URL.createObjectURL(selectedFile)} className="w-full h-full object-cover" alt="Preview" />
                          ) : editingWorker?.profileImageUrl ? (
                            <AuthImage src={editingWorker.profileImageUrl} className="w-full h-full object-cover" alt="Profile" fallback={<User size={32} className="text-[#1d7af2]" />} />
                          ) : (
                            <User size={32} className="text-[#1d7af2]" />
                          )}
                        </div>
                        <label className="absolute -bottom-1 -right-1 w-8 h-8 bg-[#0b1220] text-white rounded-xl shadow-md border-2 border-white flex items-center justify-center cursor-pointer hover:bg-[#1d7af2] transition-all">
                          <Camera size={14} />
                          <input
                            type="file"
                            hidden
                            accept="image/*"
                            onChange={(e) => setSelectedFile(e.target.files[0])}
                          />
                        </label>
                      </div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-2.5">
                        Profile Photo (Optional)
                      </p>
                    </div>

                    {/* PERSONAL & WORK DETAILS */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight border-b border-slate-100 pb-3">
                        Staff Details
                      </h4>

                      <FormInput
                        label="Full Name"
                        value={formData.fullName}
                        onChange={v => setFormData({...formData, fullName: v})}
                        placeholder="e.g. Ramesh Kumar"
                        required
                      />

                      <FormInput
                        label="Mobile Number"
                        value={formData.mobileNumber}
                        onChange={v => setFormData({...formData, mobileNumber: v.replace(/\D/g, '').slice(0, 10)})}
                        placeholder="10-digit phone number"
                        disabled={!!editingWorker}
                        required
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <CustomDropdown
                          label="Staff Role"
                          value={formData.role}
                          options={ROLES.map(r => ({ id: r, label: r }))}
                          onChange={v => setFormData({...formData, role: v})}
                          icon={Briefcase}
                          className="w-full"
                          labelBg="bg-white"
                        />

                        <CustomDropdown
                          label="Gender"
                          value={formData.gender}
                          options={GENDERS.map(g => ({ id: g, label: g }))}
                          onChange={v => setFormData({...formData, gender: v})}
                          icon={User}
                          className="w-full"
                          labelBg="bg-white"
                        />
                      </div>

                      <div>
                        <FormInput
                          label={isLoginRole(formData.role) ? 'Email Address' : 'Email Address (Optional)'}
                          type="email"
                          value={formData.email}
                          onChange={v => setFormData({...formData, email: v.trim()})}
                          placeholder={isLoginRole(formData.role) ? 'Required for mobile app OTP login' : 'worker@example.com'}
                          required={isLoginRole(formData.role)}
                        />
                        {isLoginRole(formData.role) && (
                          <p className="mt-1.5 text-[10px] font-semibold text-indigo-600">
                            Required so this {formData.role.toLowerCase()} can verify via email OTP and sign in on the ManageMyPG mobile app only.
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormInput
                          label="Monthly Salary (₹)"
                          type="number"
                          value={formData.salary}
                          onChange={v => setFormData({...formData, salary: v})}
                          placeholder="e.g. 15000"
                          required
                        />

                        <FormInput
                          label="Joining Date"
                          type="date"
                          value={formData.joiningDate}
                          onChange={v => setFormData({...formData, joiningDate: v})}
                          disabled={!!editingWorker}
                          required
                        />
                      </div>

                      {!editingWorker && (
                        <FormInput
                          label="Aadhaar Number"
                          value={formData.aadhaarNumber}
                          onChange={v => setFormData({...formData, aadhaarNumber: v.replace(/\D/g, '').slice(0, 12)})}
                          placeholder="12-digit Aadhaar number"
                          required
                        />
                      )}

                      <FormInput
                        label="Residential Address"
                        value={formData.address}
                        onChange={v => setFormData({...formData, address: v})}
                        placeholder="Full home / permanent address"
                        required
                      />
                    </div>
                  </div>

                  {/* Drawer Fixed Footer Bar */}
                  <div className="p-4 bg-white border-t border-slate-200/80 shrink-0 flex items-center justify-between gap-3 shadow-lg">
                    <button
                      type="button"
                      onClick={() => { setShowAddModal(false); setEditingWorker(null); }}
                      className="flex-1 py-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-[9.5px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all cursor-pointer text-center"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-[2] py-3 bg-[#1d7af2] text-white rounded-xl text-[9.5px] font-black uppercase tracking-widest hover:bg-[#1565d8] transition-all disabled:opacity-40 shadow-xs active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer text-center"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      {submitting ? 'Saving...' : (editingWorker ? 'Save Updates' : 'Register Staff')}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmModal
        open={!!workerToDelete}
        title="Deactivate Staff Member"
        message={`Are you sure you want to deactivate ${workerToDelete?.fullName}? This staff member will be moved to INACTIVE status.`}
        confirmText="Deactivate"
        onConfirm={handleDelete}
        onCancel={() => setWorkerToDelete(null)}
      />

      {/* WORKER SALARY PAYOUT & HISTORY MODAL */}
      {salaryWorker && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300">
                  <IndianRupee size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">Salary Payout — {salaryWorker.fullName}</h3>
                  <p className="text-[11px] text-slate-300 truncate">
                    {salaryWorker.role} • Auto-syncs to PG Expenses
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSalaryWorker(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              <form onSubmit={handlePaySalary} className="space-y-3 bg-[#f8fafc] border border-slate-200/80 rounded-xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#172033]">Record New Payout</div>
                  {salarySummary.isFullyPaid && !loadingSalaries && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      Fully Paid
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-white border border-slate-200/80 p-2.5 text-center">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-slate-400 truncate">Monthly Salary</div>
                    <div className="text-xs font-extrabold text-[#172033] truncate">
                      ₹{salarySummary.monthlySalary.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="min-w-0 border-x border-slate-100 px-1">
                    <div className="text-[10px] font-semibold text-slate-400 truncate">
                      Paid ({salaryForm.salaryMonth || '—'})
                    </div>
                    <div className="text-xs font-extrabold text-emerald-700 truncate">
                      {loadingSalaries ? '—' : `₹${salarySummary.alreadyPaid.toLocaleString('en-IN')}`}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-slate-400 truncate">Pending</div>
                    <div className={`text-xs font-extrabold truncate ${
                      salarySummary.isFullyPaid ? 'text-emerald-600' : 'text-amber-600'
                    }`}>
                      {loadingSalaries ? '—' : `₹${salarySummary.remaining.toLocaleString('en-IN')}`}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Salary Month *</label>
                    <input
                      type="month"
                      value={salaryForm.salaryMonth}
                      onChange={(e) => {
                        const nextMonth = e.target.value
                        const { remaining } = getRemainingForMonth(salaryWorker, salaryHistory, nextMonth)
                        setSalaryForm((prev) => ({
                          ...prev,
                          salaryMonth: nextMonth,
                          amount: remaining > 0 ? String(remaining) : ''
                        }))
                      }}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#172033] outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      min="0.01"
                      max={salarySummary.remaining > 0 ? salarySummary.remaining : undefined}
                      step="0.01"
                      value={salaryForm.amount}
                      disabled={loadingSalaries || salarySummary.isFullyPaid || salarySummary.monthlySalary <= 0}
                      onChange={(e) => setSalaryForm({ ...salaryForm, amount: e.target.value })}
                      required
                      className={`w-full rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-[#172033] outline-none transition-colors disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed ${
                        salaryAmountError
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                          : 'border-slate-200 focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/15'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Paid Date</label>
                    <input
                      type="date"
                      value={salaryForm.paidDate}
                      onChange={(e) => setSalaryForm({ ...salaryForm, paidDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#172033] outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Payment Mode</label>
                    <PaymentModeDropdown
                      value={salaryForm.paymentMethod}
                      onChange={(val) => setSalaryForm({ ...salaryForm, paymentMethod: val })}
                      disabled={payingSalary}
                    />
                  </div>
                </div>

                {salaryAmountError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                    {salaryAmountError}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Remarks (Optional)</label>
                  <input
                    type="text"
                    maxLength={500}
                    value={salaryForm.remarks}
                    onChange={(e) => setSalaryForm({ ...salaryForm, remarks: e.target.value })}
                    placeholder="e.g. Full salary / advance"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#172033] outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={
                    payingSalary ||
                    loadingSalaries ||
                    salarySummary.monthlySalary <= 0 ||
                    salarySummary.isFullyPaid ||
                    !!salaryAmountError ||
                    !Number.isFinite(parsedSalaryAmount) ||
                    parsedSalaryAmount <= 0
                  }
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {payingSalary ? <Loader2 size={14} className="animate-spin" /> : <IndianRupee size={14} />}
                  <span>{payingSalary ? 'Recording...' : 'Pay & Add to Expenses'}</span>
                </button>
              </form>

              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#172033]">Payout History</div>
                {loadingSalaries ? (
                  <div className="py-6 flex items-center justify-center text-xs text-slate-500 gap-2">
                    <Loader2 size={15} className="animate-spin text-[#1d7af2]" /> Loading payouts...
                  </div>
                ) : salaryHistory.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    No salary payouts recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                    {salaryHistory.map((p) => (
                      <div key={p.id} className="p-3 bg-white flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-[#172033]">
                            {p.salaryMonth} • <span className="text-slate-500 font-semibold">{getPaymentModeLabel(p.paymentMethod)}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Paid {p.paidDate ? dayjs(p.paidDate).format('DD MMM YYYY') : '—'}
                            {p.remarks ? ` • ${p.remarks}` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-black text-emerald-700">₹{Number(p.amount || 0).toLocaleString('en-IN')}</div>
                          {p.expenseId && (
                            <span className="text-[10px] font-semibold text-indigo-600">Synced to Expense</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function FormInput({ label, value, onChange, type = 'text', placeholder, required, disabled }) {
  return (
    <div className="space-y-1 min-w-0">
      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{label} {required && '*'}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className="w-full min-w-0 max-w-full box-border bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-4 py-2.5 text-xs font-bold text-[#172033] outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all placeholder:text-slate-300 disabled:opacity-50"
      />
    </div>
  )
}
