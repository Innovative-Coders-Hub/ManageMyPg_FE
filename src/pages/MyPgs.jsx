import React, { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { useAppScope } from '../context/AppScopeContext'
import toast from 'react-hot-toast'
import { createPg, updatePgPricing, uploadPgTerms } from '../api/ownerPgApi'
import { getAllPgs } from '../api/ownerDashboardApi'
import { getOwnerSubscriptions } from '../api/subscriptions'
import { notifyPgReadinessChanged } from '../context/PgReadinessContext'
import { getFullImageUrl, API_BASE_URL } from '../api/api'
import SEO from '../components/SEO'
import {
  Plus,
  MapPin,
  ChevronRight,
  ChevronDown,
  Building2,
  QrCode,
  IndianRupee,
  FileText,
  X,
  Upload,
  Loader2,
  CheckCircle2,
  FileSearch,
  Sparkles,
  ArrowRight,
  LayoutGrid,
  List,
  TrendingUp,
  Percent,
  Users,
  Search,
  SlidersHorizontal,
  Bed,
  BedDouble,
  Layers,
  UserCheck,
  Check,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Share2,
  Download
} from 'lucide-react'

const CustomDropdown = lazy(() => import('../components/CustomDropdown'))

/* =====================================================
   MAIN COMPONENT: MY PGS
===================================================== */
export default function MyPgs() {
  const [pgs, setPgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showQrFor, setShowQrFor] = useState(null)
  const [sharingQr, setSharingQr] = useState(false)
  const [pendingApprovalPg, setPendingApprovalPg] = useState(null)
  const [pendingSetupPg, setPendingSetupPg] = useState(null)
  const [pendingSubscriptions, setPendingSubscriptions] = useState([])

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL') // ALL, APPROVED, PENDING
  const [viewMode, setViewMode] = useState('GRID') // GRID, LIST

  // Pricing & Terms State
  const [showPricingModal, setShowPricingModal] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [selectedPgForPricing, setSelectedPgForPricing] = useState(null)
  const [pricingForm, setPricingForm] = useState({ charges: 0, pricingList: [] })
  const [updatingPricing, setUpdatingPricing] = useState(false)
  const [uploadingTerms, setUploadingTerms] = useState(false)

  // Create modal state
  const [showCreate, setShowCreate] = useState(false)
  const [businessName, setBusinessName] = useState('')
  const [pgName, setPgName] = useState('')
  const [address, setAddress] = useState('')
  const [landmark, setLandmark] = useState('')
  const [area, setArea] = useState('')
  const [district, setDistrict] = useState('')
  const [areas, setAreas] = useState([])
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [country, setCountry] = useState('')
  const [pincode, setPincode] = useState('')
  const [creating, setCreating] = useState(false)
  const [pinLoading, setPinLoading] = useState(false)
  const [pinError, setPinError] = useState('')
  const [totalFloors, setTotalFloors] = useState('')
  const [totalBeds, setTotalBeds] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      const [data, subRes] = await Promise.all([
        getAllPgs(),
        getOwnerSubscriptions().catch(() => null),
      ])
      setPgs(Array.isArray(data) ? data : [])
      const subs = subRes?.data?.data
      if (Array.isArray(subs)) {
        const sortedSubs = [...subs].sort((a, b) => new Date(b.createdAt || b.approvedAt || 0) - new Date(a.createdAt || a.approvedAt || 0))
        const latestByPg = new Map()
        sortedSubs.forEach((s) => {
          if (s?.pgId && !latestByPg.has(String(s.pgId))) {
            latestByPg.set(String(s.pgId), s)
          }
        })
        setPendingSubscriptions(
          Array.from(latestByPg.values()).filter((s) => s.pgApproved && s.effectiveStatus !== 'ACTIVE')
        )
      } else {
        setPendingSubscriptions([])
      }
    } catch (e) {
      toast.error('Failed to load PG properties')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Portfolio Statistics
  const stats = useMemo(() => {
    const total = pgs.length
    const totalBeds = pgs.reduce((acc, p) => acc + (Number(p.totalBeds) || 0), 0)
    const filledBeds = pgs.reduce((acc, p) => acc + (Number(p.filledBeds) || 0), 0)
    const occupancy = totalBeds > 0 ? Math.round((filledBeds / totalBeds) * 100) : 0
    const approvedCount = pgs.filter(p => p.approved || p.status === 'APPROVED').length
    return { total, totalBeds, filledBeds, occupancy, approvedCount }
  }, [pgs])

  // Approved PGs missing Rates or T&C document
  const incompleteApprovedPgs = useMemo(() => {
    return pgs
      .filter((pg) => pg.approved || pg.status === 'APPROVED')
      .map((pg) => ({
        pg,
        missingRates: !Array.isArray(pg.pricingList) || pg.pricingList.length === 0,
        missingTerms: !pg.termsAndConditionsUrl
      }))
      .filter((item) => item.missingRates || item.missingTerms)
  }, [pgs])

  // Filtered PGs
  const filteredPgs = useMemo(() => {
    return pgs.filter(pg => {
      const isApproved = pg.approved || pg.status === 'APPROVED'
      const matchSearch =
        (pg.pgName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (pg.businessName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (pg.address?.city || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (pg.address?.areaLocality || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (pg.address?.district || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (pg.address?.landmark || '').toLowerCase().includes(searchTerm.toLowerCase())

      if (statusFilter === 'APPROVED') return matchSearch && isApproved
      if (statusFilter === 'PENDING') return matchSearch && !isApproved
      return matchSearch
    })
  }, [pgs, searchTerm, statusFilter])

  const handleOpenPricing = (pg) => {
    setSelectedPgForPricing(pg)
    setPricingForm({
      charges: pg.charges || 0,
      pricingList: pg.pricingList ? [...pg.pricingList] : []
    })
    setShowPricingModal(true)
  }

  const handleOpenTerms = (pg) => {
    setSelectedPgForPricing(pg)
    setShowTermsModal(true)
  }

  const handleUpdatePricing = async () => {
    if ((Number(pricingForm.charges) || 0) < 0) {
      toast.error('Deduction amount cannot be negative')
      return
    }

    const invalidItem = pricingForm.pricingList.find((item) => {
      const monthly = Number(item.monthlyRate) || 0
      const daily = Number(item.dailyRate) || 0
      return monthly < 0 || daily < 0 || (monthly <= 0 && daily <= 0)
    })

    if (invalidItem) {
      const roomLabel = invalidItem.roomType === 'NON_AC' ? 'Non-AC' : invalidItem.roomType
      toast.error(`Please enter a Monthly or Daily rate greater than 0 for ${invalidItem.sharing} Sharing (${roomLabel}).`)
      return
    }

    try {
      setUpdatingPricing(true)
      await updatePgPricing(selectedPgForPricing.id, pricingForm)
      await load()
      notifyPgReadinessChanged()
      setShowPricingModal(false)
      toast.success('Pricing structure updated successfully')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update pricing')
    } finally {
      setUpdatingPricing(false)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.type !== 'application/pdf') return toast.error('PDF files only')
    if (file.size > 5 * 1024 * 1024) return toast.error('File too large (>5MB)')

    try {
      setUploadingTerms(true)
      await uploadPgTerms(selectedPgForPricing.id, file)
      await load()
      notifyPgReadinessChanged()
      setShowTermsModal(false)
      toast.success('Terms & Conditions updated')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadingTerms(false)
    }
  }

  const fetchAddressFromPincode = async (pin) => {
    if (!/^\d{6}$/.test(pin)) return
    setPinLoading(true)
    setPinError('')
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`)
      const data = await res.json()
      if (data[0]?.Status === 'Success') {
        const list = data[0].PostOffice
        setAreas(list)
        setDistrict(list[0].District)
        setStateName(list[0].State)
        setCountry('India')
        if (list.length === 1) {
          setArea(list[0].Name)
          setCity(list[0].Block || list[0].District)
        }
      } else {
        setPinError('Invalid Pincode')
      }
    } catch {
      setPinError('Service unavailable')
    } finally {
      setPinLoading(false)
    }
  }

  const create = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const body = {
        businessName, pgName, totalFloors, totalBeds,
        address: { address, areaLocality: area, city, state: stateName, district, pinCode: pincode, country, landmark }
      }
      await createPg(body)
      toast.success('PG Property Created!')
      setShowCreate(false)
      notifyPgReadinessChanged()
      // Reset form
      setBusinessName('')
      setPgName('')
      setAddress('')
      setLandmark('')
      setArea('')
      setDistrict('')
      setPincode('')
      setTotalFloors('')
      setTotalBeds('')
      load()
    } catch {
      toast.error('Error creating PG Property')
    } finally {
      setCreating(false)
    }
  }

  const groupedPricing = useMemo(() => {
    const groups = {}
    pricingForm.pricingList.forEach((item, index) => {
      const s = item.sharing || 1
      if (!groups[s]) groups[s] = []
      groups[s].push({ ...item, originalIndex: index })
    })
    return groups
  }, [pricingForm.pricingList])

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO
        title="My PG Properties - Portfolio Management"
        description="Manage your PG property portfolio, view occupancy rates, and configure room pricing structures."
      />

      {/* HEADER & PORTFOLIO METRICS SECTION */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="shrink-0">
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                <Building2 size={14} />
                <span>Property Portfolio</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5 whitespace-nowrap">
                My PG Properties
              </h1>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full xl:w-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
                <TopStat label="Properties" value={stats.total} icon={Building2} />
                <TopStat label="Total Beds" value={stats.totalBeds} icon={Users} />
                <TopStat label="Occupied" value={stats.filledBeds} icon={TrendingUp} colorClass="text-emerald-600" bgClass="bg-emerald-50" />
                <TopStat label="Occupancy" value={`${stats.occupancy}%`} icon={Percent} isAccent />
              </div>

              <button
                onClick={() => setShowCreate(true)}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-[#1d7af2] text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-[0_4px_14px_rgba(29,122,242,0.25)] hover:bg-[#1565d8] transition-all active:scale-95 w-full lg:w-auto shrink-0 cursor-pointer"
              >
                <Plus size={16} /> Add New PG
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">

        {/* CONTROLS TOOLBAR: SEARCH & STATUS FILTER */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* SEARCH INPUT */}
          <div className="relative w-full sm:w-80">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by PG name, locality or city..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={14} />
              </button>
            )}
          </div>

          {/* STATUS TABS & VIEW TOGGLE */}
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'ALL', label: `All Properties (${stats.total})` },
                { id: 'APPROVED', label: `Approved (${stats.approvedCount})` },
                { id: 'PENDING', label: `Verifying (${stats.total - stats.approvedCount})` },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('GRID')}
                aria-label="Grid view"
                title="Grid view"
                className={`p-2 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'GRID'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('LIST')}
                aria-label="List view"
                title="List view"
                className={`p-2 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'LIST'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* SUBSCRIPTION PAYMENT PENDING NOTICE */}
        {!loading && pendingSubscriptions.length > 0 && (
          <div className="bg-gradient-to-r from-indigo-50 via-violet-50/70 to-white border border-indigo-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-black uppercase tracking-widest">
                    Payment Pending
                  </span>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    Complete subscription payment for your approved PG{pendingSubscriptions.length > 1 ? 's' : ''}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Unlock adding tenants, beds, floors, and bookings by completing your subscription payment.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pl-0 sm:pl-12">
              {pendingSubscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-white/90 border border-indigo-200/70 rounded-xl px-3.5 py-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-xs font-black text-slate-900 truncate">{sub.pgName}</span>
                    <span className="text-[11px] font-semibold text-indigo-700">
                      {sub.planName} • {sub.effectiveStatus?.replace('_', ' ')} • ₹{Number(sub.finalAmountInclGst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} incl. GST
                    </span>
                  </div>
                  <Link
                    to="/subscriptions"
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider hover:bg-indigo-700 transition-colors shrink-0"
                  >
                    {sub.subscriptionStatus === 'PENDING_PAYMENT' ? 'Pay Now' : 'View Plan'}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRIORITY SETUP NOTICE FOR APPROVED PGS MISSING RATES / T&C */}
        {!loading && incompleteApprovedPgs.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 via-orange-50/70 to-white border border-amber-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                <AlertCircle size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[9px] font-black uppercase tracking-widest">
                    Priority Setup
                  </span>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    Complete Room Rates &amp; Terms &amp; Conditions for your approved PG{incompleteApprovedPgs.length > 1 ? 's' : ''}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Your PG is approved. Please configure the missing details below on priority before onboarding tenants.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pl-0 sm:pl-12">
              {incompleteApprovedPgs.map(({ pg, missingRates, missingTerms }) => (
                <div
                  key={pg.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-white/90 border border-amber-200/70 rounded-xl px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-black text-slate-900 truncate">{pg.pgName}</span>
                    <span className="text-[11px] font-semibold text-amber-700">
                      Missing: {[missingRates && 'Rates', missingTerms && 'T&C Document'].filter(Boolean).join(' & ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {missingRates && (
                      <button
                        type="button"
                        onClick={() => handleOpenPricing(pg)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider hover:bg-indigo-700 transition-colors cursor-pointer"
                      >
                        Set Rates
                      </button>
                    )}
                    {missingTerms && (
                      <button
                        type="button"
                        onClick={() => handleOpenTerms(pg)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-black uppercase tracking-wider hover:bg-indigo-600 transition-colors cursor-pointer"
                      >
                        Upload T&amp;C
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PG PROPERTIES GRID / LIST */}
        <div>
          {loading ? (
            <div
              className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6"
              role="status"
              aria-label="Loading PG properties"
            >
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="h-72 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
              ))}
            </div>
          ) : filteredPgs.length === 0 ? (
            <EmptyState onAdd={() => setShowCreate(true)} isSearch={Boolean(searchTerm || statusFilter !== 'ALL')} />
          ) : (
            <div className={
                viewMode === 'GRID'
                  ? 'grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6'
                  : 'flex flex-col gap-4'
              }
            >
              {filteredPgs.map((pg) => {
                const subPending = pendingSubscriptions.some((s) => String(s.pgId) === String(pg.id))
                return viewMode === 'GRID' ? (
                  <PgCard
                    key={pg.id}
                    pg={pg}
                    subPending={subPending}
                    onPricing={() => handleOpenPricing(pg)}
                    onTerms={() => handleOpenTerms(pg)}
                    onQr={() => setShowQrFor(pg.id)}
                    onUnapproved={() => setPendingApprovalPg(pg)}
                    onIncompleteSetup={() => setPendingSetupPg(pg)}
                  />
                ) : (
                  <PgListRow
                    key={pg.id}
                    pg={pg}
                    subPending={subPending}
                    onPricing={() => handleOpenPricing(pg)}
                    onTerms={() => handleOpenTerms(pg)}
                    onQr={() => setShowQrFor(pg.id)}
                    onUnapproved={() => setPendingApprovalPg(pg)}
                    onIncompleteSetup={() => setPendingSetupPg(pg)}
                  />
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* MODALS */}
        {/* INCOMPLETE SETUP NOTICE MODAL (APPROVED BUT MISSING RATES / T&C) */}
        {pendingSetupPg && (() => {
          const missingSub = pendingSubscriptions.some((s) => String(s.pgId) === String(pendingSetupPg.id))
          const missingRates = !Array.isArray(pendingSetupPg.pricingList) || pendingSetupPg.pricingList.length === 0
          const missingTerms = !pendingSetupPg.termsAndConditionsUrl
          return (
            <Modal
              onClose={() => setPendingSetupPg(null)}
              title="Complete Priority Setup"
              subtitle={pendingSetupPg.pgName}
              icon={<AlertCircle className="text-amber-600" />}
              className="max-w-md"
            >
              <div className="text-center space-y-5 py-2">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
                  <AlertCircle size={28} />
                </div>
                <p className="text-sm font-bold text-slate-700 leading-relaxed">
                  Please complete{' '}
                  <span className="text-slate-900 font-black">
                    {[missingSub && 'Subscription Payment', missingRates && 'Room Rates', missingTerms && 'Terms & Conditions'].filter(Boolean).join(', ')}
                  </span>{' '}
                  before managing this PG.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5 flex-wrap">
                  {missingSub && (
                    <Link
                      to="/subscriptions"
                      onClick={() => setPendingSetupPg(null)}
                      className="flex-1 py-3 px-3 rounded-xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all text-center"
                    >
                      Pay Subscription
                    </Link>
                  )}
                  {missingRates && (
                    <button
                      type="button"
                      onClick={() => {
                        const pg = pendingSetupPg
                        setPendingSetupPg(null)
                        handleOpenPricing(pg)
                      }}
                      className="flex-1 py-3 rounded-xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all cursor-pointer"
                    >
                      Set Rates
                    </button>
                  )}
                  {missingTerms && (
                    <button
                      type="button"
                      onClick={() => {
                        const pg = pendingSetupPg
                        setPendingSetupPg(null)
                        handleOpenTerms(pg)
                      }}
                      className="flex-1 py-3 rounded-xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all cursor-pointer"
                    >
                      Upload T&amp;C
                    </button>
                  )}
                </div>
              </div>
            </Modal>
          )
        })()}

        {/* UNAPPROVED PG NOTICE MODAL */}
        {pendingApprovalPg && (
          <Modal
            onClose={() => setPendingApprovalPg(null)}
            title="Verification Pending"
            subtitle={pendingApprovalPg.pgName}
            icon={<AlertCircle className="text-amber-600" />}
            className="max-w-md"
          >
            <div className="text-center space-y-5 py-2">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
                <AlertCircle size={28} />
              </div>
              <p className="text-sm font-bold text-slate-700 leading-relaxed">
                Your PG registration is under business verification, please wait for Admin Approval.
              </p>
              <button
                type="button"
                onClick={() => setPendingApprovalPg(null)}
                className="w-full py-3 rounded-xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all cursor-pointer"
              >
                Okay, Got It
              </button>
            </div>
          </Modal>
        )}

        {/* PRICING DRAWER */}
        {showPricingModal && (
          <div className="fixed inset-0 z-[100] flex justify-end overflow-hidden">
            <div
              onClick={() => setShowPricingModal(false)}
              className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
            />
            <div className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
              {/* DRAWER HEADER */}
              <div className="px-6 py-5 bg-gradient-to-r from-[#0b1220] via-[#101a2d] to-[#172542] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
                    <IndianRupee size={19} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black uppercase tracking-tight leading-none truncate">
                      Room Rates &amp; Fees
                    </h3>
                    <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest mt-1 truncate">
                      {selectedPgForPricing?.pgName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPricingModal(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* DRAWER BODY */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/60 custom-scrollbar">
                {/* One-time fee */}
                <section className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black text-slate-700 uppercase tracking-wider">
                      One-Time Admission / Maintenance Fee
                    </label>
                    <span className="text-[10px] font-semibold text-slate-400">Optional</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Set default deduction amount from the advance.
                  </p>
                  <div className="relative flex items-center bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-200 focus-within:border-indigo-500 focus-within:bg-white transition-colors">
                    <span className="text-sm font-black text-slate-400 mr-2">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={pricingForm.charges}
                      onChange={(e) => setPricingForm({ ...pricingForm, charges: Number(e.target.value) })}
                      className="w-full bg-transparent border-none p-0 text-base font-black text-slate-900 outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="0"
                    />
                  </div>
                </section>

                {/* Sharing Tier Rates */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                        Sharing Tier Rates
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Set monthly and daily rent per sharing &amp; room type.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextS = pricingForm.pricingList.length > 0 ? Math.max(...pricingForm.pricingList.map(p => p.sharing)) + 1 : 1
                        setPricingForm(prev => ({
                          ...prev,
                          pricingList: [
                            ...prev.pricingList,
                            { sharing: nextS, roomType: 'AC', dailyRate: 0, monthlyRate: 0 },
                            { sharing: nextS, roomType: 'NON_AC', dailyRate: 0, monthlyRate: 0 }
                          ]
                        }))
                      }}
                      className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-200 px-3.5 py-2 rounded-xl hover:bg-indigo-100 transition-colors uppercase tracking-wider cursor-pointer shrink-0"
                    >
                      + Set Floor Rates
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    {Object.entries(groupedPricing).map(([s, items]) => {
                      const hasAc = items.some((i) => i.roomType === 'AC')
                      const hasNonAc = items.some((i) => i.roomType === 'NON_AC')
                      const missingType = !hasAc ? 'AC' : !hasNonAc ? 'NON_AC' : null

                      return (
                      <div key={s} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                        <div className="bg-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-200/80">
                          <span className="text-[11px] font-black uppercase text-slate-800 tracking-wider">
                            {s} Sharing
                          </span>
                          {missingType ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPricingForm((prev) => ({
                                  ...prev,
                                  pricingList: [
                                    ...prev.pricingList,
                                    { sharing: Number(s), roomType: missingType, dailyRate: 0, monthlyRate: 0 }
                                  ]
                                }))
                              }
                              className="text-[10px] font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-wider cursor-pointer"
                            >
                              + Add {missingType === 'NON_AC' ? 'Non-AC' : 'AC'}
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400">
                              AC &amp; Non-AC
                            </span>
                          )}
                        </div>
                        <div className="p-4 space-y-3">
                          <div className="grid grid-cols-[100px_1fr_1fr_28px] gap-2.5 items-center text-[9px] font-black text-slate-400 uppercase tracking-wider">
                            <span>Room Type</span>
                            <span>Monthly (₹)</span>
                            <span>Daily (₹)</span>
                            <span />
                          </div>
                          {items.map((item) => (
                            <div key={item.originalIndex} className="grid grid-cols-[100px_1fr_1fr_28px] gap-2.5 items-center">
                              <div>
                                <span
                                  className={`inline-flex items-center justify-center w-full py-2 px-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider border ${
                                    item.roomType === 'AC'
                                      ? 'bg-[#eaf3ff] text-[#1d7af2] border-[#cce1fb]'
                                      : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {item.roomType === 'NON_AC' ? 'Non-AC' : 'AC'}
                                </span>
                              </div>
                              <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={item.monthlyRate}
                                  onChange={(e) => {
                                    const newList = [...pricingForm.pricingList]
                                    newList[item.originalIndex].monthlyRate = Number(e.target.value)
                                    setPricingForm({ ...pricingForm, pricingList: newList })
                                  }}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-6 pr-2 text-xs font-bold text-slate-900 outline-none focus:border-[#1d7af2] focus:bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  placeholder="0"
                                />
                              </div>
                              <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={item.dailyRate}
                                  onChange={(e) => {
                                    const newList = [...pricingForm.pricingList]
                                    newList[item.originalIndex].dailyRate = Number(e.target.value)
                                    setPricingForm({ ...pricingForm, pricingList: newList })
                                  }}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-6 pr-2 text-xs font-bold text-slate-900 outline-none focus:border-[#1d7af2] focus:bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  placeholder="0"
                                />
                              </div>
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => setPricingForm(prev => ({ ...prev, pricingList: prev.pricingList.filter((_, i) => i !== item.originalIndex) }))}
                                  className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-all cursor-pointer"
                                  title="Remove option"
                                >
                                  <X size={15} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      )
                    })}

                    {Object.keys(groupedPricing).length === 0 && (
                      <div className="bg-white rounded-2xl border border-dashed border-slate-200 text-center py-10 px-4">
                        <p className="text-xs font-bold text-slate-500">No sharing rates configured yet.</p>
                        <p className="text-[11px] text-slate-400 mt-1">Click "+ Add Tier" above to set AC / Non-AC rates.</p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* STICKY DRAWER FOOTER */}
              <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowPricingModal(false)}
                  className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdatePricing}
                  disabled={updatingPricing}
                  className="flex-1 py-3 bg-[#1d7af2] text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-100 hover:bg-[#1665d8] disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {updatingPricing ? <Loader2 className="animate-spin" size={16} /> : 'Save Rates'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TERMS & CONDITIONS MODAL */}
        {showTermsModal && (
          <Modal
            onClose={() => setShowTermsModal(false)}
            title="Legal & House Rules Agreement"
            subtitle={selectedPgForPricing?.pgName}
            icon={<FileText />}
            className="max-w-lg"
          >
            <div className="text-center space-y-6">
              <div className="mx-auto w-20 h-20 bg-[#eaf3ff] rounded-2xl flex items-center justify-center text-[#1d7af2] border border-[#cce1fb] shadow-sm">
                <FileSearch size={36} />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight">Terms & Conditions Document</h4>
                <p className="text-slate-500 text-xs font-medium px-4">Upload a PDF document outlining resident rules, rent policies, and legal terms.</p>
              </div>

              <div className="bg-slate-900 rounded-2xl p-6 text-white relative overflow-hidden group">
                <div className="relative z-10 space-y-5">
                  {selectedPgForPricing?.termsAndConditionsUrl ? (
                    <div className="flex items-center justify-center gap-2 text-emerald-400 text-[9px] font-black uppercase tracking-widest bg-emerald-400/10 py-1.5 px-4 rounded-full w-fit mx-auto border border-emerald-400/20">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> Active PDF Agreement Uploaded
                    </div>
                  ) : (
                    <div className="text-slate-400 text-[9px] font-black uppercase tracking-widest">No Legal Document Uploaded Yet</div>
                  )}

                  <div className="grid grid-cols-1 gap-3">
                    {selectedPgForPricing?.termsAndConditionsUrl && (
                      <a
                        href={getFullImageUrl(selectedPgForPricing.termsAndConditionsUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 w-full py-2.5 bg-white/10 rounded-xl border border-white/10 text-[9px] font-black uppercase tracking-widest hover:bg-white/20 transition-all"
                      >
                        <ExternalLink size={14} /> View Current Document PDF
                      </a>
                    )}
                    <label className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#1d7af2] rounded-xl text-[9px] font-black uppercase tracking-widest cursor-pointer hover:bg-[#1665d8] transition-all shadow-md">
                      {uploadingTerms ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                      {selectedPgForPricing?.termsAndConditionsUrl ? 'Replace PDF Agreement' : 'Upload Agreement PDF'}
                      <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Accepted Format: PDF • Max Size: 5MB</p>
                </div>
              </div>
            </div>
          </Modal>
        )}

        {/* QR CODE REGISTRATION MODAL */}
        {showQrFor && (
          <Modal
            onClose={() => setShowQrFor(null)}
            title="Tenant Self-Registration QR"
            subtitle={pgs.find(p => p.id === showQrFor)?.pgName}
            icon={<QrCode />}
            className="max-w-md"
          >
            <div className="text-center space-y-6">
              <div>
                <p className="text-[9px] font-black text-[#1d7af2] uppercase tracking-widest">Digital Resident Onboarding</p>
                <p className="text-slate-500 text-xs font-medium mt-1">Tenants can scan this QR code to register directly to this PG.</p>
              </div>

              <div className="inline-block p-5 bg-slate-50 rounded-2xl border border-slate-200 relative group">
                <img
                  src={`${API_BASE_URL}/mmp/pg/${encodeURIComponent(showQrFor)}/qr`}
                  alt="Registration QR Code"
                  className="w-48 h-48 mix-blend-multiply mx-auto"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={sharingQr}
                  onClick={async () => {
                    const pg = pgs.find(p => p.id === showQrFor)
                    const pgName = pg?.pgName || 'PG'
                    const safeName = pgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pg'
                    const qrUrl = `${API_BASE_URL}/mmp/pg/${encodeURIComponent(showQrFor)}/qr`
                    setSharingQr(true)
                    try {
                      const res = await fetch(qrUrl)
                      if (!res.ok) throw new Error('Failed to fetch QR image')
                      const blob = await res.blob()
                      const file = new File([blob], `${safeName}-registration-qr.png`, {
                        type: blob.type || 'image/png'
                      })

                      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
                        await navigator.share({
                          title: `${pgName} - Registration QR`,
                          text: `Scan this QR code to register for ${pgName}.`,
                          files: [file]
                        })
                        return
                      }

                      if (navigator.share) {
                        await navigator.share({
                          title: `${pgName} - Registration QR`,
                          text: `Scan this QR code to register for ${pgName}.`,
                          url: qrUrl
                        })
                        return
                      }

                      const objectUrl = URL.createObjectURL(blob)
                      const link = document.createElement('a')
                      link.href = objectUrl
                      link.download = `${safeName}-registration-qr.png`
                      document.body.appendChild(link)
                      link.click()
                      document.body.removeChild(link)
                      URL.revokeObjectURL(objectUrl)
                      toast.success('QR code downloaded — ready to share')
                    } catch (err) {
                      if (err?.name === 'AbortError') return
                      if (navigator.share) {
                        try {
                          await navigator.share({
                            title: `${pgName} - Registration QR`,
                            text: `Scan this QR code to register for ${pgName}.`,
                            url: qrUrl
                          })
                          return
                        } catch (shareErr) {
                          if (shareErr?.name === 'AbortError') return
                        }
                      }
                      toast.error('Unable to share QR code')
                    } finally {
                      setSharingQr(false)
                    }
                  }}
                  className="flex-1 py-2.5 px-4 bg-[#1d7af2] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1665d8] disabled:opacity-60 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {sharingQr ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />}
                  Share QR
                </button>
                <a
                  href={`${API_BASE_URL}/mmp/pg/${encodeURIComponent(showQrFor)}/qr`}
                  download={`${(pgs.find(p => p.id === showQrFor)?.pgName || 'pg').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pg'}-registration-qr.png`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <Download size={14} />
                  Download
                </a>
              </div>

              {/* Direct Registration Link - commented out for now
              <div className="space-y-3">
                <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                  <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-2">Direct Registration Link</p>
                  <div className="text-[11px] font-bold text-indigo-700 break-all select-all leading-relaxed bg-white p-3 rounded-lg border border-indigo-100">
                    {window.location.origin}/mmp/register/{showQrFor}
                  </div>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/mmp/register/${showQrFor}`)
                    toast.success('Registration URL copied to clipboard')
                  }}
                  className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-sm"
                >
                  Copy URL Link
                </button>
              </div>
              */}
            </div>
          </Modal>
        )}

      {/* Right Slide-Over Drawer - Add New PG Details */}
        {showCreate && (
          <div className="fixed inset-0 z-[100] flex justify-end overflow-hidden">
            {/* Backdrop Overlay */}
            <div
              onClick={() => setShowCreate(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            />

            {/* Slide-Over Drawer Panel */}
            <div
              className="relative z-10 w-full sm:max-w-[440px] h-full bg-white shadow-2xl flex flex-col border-l border-slate-200"
              onClick={e => e.stopPropagation()}
            >
                {/* Drawer Header */}
                <div className="px-4 py-3.5 bg-[#0f172a] text-white flex items-center justify-between shrink-0 gap-3 border-b border-slate-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-[#1d7af2] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Building2 size={18} strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold tracking-tight text-white truncate">
                        Add New PG Details
                      </h3>
                      <p className="text-[11px] text-slate-300 truncate">
                        Property specs &amp; location profile
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                    title="Close"
                    aria-label="Close"
                  >
                    <X size={17} strokeWidth={2.2} />
                  </button>
                </div>

                {/* Drawer Form Body */}
                <form onSubmit={create} className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar bg-[#eef2f6]">

                    {/* STEP 1: BASIC PG PROFILE */}
                    <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
                      <div className="px-3.5 py-2.5 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="h-6 w-6 rounded-md bg-blue-50 border border-blue-100 text-[#1d7af2] flex items-center justify-center shrink-0">
                            <Building2 size={13} strokeWidth={2.2} />
                          </span>
                          <h4 className="text-xs font-semibold text-slate-800 truncate">
                            Property Specifications
                          </h4>
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 bg-white border border-slate-200 rounded-md px-1.5 py-0.5 shrink-0">
                          Step 1 of 2
                        </span>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        <FormInput
                          label="Business Entity Name"
                          icon={ShieldCheck}
                          value={businessName}
                          onChange={setBusinessName}
                          placeholder="e.g. Sunrise Stays"
                          required
                        />

                        <FormInput
                          label="PG Property Name"
                          icon={Building2}
                          value={pgName}
                          onChange={setPgName}
                          placeholder="e.g. Sunrise Mens Luxury PG"
                          required
                        />

                        <div className="grid grid-cols-2 gap-2.5">
                          <FormInput
                            label="Total Floors"
                            icon={Layers}
                            type="number"
                            value={totalFloors}
                            onChange={setTotalFloors}
                            placeholder="e.g. 4"
                            required
                          />

                          <FormInput
                            label="Bed Capacity"
                            icon={BedDouble}
                            type="number"
                            value={totalBeds}
                            onChange={setTotalBeds}
                            placeholder="e.g. 40"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* STEP 2: LOCATION & ADDRESS */}
                    <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-visible">
                      <div className="px-3.5 py-2.5 rounded-t-xl bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="h-6 w-6 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                            <MapPin size={13} strokeWidth={2.2} />
                          </span>
                          <h4 className="text-xs font-semibold text-slate-800 truncate">
                            Location &amp; Address Details
                          </h4>
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 bg-white border border-slate-200 rounded-md px-1.5 py-0.5 shrink-0">
                          Step 2 of 2
                        </span>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        {/* 1. Street / Door No / Landmark Address */}
                        <FormInput
                          label="Street / Door No / Landmark"
                          icon={MapPin}
                          value={address}
                          onChange={setAddress}
                          placeholder="Door No, Street Name, Landmark"
                          required
                        />

                        {/* 2. Pincode */}
                        <div>
                          <div className="relative">
                            <FormInput
                              label="Pincode (6 digits)"
                              icon={Search}
                              value={pincode}
                              onChange={(v) => {
                                const val = v.replace(/\D/g, '').slice(0, 6)
                                setPincode(val)
                                if (val.length === 6) fetchAddressFromPincode(val)
                              }}
                              placeholder="e.g. 560001"
                              required
                              rightSlot={
                                pinLoading ? (
                                  <Loader2 size={14} className="animate-spin text-[#1d7af2]" />
                                ) : pincode.length === 6 && city && !pinError ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                    <Check size={10} strokeWidth={3} /> Verified
                                  </span>
                                ) : null
                              }
                            />
                          </div>
                          {pinError && (
                            <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                              <AlertCircle size={12} className="shrink-0" /> {pinError}
                            </p>
                          )}
                        </div>

                        {/* 3. Locality Area */}
                        {areas.length > 1 ? (
                          <div className="pt-1.5">
                            <Suspense fallback={<div className="h-9 rounded-lg bg-slate-100 animate-pulse" />}>
                              <CustomDropdown
                                label="Locality Area"
                                value={area}
                                options={[
                                  { id: '', label: 'Select Locality Area...' },
                                  ...areas.map(a => ({ id: a.Name, label: a.Name }))
                                ]}
                                onChange={(val) => {
                                  const a = areas.find(x => x.Name === val)
                                  setArea(val)
                                  if (a) setCity(a.Block || a.District)
                                }}
                                icon={MapPin}
                                className="w-full"
                                labelBg="bg-white"
                              />
                            </Suspense>
                          </div>
                        ) : (
                          <FormInput
                            label="Area / Locality"
                            value={area}
                            onChange={setArea}
                            placeholder={areas.length === 1 ? area : 'Auto-filled from pincode'}
                            readOnly={areas.length === 1}
                          />
                        )}

                        {/* 4. City, District, State */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-0.5">
                          <FormInput label="City" value={city} placeholder="Auto-filled" readOnly />
                          <FormInput label="District" value={district} placeholder="Auto-filled" readOnly />
                          <div className="col-span-2 sm:col-span-1">
                            <FormInput label="State" value={stateName} placeholder="Auto-filled" readOnly />
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="px-1 text-[11px] text-slate-500 flex items-center gap-1.5">
                      <AlertCircle size={12} className="text-slate-400 shrink-0" />
                      Submitted properties go for admin review before setup unlocks.
                    </p>
                  </div>

                  {/* Drawer Fixed Footer Bar */}
                  <div className="px-3.5 py-3 bg-white border-t border-slate-200 shrink-0 flex items-center gap-2.5 shadow-[0_-4px_12px_rgba(15,23,42,0.04)]">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="flex-1 min-h-[40px] py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer text-center"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creating || !pgName || pincode.length !== 6}
                      className="flex-[1.8] min-h-[40px] py-2 bg-[#1d7af2] text-white rounded-lg text-xs font-semibold hover:bg-[#1665d8] transition-colors disabled:opacity-45 shadow-xs active:scale-[0.99] flex items-center justify-center gap-1.5 cursor-pointer text-center"
                    >
                      {creating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      {creating ? 'Saving...' : 'Save Property'}
                    </button>
                  </div>
                </form>
            </div>
          </div>
        )}
    </div>
  )
}

/* =====================================================
   SUB-COMPONENTS
===================================================== */
function TopStat({ label, value, icon: Icon, colorClass = 'text-indigo-600', bgClass = 'bg-indigo-50', isAccent = false }) {
  if (isAccent) {
    colorClass = 'text-white'
    bgClass = 'bg-indigo-600'
  }
  return (
    <div className="w-full h-full bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200/80 shadow-sm flex items-center gap-2 sm:gap-2.5 hover:shadow-md transition-all cursor-default min-w-0">
      <div className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl ${bgClass} ${colorClass} flex items-center justify-center shrink-0`}>
        {React.isValidElement(Icon) ? Icon : <Icon className="w-4 h-4" strokeWidth={2.5} />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[7.5px] sm:text-[8px] font-black text-slate-400 uppercase tracking-wider truncate">{label}</div>
        <div className="text-sm sm:text-base lg:text-lg font-black text-slate-900 leading-tight truncate">{value}</div>
      </div>
    </div>
  )
}

const PgCard = React.forwardRef(({ pg, subPending = false, onPricing, onTerms, onQr, onUnapproved, onIncompleteSetup }, ref) => {
  const { setActivePgDetailId } = useAppScope()
  const totalBeds = Number(pg.totalBeds) || 0
  const filledBeds = Number(pg.filledBeds) || 0
  const vacantBeds = Math.max(0, totalBeds - filledBeds)
  const floorsCount = pg.pgFloors || pg.totalFloors || 0
  const occupancyPct = totalBeds > 0 ? Math.round((filledBeds / totalBeds) * 100) : 0
  const barWidth = filledBeds > 0 ? Math.max(occupancyPct, 5) : 0
  const isApproved = Boolean(pg.approved || pg.status === 'APPROVED')
  const hasRates = Array.isArray(pg.pricingList) && pg.pricingList.length > 0
  const hasTerms = Boolean(pg.termsAndConditionsUrl)
  const canManage = isApproved && !subPending && hasRates && hasTerms

  const occupancyTone = !isApproved
    ? {
        bar: 'bg-gradient-to-r from-amber-400 to-orange-400',
        pctText: 'text-amber-600',
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
        badgeLabel: 'Pending Review'
      }
    : occupancyPct >= 75
      ? {
          bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
          pctText: 'text-emerald-600',
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          badgeLabel: vacantBeds === 0 ? 'Full House' : 'High Demand'
        }
      : occupancyPct >= 40
        ? {
            bar: 'bg-gradient-to-r from-[#1d7af2] to-[#38bdf8]',
            pctText: 'text-[#1565d8]',
            badge: 'bg-[#eaf3ff] text-[#1565d8] border-[#cce1fb]',
            badgeLabel: 'Healthy'
          }
        : {
            bar: 'bg-gradient-to-r from-[#1d7af2] via-[#259bf5] to-emerald-500',
            pctText: 'text-[#172033]',
            badge: 'bg-[#eaf3ff] text-[#1565d8] border-[#cce1fb]',
            badgeLabel: `${vacantBeds} Open`
          }

  const handleBlockedManage = () => {
    if (!isApproved) onUnapproved?.()
    else onIncompleteSetup?.()
  }

  return (
    <div
      ref={ref}
      className="group rounded-2xl border border-[#e1e9f3] hover:border-[#b9d4fa] shadow-[0_2px_10px_rgba(11,18,32,0.04)] hover:shadow-[0_14px_30px_rgba(29,122,242,0.10)] transition-all duration-300 relative overflow-hidden flex flex-col justify-between bg-white"
    >
      {/* TOP NAVBAR-MATCHED GRADIENT HEADER BAND */}
      <div className="relative p-5 pb-5 text-white overflow-hidden bg-gradient-to-br from-[#0b1220] via-[#101a2d] to-[#172542]">
        <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#1d7af2]/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Building2 size={21} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white uppercase tracking-tight leading-snug truncate">
                {pg.pgName}
              </h3>
              <p className="text-[9px] font-black text-indigo-200 uppercase tracking-widest truncate">
                {pg.businessName || 'Accommodation'}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest backdrop-blur-sm border ${
              isApproved
                ? 'bg-emerald-500/25 text-emerald-100 border-emerald-300/40'
                : 'bg-amber-400/25 text-amber-100 border-amber-300/40'
            }`}
          >
            {isApproved ? 'Approved' : 'Verifying'}
          </span>
        </div>

        {/* LOCATION ROW */}
        <div className="relative z-10 flex items-center gap-1.5 text-white/85 px-0.5">
          <MapPin size={13} className="shrink-0 text-white/80" />
          <p className="text-[9px] font-bold uppercase tracking-widest truncate">
            {pg.address?.areaLocality || 'Area'}, {pg.address?.city} {pg.createdAt && ` • Added ${new Date(pg.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
          </p>
        </div>
      </div>

      {/* BRAND ACCENT SEAM */}
      <div
        className={`h-[3px] w-full ${
          isApproved
            ? 'bg-gradient-to-r from-[#1d7af2] via-[#38bdf8] to-emerald-400'
            : 'bg-gradient-to-r from-amber-400 via-orange-300 to-amber-400/60'
        }`}
      />

      {/* CARD BODY: METRICS & OCCUPANCY */}
      <div className="p-5 pb-4 flex-1 flex flex-col justify-between bg-gradient-to-b from-[#f6f9fe] via-[#fbfdff] to-white space-y-3.5">
        {/* STATS GRID */}
        <div className="grid grid-cols-3 gap-2.5">
          <StatItem
            label="Floors"
            value={floorsCount}
            icon={Layers}
            tone="slate"
          />
          <StatItem
            label="Total Beds"
            value={totalBeds}
            icon={BedDouble}
            tone="blue"
          />
          <StatItem
            label="Occupied"
            value={filledBeds}
            icon={UserCheck}
            tone="emerald"
          />
        </div>

        {/* OCCUPANCY GAUGE CARD */}
        <div className="bg-white p-3.5 rounded-xl border border-[#e3ebf5] shadow-[0_1px_3px_rgba(11,18,32,0.03)]">
          <div className="flex justify-between items-center gap-2 mb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest truncate">
                Occupancy Rate
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider border shrink-0 ${occupancyTone.badge}`}>
                {occupancyTone.badgeLabel}
              </span>
            </div>
            <span className={`text-sm font-black tabular-nums leading-none shrink-0 ${occupancyTone.pctText}`}>
              {occupancyPct}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden ring-1 ring-inset ring-slate-200/70">
            <div
              className={`h-full rounded-full transition-all duration-500 relative ${occupancyTone.bar}`}
              style={{ width: `${barWidth}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100 text-[10px] font-bold">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="tabular-nums font-extrabold text-slate-900">{filledBeds}</span> occupied
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-500 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                <span className="tabular-nums font-extrabold text-slate-700">{vacantBeds}</span> available
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TINTED FOOTER ACTIONS BAND */}
      <div className="px-5 py-3.5 bg-[#f4f8fd] border-t border-[#e5edf7] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ActionButton
            icon={<QrCode size={13} />}
            label="QR"
            onClick={onQr}
            disabled={!canManage}
            tone="blue"
          />
          <ActionButton
            icon={<IndianRupee size={13} />}
            label="Rates"
            onClick={onPricing}
            disabled={!isApproved}
            tone="emerald"
            needsAttention={isApproved && !hasRates}
          />
          <ActionButton
            icon={<FileText size={13} />}
            label="T&C"
            onClick={onTerms}
            disabled={!isApproved}
            tone="slate"
            needsAttention={isApproved && !hasTerms}
          />
        </div>

        {canManage ? (
          <Link
            to="/pg-details"
            onClick={() => setActivePgDetailId(pg.id)}
            className="group/btn flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-[#0b1220] to-[#132544] hover:from-[#1d7af2] hover:to-[#1565d8] text-white rounded-xl font-black text-[9px] uppercase tracking-widest transition-all duration-200 active:scale-95 shadow-[0_4px_12px_rgba(11,18,32,0.18)] hover:shadow-[0_6px_16px_rgba(29,122,242,0.32)] hover:-translate-y-[1px] whitespace-nowrap"
          >
            Manage <ArrowRight size={13} className="transition-transform duration-200 group-hover/btn:translate-x-0.5" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleBlockedManage}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-amber-100 transition-all active:scale-95 whitespace-nowrap cursor-not-allowed"
          >
            Manage <AlertCircle size={13} />
          </button>
        )}
      </div>
    </div>
  )
})

const PgListRow = React.forwardRef(({ pg, subPending = false, onPricing, onTerms, onQr, onUnapproved, onIncompleteSetup }, ref) => {
  const { setActivePgDetailId } = useAppScope()
  const occupancyPct = pg.totalBeds > 0 ? Math.round(((pg.filledBeds || 0) / pg.totalBeds) * 100) : 0
  const isApproved = Boolean(pg.approved || pg.status === 'APPROVED')
  const hasRates = Array.isArray(pg.pricingList) && pg.pricingList.length > 0
  const hasTerms = Boolean(pg.termsAndConditionsUrl)
  const canManage = isApproved && !subPending && hasRates && hasTerms

  const handleBlockedManage = () => {
    if (!isApproved) onUnapproved?.()
    else onIncompleteSetup?.()
  }

  return (
    <div
      ref={ref}
      className="group rounded-2xl border border-[#e7edf5] hover:border-[#cce1fb] shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden bg-white flex flex-col lg:flex-row"
    >
      {/* LEFT NAVBAR-MATCHED GRADIENT PANEL */}
      <div className="lg:w-[34%] xl:w-[36%] p-4 sm:p-5 text-white bg-gradient-to-br from-[#0b1220] via-[#101a2d] to-[#172542] flex flex-col justify-between gap-3 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-white/10 blur-xl pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shrink-0">
              <Building2 size={19} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-tight truncate">
                {pg.pgName}
              </h3>
              <p className="text-[9px] font-black text-indigo-200 uppercase tracking-widest truncate">
                {pg.businessName || 'Accommodation'}
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest backdrop-blur-sm border ${
              isApproved
                ? 'bg-emerald-500/25 text-emerald-100 border-emerald-300/40'
                : 'bg-amber-400/25 text-amber-100 border-amber-300/40'
            }`}
          >
            {isApproved ? 'Approved' : 'Verifying'}
          </span>
        </div>

        <div className="relative z-10 flex items-center gap-1.5 text-white/85">
          <MapPin size={13} className="shrink-0 text-white/80" />
          <p className="text-[9px] font-bold uppercase tracking-widest truncate">
            {pg.address?.areaLocality || 'Area'}, {pg.address?.city}
          </p>
        </div>
      </div>

      {/* RIGHT METRICS & ACTIONS */}
      <div className="flex-1 p-4 sm:p-5 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3.5 bg-gradient-to-b from-[#f6f9fe] to-white">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 min-w-0">
          <StatItem label="Floors" value={pg.pgFloors || pg.totalFloors || 0} icon={Layers} tone="slate" />
          <StatItem label="Beds" value={pg.totalBeds || 0} icon={BedDouble} tone="blue" />
          <StatItem label="Occupied" value={pg.filledBeds || 0} icon={UserCheck} tone="emerald" />
          <StatItem label="Rate" value={`${occupancyPct}%`} icon={Percent} tone="indigo" />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <ActionButton icon={<QrCode size={13} />} label="QR" onClick={onQr} disabled={!canManage} tone="blue" />
            <ActionButton icon={<IndianRupee size={13} />} label="Rates" onClick={onPricing} disabled={!isApproved} tone="emerald" needsAttention={isApproved && !hasRates} />
            <ActionButton icon={<FileText size={13} />} label="T&C" onClick={onTerms} disabled={!isApproved} tone="slate" needsAttention={isApproved && !hasTerms} />
          </div>

          {canManage ? (
            <Link
              to="/pg-details"
              onClick={() => setActivePgDetailId(pg.id)}
              className="group/btn flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-[#0b1220] to-[#132544] hover:from-[#1d7af2] hover:to-[#1565d8] text-white rounded-xl font-black text-[9px] uppercase tracking-widest transition-all duration-200 active:scale-95 shadow-[0_4px_12px_rgba(11,18,32,0.18)] hover:shadow-[0_6px_16px_rgba(29,122,242,0.32)] whitespace-nowrap"
            >
              Manage <ArrowRight size={13} className="transition-transform duration-200 group-hover/btn:translate-x-0.5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBlockedManage}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-amber-100 transition-all active:scale-95 whitespace-nowrap cursor-not-allowed"
            >
              Manage <AlertCircle size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
})

const STAT_TONES = {
  slate: {
    card: 'bg-white border-slate-200/80 hover:border-slate-300',
    iconWrap: 'bg-slate-100 text-slate-600 border-slate-200/80',
    value: 'text-[#172033]'
  },
  blue: {
    card: 'bg-[#f1f7ff] border-[#d6e6fc] hover:border-[#b3d1fa]',
    iconWrap: 'bg-white text-[#1d7af2] border-[#cce1fb]',
    value: 'text-[#0f3d7a]'
  },
  emerald: {
    card: 'bg-emerald-50/75 border-emerald-200/75 hover:border-emerald-300',
    iconWrap: 'bg-white text-emerald-600 border-emerald-200/80',
    value: 'text-emerald-700'
  },
  indigo: {
    card: 'bg-indigo-50/65 border-indigo-200/75 hover:border-indigo-300',
    iconWrap: 'bg-white text-indigo-600 border-indigo-200/80',
    value: 'text-indigo-700'
  }
}

function StatItem({ label, value, icon: Icon, tone = 'slate', isAccent = false }) {
  const styles = STAT_TONES[isAccent ? 'emerald' : tone] || STAT_TONES.slate
  return (
    <div className={`rounded-xl p-2.5 border flex flex-col justify-between transition-all duration-200 shadow-[0_1px_2px_rgba(11,18,32,0.03)] hover:shadow-sm min-w-0 ${styles.card}`}>
      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <span className="text-[7.5px] sm:text-[8px] font-black text-slate-500 uppercase tracking-wider truncate">
          {label}
        </span>
        {Icon && (
          <span className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 shadow-2xs ${styles.iconWrap}`}>
            <Icon size={12} strokeWidth={2.5} />
          </span>
        )}
      </div>
      <span className={`text-lg font-black tabular-nums leading-none ${styles.value}`}>
        {value}
      </span>
    </div>
  )
}

const ACTION_TONES = {
  blue: {
    icon: 'text-[#1d7af2]',
    hover: 'hover:border-[#b9d4fa] hover:bg-[#eaf3ff] hover:text-[#1565d8]'
  },
  emerald: {
    icon: 'text-emerald-600',
    hover: 'hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700'
  },
  slate: {
    icon: 'text-slate-600',
    hover: 'hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
  }
}

function ActionButton({ icon, label, onClick, disabled = false, tone = 'slate', needsAttention = false }) {
  const styles = ACTION_TONES[tone] || ACTION_TONES.slate
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      title={disabled ? 'Available after Admin Approval' : needsAttention ? `${label} (setup required)` : label}
      className={`relative flex items-center gap-1.5 px-2.5 py-2 rounded-xl border transition-all duration-200 shrink-0 ${
        disabled
          ? 'bg-slate-100 border-slate-200/60 text-slate-400 opacity-50 cursor-not-allowed'
          : needsAttention
            ? 'bg-amber-50/90 border-amber-200 text-amber-800 hover:bg-amber-100 cursor-pointer shadow-2xs hover:-translate-y-[1px]'
            : `bg-white border-[#dde6f2] text-slate-700 cursor-pointer shadow-[0_1px_2px_rgba(11,18,32,0.04)] hover:shadow-sm hover:-translate-y-[1px] ${styles.hover}`
      }`}
    >
      <span className={disabled ? 'text-slate-400' : needsAttention ? 'text-amber-600' : styles.icon}>{icon}</span>
      <span className="text-[9px] font-black uppercase tracking-wider">{label}</span>
      {needsAttention && !disabled && (
        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
      )}
    </button>
  )
}

function EmptyState({ onAdd, isSearch = false }) {
  return (
    <div
      className="bg-white rounded-2xl border-2 border-dashed border-slate-200 py-24 text-center px-6 shadow-sm"
    >
      <div className="mx-auto w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mb-6 border border-slate-100">
        <Building2 size={36} />
      </div>
      <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
        {isSearch ? 'No matching properties found' : 'No PG Properties Found'}
      </h3>
      <p className="mt-2 text-[10px] font-black text-slate-400 uppercase tracking-widest max-w-sm mx-auto">
        {isSearch
          ? 'Try adjusting your search terms or filter criteria.'
          : 'Add your first PG property to begin managing floors, beds, tenants, and collections.'}
      </p>
      {!isSearch && (
        <button
          onClick={onAdd}
          className="mt-8 inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
        >
          <Plus size={16} /> Add Your First PG
        </button>
      )}
    </div>
  )
}

const Modal = React.forwardRef(({ children, onClose, title, subtitle, icon, className = "max-w-2xl" }, ref) => {
  return (
    <div
      ref={ref}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-hidden"
    >
      <div
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
        onClick={onClose}
      />
      <div
        className={`relative w-full ${className} bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200`}
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 bg-[#eaf3ff] text-[#1d7af2] rounded-xl flex items-center justify-center shrink-0 border border-[#cce1fb] shadow-sm">
              {React.isValidElement(icon) ? icon : React.cloneElement(icon, { size: 20 })}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-slate-900 uppercase tracking-tight leading-none truncate">{title}</h3>
              <p className="text-[9px] font-black text-[#1d7af2] uppercase tracking-widest mt-1 truncate">{subtitle || 'Property Manager'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2.5 bg-slate-50 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all border border-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  )
})

function SectionHeader({ title }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-1 w-5 bg-[#1d7af2] rounded-full" />
      <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{title}</h4>
    </div>
  )
}

function FormInput({ label, value, onChange, placeholder, type = 'text', readOnly = false, required = false, icon: Icon, rightSlot }) {
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-semibold text-slate-700 leading-none">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      <div className="relative group">
        {Icon && (
          <Icon
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#1d7af2] transition-colors pointer-events-none"
          />
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          readOnly={readOnly}
          placeholder={placeholder}
          required={required}
          className={`w-full rounded-lg border border-slate-200 ${Icon ? 'pl-8' : 'pl-3'} ${rightSlot ? 'pr-20' : 'pr-3'} py-2 text-[13px] font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal outline-none focus:ring-2 focus:ring-[#1d7af2]/15 focus:border-[#1d7af2] transition-all ${
            readOnly
              ? 'bg-slate-100/80 text-slate-600 border-slate-200/80 cursor-not-allowed'
              : 'bg-white hover:border-slate-300'
          } ${type === 'number' ? '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none' : ''}`}
        />
        {rightSlot && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
            {rightSlot}
          </div>
        )}
      </div>
    </div>
  )
}
