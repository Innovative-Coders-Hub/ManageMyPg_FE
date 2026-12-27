import React, { useEffect, useMemo, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import {
  MessageSquarePlus,
  Plus,
  Search,
  Phone,
  MessageCircle,
  Edit3,
  Trash2,
  UserPlus,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  X,
  Building2,
  BedDouble,
  IndianRupee,
  RefreshCw,
  ArrowUpRight,
  Users
} from 'lucide-react'
import SEO from '../components/SEO'
import ConfirmModal from '../components/ConfirmModal'
import CustomDropdown from '../components/CustomDropdown'
import { useAppScope } from '../context/AppScopeContext'
import { getApprovedPgs as getAllPgs } from '../api/ownerDashboardApi'
import {
  getEnquiriesByPg,
  getEnquirySummary,
  createEnquiry,
  updateEnquiry,
  updateEnquiryStatus,
  deleteEnquiry
} from '../api/enquiryApi'

const SOURCE_OPTIONS = [
  { value: 'WALK_IN', label: 'Walk-in' },
  { value: 'PHONE_CALL', label: 'Phone Call' },
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'GOOGLE_MAPS', label: 'Google Maps' },
  { value: 'WEBSITE', label: 'Website' },
  { value: 'OTHER', label: 'Other' }
]

const STATUS_OPTIONS = [
  { value: 'NEW', label: 'New', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'FOLLOW_UP', label: 'Follow-Up', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'INTERESTED', label: 'Interested', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'CONVERTED', label: 'Converted', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'LOST', label: 'Lost', badge: 'bg-slate-100 text-slate-600 border-slate-200' }
]

const FILTER_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'DUE', label: 'Due / Overdue' },
  { id: 'OPEN', label: 'Open' },
  { id: 'INTERESTED', label: 'Interested' },
  { id: 'CONVERTED', label: 'Converted' },
  { id: 'LOST', label: 'Lost' }
]

const STAY_OPTIONS = [
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' }
]

const ROOM_TYPE_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: 'AC', label: 'AC' },
  { value: 'NON_AC', label: 'NON AC' }
]

const SHARING_OPTIONS = [
  { value: '', label: 'Not specified' },
  ...[1, 2, 3, 4, 5, 6].map(n => ({ value: String(n), label: `${n} Sharing` }))
]

const getSourceLabel = value =>
  SOURCE_OPTIONS.find(o => o.value === value)?.label || 'Walk-in'

const getStatusMeta = value =>
  STATUS_OPTIONS.find(o => o.value === value) || STATUS_OPTIONS[0]

const formatRoomType = value =>
  value === 'NON_AC' ? 'NON AC' : value || ''

const emptyForm = () => ({
  name: '',
  mobileNumber: '',
  source: 'WALK_IN',
  roomType: '',
  sharing: '',
  memberCount: '1',
  stayType: 'MONTHLY',
  quotedRent: '',
  followUpDate: dayjs().add(1, 'day').format('YYYY-MM-DD'),
  expectedJoiningDate: '',
  status: 'NEW',
  notes: ''
})

function StatTile({ label, value, icon: Icon, tone = 'blue', active, onClick }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    amber: 'bg-amber-50 text-amber-600 border-amber-200',
    red: 'bg-rose-50 text-rose-600 border-rose-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200'
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border bg-white text-left transition-all cursor-pointer w-full ${
        active
          ? 'border-[#1d7af2] ring-2 ring-[#1d7af2]/15 shadow-md'
          : 'border-[#e7edf5] hover:border-slate-300 shadow-[0_2px_10px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-2xl font-black text-slate-900 mt-0.5">{value}</p>
      </div>
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tones[tone]}`}>
        <Icon className="w-5 h-5" />
      </div>
    </button>
  )
}

export default function Enquiries() {
  const navigate = useNavigate()
  const { activePgId, setActivePgId } = useAppScope()
  const [pgs, setPgs] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [summary, setSummary] = useState({
    totalOpen: 0,
    dueToday: 0,
    overdue: 0,
    interested: 0,
    converted: 0,
    lost: 0
  })
  const [activeFilter, setActiveFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Modal state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const selectedPg = useMemo(
    () => pgs.find(p => String(p.id) === String(activePgId)) || null,
    [pgs, activePgId]
  )

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const list = await getAllPgs()
        const arr = Array.isArray(list) ? list : list?.data || []
        if (!mounted) return
        setPgs(arr)
        if (!activePgId && arr.length > 0) {
          setActivePgId(arr[0].id)
        }
      } catch {
        toast.error('Unable to load PG list')
      }
    })()
    return () => {
      mounted = false
    }
  }, [activePgId, setActivePgId])

  const loadData = useCallback(async (isRefresh = false) => {
    if (!activePgId) {
      setLoading(false)
      setEnquiries([])
      return
    }
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    try {
      const [list, stats] = await Promise.all([
        getEnquiriesByPg(activePgId, { filter: activeFilter }),
        getEnquirySummary(activePgId)
      ])
      setEnquiries(Array.isArray(list) ? list : [])
      setSummary({
        totalOpen: Number(stats?.totalOpen || 0),
        dueToday: Number(stats?.dueToday || 0),
        overdue: Number(stats?.overdue || 0),
        interested: Number(stats?.interested || 0),
        converted: Number(stats?.converted || 0),
        lost: Number(stats?.lost || 0)
      })
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load enquiries')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [activePgId, activeFilter])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return enquiries
    return enquiries.filter(e =>
      e.name?.toLowerCase().includes(q) ||
      e.mobileNumber?.includes(q) ||
      e.notes?.toLowerCase().includes(q) ||
      getSourceLabel(e.source).toLowerCase().includes(q)
    )
  }, [enquiries, search])

  const suggestRent = useCallback((roomType, sharing, stayType) => {
    const pricingList = selectedPg?.pricingList || []
    if (!roomType || !sharing || pricingList.length === 0) return ''
    const match = pricingList.find(p =>
      String(p.roomType || '').toUpperCase().replace(/[\s-]+/g, '_') === roomType &&
      String(p.sharing) === String(sharing)
    )
    if (!match) return ''
    const rate = stayType === 'DAILY'
      ? (match.dailyRate ?? match.dailyRent)
      : stayType === 'WEEKLY'
      ? (match.weeklyRate ?? match.weeklyRent)
      : (match.monthlyRate ?? match.monthlyRent)
    return rate ? String(rate) : ''
  }, [selectedPg])

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm())
    setDrawerOpen(true)
  }

  const openEdit = item => {
    setEditing(item)
    setForm({
      name: item.name || '',
      mobileNumber: item.mobileNumber || '',
      source: item.source || 'WALK_IN',
      roomType: item.roomType || '',
      sharing: item.sharing ? String(item.sharing) : '',
      memberCount: String(item.memberCount || 1),
      stayType: item.stayType || 'MONTHLY',
      quotedRent: item.quotedRent ?? '',
      followUpDate: item.followUpDate || '',
      expectedJoiningDate: item.expectedJoiningDate || '',
      status: item.status || 'NEW',
      notes: item.notes || ''
    })
    setDrawerOpen(true)
  }

  const handleSave = async e => {
    e.preventDefault()
    if (!activePgId) {
      toast.error('Please select a PG first')
      return
    }
    const cleanName = form.name.trim()
    const digits = form.mobileNumber.replace(/[^0-9]/g, '')
    if (!cleanName) {
      toast.error('Visitor name is required')
      return
    }
    if (digits.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number')
      return
    }
    const memberCount = parseInt(form.memberCount, 10)
    if (isNaN(memberCount) || memberCount < 1 || memberCount > 50) {
      toast.error('Please enter number of members between 1 and 50')
      return
    }
    const payload = {
      pgId: activePgId,
      name: cleanName,
      mobileNumber: digits,
      source: form.source,
      roomType: form.roomType || null,
      sharing: form.sharing ? parseInt(form.sharing, 10) : null,
      memberCount,
      stayType: form.stayType || null,
      quotedRent: String(form.quotedRent).trim() ? parseFloat(form.quotedRent) : null,
      followUpDate: form.followUpDate || null,
      expectedJoiningDate: form.expectedJoiningDate || null,
      status: form.status,
      notes: form.notes.trim() || null
    }
    try {
      setSaving(true)
      const res = editing
        ? await updateEnquiry(editing.id, payload)
        : await createEnquiry(payload)
      setDrawerOpen(false)
      await loadData(true)
      if (res?.duplicateWarning) {
        toast('Saved — another open enquiry with this mobile already exists.', { icon: '⚠️' })
      } else {
        toast.success(editing ? 'Enquiry updated' : 'Enquiry added')
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save enquiry')
    } finally {
      setSaving(false)
    }
  }

  const handleMarkStatus = async (item, status) => {
    try {
      await updateEnquiryStatus(item.id, { status })
      toast.success(`${item.name} marked as ${getStatusMeta(status).label}`)
      loadData(true)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update status')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setDeleting(true)
      await deleteEnquiry(deleteTarget.id)
      toast.success('Enquiry deleted')
      setDeleteTarget(null)
      setDrawerOpen(false)
      loadData(true)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not delete enquiry')
    } finally {
      setDeleting(false)
    }
  }

  const buildWhatsAppLink = item => {
    const raw = String(item.mobileNumber || '').replace(/[^0-9]/g, '')
    const num = raw.length === 10 ? `91${raw}` : raw
    const pref = [
      item.roomType ? formatRoomType(item.roomType) : '',
      item.sharing ? `${item.sharing} sharing` : ''
    ].filter(Boolean).join(' ')
    const rent = item.quotedRent ? ` (₹${Number(item.quotedRent).toLocaleString('en-IN')})` : ''
    const members = item.memberCount && item.memberCount > 1 ? ` for ${item.memberCount} members` : ''
    const text = `Hi ${item.name}, following up on your ${pref || 'room'} enquiry${members}${rent} at ${selectedPg?.pgName || 'our PG'}. Let us know if you would like to confirm your stay!`
    return `https://wa.me/${num}?text=${encodeURIComponent(text)}`
  }

  const dueCount = summary.dueToday + summary.overdue

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO title="Enquiries | ManageMyPG" description="Track walk-in and phone PG enquiries and follow-ups." />

      <div className="mmp-page-header sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#e7edf5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                <MessageSquarePlus className="w-3.5 h-3.5" /> Lead & Follow-Up Desk
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5">
                Walk-in Enquiries
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {pgs.length > 0 && (
                <div className="min-w-[190px]">
                  <CustomDropdown
                    label="PG"
                    icon={Building2}
                    value={activePgId || ''}
                    onChange={val => setActivePgId(val)}
                    options={pgs.map(pg => ({ value: pg.id, label: pg.pgName }))}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => loadData(true)}
                className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1d7af2] hover:bg-[#1565d8] text-white text-sm font-black shadow-sm shadow-blue-500/25 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Enquiry
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatTile label="Open Leads" value={summary.totalOpen} icon={MessageSquarePlus} tone="blue" active={activeFilter === 'OPEN'} onClick={() => setActiveFilter('OPEN')} />
            <StatTile label={summary.overdue > 0 ? 'Due / Overdue' : 'Due Today'} value={dueCount} icon={summary.overdue > 0 ? AlertTriangle : Clock} tone={summary.overdue > 0 ? 'red' : 'amber'} active={activeFilter === 'DUE'} onClick={() => setActiveFilter('DUE')} />
            <StatTile label="Interested" value={summary.interested} icon={Sparkles} tone="purple" active={activeFilter === 'INTERESTED'} onClick={() => setActiveFilter('INTERESTED')} />
            <StatTile label="Converted" value={summary.converted} icon={CheckCircle2} tone="emerald" active={activeFilter === 'CONVERTED'} onClick={() => setActiveFilter('CONVERTED')} />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, mobile, source or notes..."
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                  activeFilter === tab.id
                    ? 'bg-[#1d7af2] text-white border-[#1d7af2] shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {tab.label}
                {tab.id === 'DUE' && dueCount > 0 ? ` (${dueCount})` : ''}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-52 rounded-2xl bg-white border border-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filteredEnquiries.length === 0 ? (
          <div className="bg-white border border-[#e7edf5] rounded-2xl p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1d7af2] flex items-center justify-center mx-auto mb-3">
              <MessageSquarePlus className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-black text-slate-800">No Enquiries Found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Quickly log walk-in visitors or callers with their name, phone number, and follow-up date so no lead slips through the cracks.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1d7af2] text-white text-sm font-black hover:bg-[#1565d8] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Record First Enquiry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEnquiries.map(item => {
              const statusMeta = getStatusMeta(item.status)
              const pref = [
                item.roomType ? formatRoomType(item.roomType) : '',
                item.sharing ? `${item.sharing} Sharing` : '',
                item.stayType ? item.stayType.charAt(0) + item.stayType.slice(1).toLowerCase() : ''
              ].filter(Boolean).join(' • ')

              return (
                <div
                  key={item.id}
                  className="bg-white border border-[#e7edf5] rounded-2xl p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-black text-slate-900 truncate">{item.name}</h3>
                        <p className="text-xs font-bold text-slate-500 mt-0.5">{item.mobileNumber}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider shrink-0 ${statusMeta.badge}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold">
                        <Building2 className="w-3 h-3" /> {getSourceLabel(item.source)}
                      </span>
                      {pref && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                          <BedDouble className="w-3 h-3" /> {pref}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          item.memberCount > 1
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Users className="w-3 h-3" /> {item.memberCount > 1 ? `${item.memberCount} Members` : '1 Member'}
                      </span>
                      {item.quotedRent != null && (
                        <span className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-black">
                          <IndianRupee className="w-3 h-3" />{Number(item.quotedRent).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    {item.followUpDate && (
                      <div
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold ${
                          item.overdue
                            ? 'bg-rose-50 text-rose-700'
                            : item.dueToday
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-50 text-slate-600'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {item.overdue
                            ? `Overdue: ${dayjs(item.followUpDate).format('DD MMM YYYY')}`
                            : item.dueToday
                            ? `Due Today (${dayjs(item.followUpDate).format('DD MMM')})`
                            : `Follow-up: ${dayjs(item.followUpDate).format('DD MMM YYYY')}`}
                        </span>
                      </div>
                    )}

                    {item.notes && (
                      <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-2.5 line-clamp-2">
                        {item.notes}
                      </p>
                    )}

                    {item.createdByName && (
                      <p className="text-[11px] font-semibold text-slate-400">
                        Logged by {item.createdByName}{item.createdByRole ? ` (${item.createdByRole})` : ''}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                    <a
                      href={`tel:${item.mobileNumber}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call
                    </a>
                    <a
                      href={buildWhatsAppLink(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    {item.status !== 'CONVERTED' && item.status !== 'LOST' && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/owner/register-tenant/${activePgId}`, {
                            state: {
                              prefill: {
                                name: item.name,
                                mobileNumber: item.mobileNumber,
                                roomType: item.roomType || '',
                                sharing: item.sharing ? String(item.sharing) : '',
                                joiningType: item.stayType || 'MONTHLY',
                                dateOfJoining: item.expectedJoiningDate || ''
                              }
                            }
                          })
                        }
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1d7af2] text-white hover:bg-[#1565d8] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Add Tenant
                      </button>
                    )}
                    {item.status !== 'CONVERTED' && item.status !== 'LOST' && (
                      <button
                        type="button"
                        onClick={() => handleMarkStatus(item, 'CONVERTED')}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-[11px] font-bold transition-colors cursor-pointer"
                        title="Mark Converted"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Slide-over Modal */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    {editing ? 'Update Enquiry' : 'New Enquiry'}
                  </h2>
                  <p className="text-xs font-semibold text-slate-500">
                    {selectedPg?.pgName || 'Selected PG'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Visitor Name *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                      placeholder="e.g., Rahul Sharma"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      value={form.mobileNumber}
                      onChange={e => setForm(p => ({ ...p, mobileNumber: e.target.value }))}
                      placeholder="10-digit mobile"
                      maxLength={15}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <CustomDropdown
                    label="Source"
                    className="w-full"
                    value={form.source}
                    onChange={val => setForm(p => ({ ...p, source: val }))}
                    options={SOURCE_OPTIONS}
                  />
                  <CustomDropdown
                    label="Stay Type"
                    className="w-full"
                    value={form.stayType}
                    onChange={val => {
                      const suggested = suggestRent(form.roomType, form.sharing, val)
                      setForm(p => ({ ...p, stayType: val, quotedRent: suggested || p.quotedRent }))
                    }}
                    options={STAY_OPTIONS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <CustomDropdown
                    label="Room Type"
                    className="w-full"
                    value={form.roomType}
                    onChange={val => {
                      const suggested = suggestRent(val, form.sharing, form.stayType)
                      setForm(p => ({ ...p, roomType: val, quotedRent: suggested || p.quotedRent }))
                    }}
                    options={ROOM_TYPE_OPTIONS}
                  />
                  <CustomDropdown
                    label="Sharing"
                    className="w-full"
                    value={form.sharing}
                    onChange={val => {
                      const suggested = suggestRent(form.roomType, val, form.stayType)
                      setForm(p => ({ ...p, sharing: val, quotedRent: suggested || p.quotedRent }))
                    }}
                    options={SHARING_OPTIONS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Members *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={form.memberCount}
                      onChange={e => setForm(p => ({ ...p, memberCount: e.target.value }))}
                      placeholder="1"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Quoted Rent (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.quotedRent}
                      onChange={e => setForm(p => ({ ...p, quotedRent: e.target.value }))}
                      placeholder="Auto-suggested"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Expected Joining
                    </label>
                    <input
                      type="date"
                      value={form.expectedJoiningDate}
                      onChange={e => setForm(p => ({ ...p, expectedJoiningDate: e.target.value }))}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                    Next Follow-Up Date
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {[
                      { label: 'Today', d: 0 },
                      { label: 'Tomorrow', d: 1 },
                      { label: 'In 2 Days', d: 2 },
                      { label: 'In 3 Days', d: 3 },
                      { label: 'Next Week', d: 7 }
                    ].map(preset => {
                      const iso = dayjs().add(preset.d, 'day').format('YYYY-MM-DD')
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setForm(p => ({ ...p, followUpDate: iso }))}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                            form.followUpDate === iso
                              ? 'bg-[#1d7af2] text-white border-[#1d7af2]'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      )
                    })}
                  </div>
                  <input
                    type="date"
                    value={form.followUpDate}
                    onChange={e => setForm(p => ({ ...p, followUpDate: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10"
                  />
                </div>

                {editing && (
                  <div className="pt-1">
                    <CustomDropdown
                      label="Status"
                      className="w-full"
                      value={form.status}
                      onChange={val => setForm(p => ({ ...p, status: val }))}
                      options={STATUS_OPTIONS}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                    Notes / Remarks
                  </label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                    placeholder="e.g., Visiting with friend Sunday, asked about parking..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#1d7af2] focus:ring-2 focus:ring-[#1d7af2]/10 resize-none"
                  />
                </div>

                <div className="pt-3 flex items-center gap-3">
                  {editing && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(editing)}
                      className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="Delete Enquiry"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-11 rounded-xl bg-[#1d7af2] hover:bg-[#1565d8] text-white text-sm font-black shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Enquiry'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Enquiry"
        message={`Remove ${deleteTarget?.name || 'this'} enquiry permanently?`}
        confirmText={deleting ? 'Deleting...' : 'Delete'}
        type="danger"
      />
    </div>
  )
}
