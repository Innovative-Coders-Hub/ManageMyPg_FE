import React, { useEffect, useState } from 'react'
import AuthImage from '../components/AuthImage'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAppScope } from '../context/AppScopeContext'
import { motion, AnimatePresence } from 'framer-motion'
import dayjs from 'dayjs'
import { getBillingCycleForMonth } from '../components/utills/billingUtils'
import SEO from '../components/SEO'
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Building2,
  Bed as BedIcon,
  CreditCard,
  Briefcase,
  User,
  Users,
  ShieldCheck,
  FileText,
  Clock,
  History,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Building,
  Hash,
  Activity,
  ThumbsUp,
  Printer,
  Download,
  X
} from 'lucide-react'
import { getTenantDetails, approveTenant, markRentAsPaid, extendShortTermStay, getPgDetailsById, getOwnerProfile, assignTenantToBed } from '../api/ownerAuth'
import toast from 'react-hot-toast'
import PaymentModal from '../components/models/PaymentModal'
import PageLoader from '../components/PageLoader'
import { printRentReceipt } from '../components/PrintRentReceipt'
import { numberToWords } from '../components/utills/numberUtils'
import TenantDocumentViewer from '../components/TenantDocumentViewer'

const IMAGE_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.managemypg.com/managemypg'

export default function TenantDetails() {
  const { tenantId: routeTenantId } = useParams()
  const { activeTenantId, activePgId, setActiveBedId } = useAppScope()
  const tenantId = routeTenantId || activeTenantId
  const navigate = useNavigate()
  const [tenant, setTenant] = useState(null)
  const [loading, setLoading] = useState(true)
  const [approving, setApproving] = useState(false)
  const [extendingStay, setExtendingStay] = useState(false)

  const handleExtendStay = async (extraDays) => {
    if (!tenantId || extendingStay) return
    setExtendingStay(true)
    try {
      await extendShortTermStay(tenantId, { extraDays })
      toast.success(`Stay extended by ${extraDays} day${extraDays > 1 ? 's' : ''}!`)
      await fetchDetails(true)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to extend stay')
    } finally {
      setExtendingStay(false)
    }
  }
  const [assigningBed, setAssigningBed] = useState(false)
  const [error, setError] = useState(null)
  const [selectedRent, setSelectedRent] = useState(null)
  const [imgError, setImgError] = useState(false)
  const [previewImage, setPreviewImage] = useState(null)

  const fetchDetails = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const data = await getTenantDetails(tenantId)
      setTenant(data)
    } catch (err) {
      setError('Failed to load tenant details')
      console.error(err)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    if (!tenantId) {
      navigate('/tenants', { replace: true })
      return
    }
    fetchDetails()
  }, [tenantId, navigate])

  const handleApprove = async () => {
    try {
      setApproving(true)
      const updatedTenant = await approveTenant(tenantId)
      setTenant(updatedTenant)
      toast.success('Tenant approved successfully!')
    } catch (err) {
      toast.error('Failed to approve tenant')
      console.error(err)
    } finally {
      setApproving(false)
    }
  }

  const handleConfirmAssignment = async () => {
    const bedId = tenant?.bookingDetails?.bedId || tenant?.bookingDetails?.id
    if (!bedId) {
      toast.error('Booking bed ID not found')
      return
    }
    try {
      setAssigningBed(true)
      await assignTenantToBed(bedId, tenantId)
      toast.success(`Assigned ${tenant.name} to Bed ${tenant.bookingDetails?.bedName || ''}!`)
      fetchDetails(true)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to assign bed')
      console.error(err)
    } finally {
      setAssigningBed(false)
    }
  }

  const handlePayment = async (payload) => {
    try {
      const requestBody = {
        paymentId: selectedRent?.id || null,
        rentMonth: payload.rentMonth,
        rent: payload.rent,
        paidAmount: payload.paidAmount,
        advance: payload.advance,
        pending: payload.pending,
        modeOfPayment: payload.modeOfPayment,
        paidDate: payload.paidDate,
        remarks: payload.remarks,
        referralRewardIds: payload.referralRewardIds || []
      }

      await markRentAsPaid(tenantId, requestBody)
      setSelectedRent(null)
      toast.success('Payment recorded successfully!')
      fetchDetails(true)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to record payment')
      console.error(err)
    }
  }

  const handlePrintReceipt = async (rent, specificReceipt = null) => {
    if (!rent || rent.status !== 'PAID' || Number(rent.pending || 0) > 0) {
      toast.error(
        tenant?.joiningType === 'DAILY' || tenant?.joiningType === 'WEEKLY'
          ? 'Receipt download is only available after the full stay rent is paid.'
          : 'Receipt download is only available after the full monthly rent is paid.'
      )
      return
    }
    const targetReceipt = specificReceipt || (Array.isArray(rent.receipts) && rent.receipts.length > 0 ? rent.receipts[0] : null)
    const isHistorical = !targetReceipt || !targetReceipt.verificationUrl
    let pgInfo = {
      name: tenant.pgName,
      address: tenant.pgAddress,
      phone: tenant.pgPhone
    }
    let ownerInfo = {
      name: tenant.ownerName
    }

    const pgIdForReceipt = tenant?.pgDetailsId || tenant?.pgId || activePgId
    try {
      const [pgRes, ownerRes] = await Promise.all([
        pgIdForReceipt ? getPgDetailsById(pgIdForReceipt).catch(() => null) : null,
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

    const bedParts = (tenant.bedDetail || '').split('/').map(s => s.trim()).filter(Boolean)
    const parsedRoomName = tenant.roomName || (bedParts.length >= 3 ? bedParts[1] : (bedParts.length === 2 ? bedParts[0] : ''))
    const parsedBedName = bedParts.length >= 2 ? bedParts[bedParts.length - 1] : (tenant.bedDetail || '')

    const effectiveStayType = targetReceipt?.stayType || tenant.joiningType || 'MONTHLY'
    const isShortTermReceipt = effectiveStayType === 'DAILY' || effectiveStayType === 'WEEKLY'
    const receiptData = {
      receipt: {
        id: targetReceipt?.id || null,
        receiptNumber: targetReceipt?.receiptNumber || '',
        stayType: effectiveStayType,
        verificationUrl: targetReceipt?.verificationUrl || null,
        isHistorical,
        issuedAt: targetReceipt?.paidAt || rent.paidDate || new Date(),
      },
      pg: pgInfo,
      owner: ownerInfo,
      tenant: {
        name: tenant.name,
        mobile: tenant.mobileNumber,
        dateOfJoining: tenant.dateOfJoining,
        expectedCheckoutDate: tenant.expectedCheckoutDate,
        joiningType: tenant.joiningType
      },
      bed: {
        roomName: parsedRoomName,
        bedName: parsedBedName
      },
      billing: {
        stayType: effectiveStayType,
        status: rent.status,
        pending: rent.pending,
        period: {
          from: targetReceipt?.billingPeriodFrom || (isShortTermReceipt ? tenant.dateOfJoining : (getBillingCycleForMonth(tenant.dateOfJoining, rent.rentMonth)?.from || rent.dueDate)),
          to: targetReceipt?.billingPeriodTo || (isShortTermReceipt ? (tenant.expectedCheckoutDate || tenant.dateOfJoining) : (getBillingCycleForMonth(tenant.dateOfJoining, rent.rentMonth)?.to || dayjs(rent.dueDate).endOf('month').toISOString()))
        },
        amount: {
          paid: targetReceipt?.amountPaid ?? rent.paidAmount,
          totalPaid: rent.paidAmount,
          monthlyRent: rent.rentAmount,
          referralDiscountAmount: rent.referralDiscountAmount || 0,
          referralCode: rent.referralCode || '',
          netPayable: rent.netPayableAmount ?? Math.max(0, Number(rent.rentAmount || 0) - Number(rent.referralDiscountAmount || 0)),
          appliedReferrals: rent.appliedReferrals || [],
          inWords: `${numberToWords(targetReceipt?.amountPaid ?? rent.paidAmount)} only`
        },
        payment: {
          mode: targetReceipt?.paymentMode || rent.modeOfPayment || 'CASH',
          paidAt: targetReceipt?.paidAt || rent.paidDate
        },
        remarks: targetReceipt?.remarks || rent.remarks || ''
      }
    }
    await printRentReceipt(receiptData)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center">
        <PageLoader show={true} fullScreen={false} message="Retrieving resident profile" />
      </div>
    )
  }

  if (error || !tenant) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] p-8 flex items-center justify-center">
        <div className="bg-white p-12 rounded-3xl border border-slate-200/80 shadow-xl text-center max-w-md">
          <div className="h-20 w-20 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-500 mx-auto mb-6">
            <AlertCircle size={40} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-2">Profile Unavailable</h2>
          <p className="text-slate-500 font-medium mb-8 text-sm">{error || 'Resident profile could not be located.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 w-full px-6 py-3.5 bg-slate-900 text-white rounded-2xl font-black text-[10px] tracking-normal hover:bg-indigo-600 transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <ArrowLeft size={16} /> Return to Directory
          </button>
        </div>
      </div>
    )
  }

  const profileImageUrl = tenant.profileImageUrl
    ? (tenant.profileImageUrl.startsWith('http') ? tenant.profileImageUrl : `${IMAGE_BASE_URL}${tenant.profileImageUrl}`)
    : null

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-24">
      <SEO
        title={tenant ? `${tenant.name} - Resident Profile` : 'Resident Profile'}
        description={tenant ? `Detailed profile for ${tenant.name} at ${tenant.pgName}. View rent ledger, personal details, and verification documents.` : 'View resident profile and rent ledger.'}
        canonical={`/tenant-details/${tenantId}`}
      />

      {/* HEADER BAR WITH RESIDENT IDENTIFIER */}
      <div className="mmp-page-header py-4 sm:py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            {/* LEFT PROFILE HIGHLIGHT */}
            <div className="flex items-center gap-3.5 md:gap-4 min-w-0">
              <button
                onClick={() => navigate(-1)}
                className="h-9 w-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-all shrink-0 cursor-pointer active:scale-95"
                title="Back to Directory"
              >
                <ArrowLeft size={16} />
              </button>

              <div className="relative group shrink-0">
                <div className="relative h-14 w-14 md:h-16 md:w-16 rounded-2xl bg-white border-2 border-white/20 shadow-md overflow-hidden flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                     onClick={() => profileImageUrl && !imgError && setPreviewImage({ url: profileImageUrl, title: tenant.name })}
                >
                  {profileImageUrl && !imgError ? (
                    <AuthImage
                      src={profileImageUrl}
                      alt={tenant.name}
                      className="h-full w-full object-cover"
                      fallback={
                        <div className="h-full w-full bg-[#1d7af2] flex items-center justify-center text-white font-black text-lg">
                          {tenant.name ? tenant.name.charAt(0).toUpperCase() : '?'}
                        </div>
                      }
                    />
                  ) : (
                    <div className="h-full w-full bg-[#1d7af2] flex items-center justify-center text-white font-black text-lg">
                      {tenant.name ? tenant.name.charAt(0).toUpperCase() : '?'}
                    </div>
                  )}
                </div>
                {tenant.approved && (
                  <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-emerald-500 rounded-lg border-2 border-[#0f172a] flex items-center justify-center text-white shadow-xs">
                    <CheckCircle2 size={11} />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h1 className="text-lg md:text-xl font-bold text-white tracking-tight truncate leading-tight">
                    {tenant.name}
                  </h1>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-black tracking-wider border ${
 tenant.vacated
 ? 'bg-rose-500/20 text-rose-200 border-rose-400/30'
 : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
 }`}>
                      {tenant.vacated ? 'Vacated' : 'Active Resident'}
                    </span>
                    {tenant.approved && (
                      <span className="bg-[#1d7af2]/25 text-blue-200 border border-blue-400/30 px-2 py-0.5 rounded-md text-[9px] font-black tracking-wider">
                        Verified
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-slate-300 tracking-wider">
                  <span className="truncate">
                    {[tenant.pgName, tenant.roomName, tenant.bedDetail].filter(Boolean).join(' • ') || 'Allocation Pending'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-300 shrink-0">
                    <Clock size={11} className="text-blue-400" />
                    Joined {dayjs(tenant.dateOfJoining).format('DD MMM YYYY')}
                  </span>
                </div>
              </div>
            </div>

            {/* HEADER ACTIONS */}
            {!tenant.approved && (
              <div className="flex items-center gap-3 self-start sm:self-center shrink-0">
                <button
                  onClick={handleApprove}
                  disabled={approving}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 text-white rounded-xl font-black text-[10px] tracking-normal hover:bg-emerald-600 transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {approving ? <Loader2 size={14} className="animate-spin" /> : <ThumbsUp size={14} strokeWidth={2.5} />}
                  Approve Resident
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 space-y-6">
        {/* QUICK EXECUTIVE STATS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <HeaderStat
            label={
              tenant.joiningType === 'DAILY'
                ? 'Daily Rent'
                : tenant.joiningType === 'WEEKLY'
                  ? 'Weekly Rent'
                  : 'Monthly Rent'
            }
            value={`₹${(tenant.monthlyRent || 0).toLocaleString()}`}
            icon={<CreditCard />}
            color="indigo"
          />
          <HeaderStat
            label="Security Deposit"
            value={
              tenant.advanceType === 'NO_ADVANCE' || tenant.joiningType === 'DAILY' || tenant.joiningType === 'WEEKLY'
                ? 'No Advance'
                : `₹${(tenant.advance || 0).toLocaleString()}`
            }
            icon={<ShieldCheck />}
            color="emerald"
          />
          <HeaderStat label="Outstanding Dues" value={`₹${(tenant.pending || 0).toLocaleString()}`} icon={<AlertCircle />} color={tenant.pending > 0 ? 'rose' : 'slate'} />
          <HeaderStat label="Sharing Model" value={`${tenant.sharing || 1} Sharing`} icon={<Users />} color="purple" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* LEFT COLUMN: CORE RESIDENT INFO & LEDGER (8 COLS) */}
          <div className="lg:col-span-8 space-y-6">

            {/* PENDING BOOKING & CONFIRM ASSIGNMENT CARD */}
            {tenant.bookingDetails && !tenant.bedDetail && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-500/10 border-2 border-amber-400/60 rounded-3xl p-6 shadow-md relative overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0 shadow-sm">
                      <Calendar size={24} />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[9px] font-black tracking-wider">
                          Pending Booking
                        </span>
                      </div>
                      <h3 className="text-base font-black text-slate-900 tracking-tight">
                        Reserved Bed: <span className="text-amber-700">{tenant.bookingDetails.bedName || 'N/A'}</span>
                        {tenant.bookingDetails.roomName && ` in ${tenant.bookingDetails.roomName}`}
                      </h3>
                      <p className="text-xs font-semibold text-slate-600">
                        This resident has a confirmed booking for this bed. Verify details before confirming assignment.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleConfirmAssignment}
                    disabled={assigningBed}
                    className="px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl font-black text-[10.5px] tracking-wider shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                  >
                    {assigningBed ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={16} strokeWidth={2.5} />
                    )}
                    Confirm & Assign Bed
                  </button>
                </div>
              </motion.div>
            )}

            {/* PERSONAL PROFILE CARD */}
            <Section title="Personal Profile" icon={<User />} color="indigo">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                <InfoItem label="Full Legal Name" value={tenant.name} icon={<User />} color="indigo" />
                <InfoItem label="Guardian / Parent Name" value={tenant.sonOf} icon={<Users />} color="blue" />
                <InfoItem label="Date of Birth" value={tenant.dateOfBirth ? dayjs(tenant.dateOfBirth).format('DD MMMM YYYY') : 'N/A'} icon={<Calendar />} color="amber" />
                <InfoItem label="Age" value={tenant.age ? `${tenant.age} Years` : 'N/A'} icon={<Activity />} color="rose" />
                <InfoItem label="Aadhaar ID Number" value={tenant.aadhaarNumber ? `XXXX XXXX ${tenant.aadhaarNumber.slice(-4)}` : 'N/A'} icon={<ShieldCheck />} color="emerald" />
                <InfoItem label="Blood Group" value={tenant.bloodGroup || 'N/A'} icon={<Activity />} color="rose" />
                <InfoItem label="Educational Qualification" value={tenant.qualification || 'N/A'} icon={<Briefcase />} color="purple" />
              </div>
            </Section>

            {/* CONTACT & EMPLOYMENT CARD */}
            <Section title="Professional & Emergency Contact" icon={<Briefcase />} color="purple">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                <InfoItem label="Email Address" value={tenant.email} icon={<Mail />} color="indigo" />
                <InfoItem label="Primary Mobile" value={tenant.mobileNumber} icon={<Phone />} color="emerald" />
                <InfoItem label="Emergency Contact" value={tenant.parentNumber} icon={<Phone />} color="rose" />
                <InfoItem label="Workplace / Institution" value={tenant.workCompany || 'N/A'} icon={<Building />} color="amber" />
                <InfoItem label="Vehicle Number" value={tenant.vehicleNumber || 'No Vehicle'} icon={<Hash />} color="slate" />
              </div>
            </Section>

            {/* PERMANENT ADDRESS CARD */}
            <Section title="Permanent Address" icon={<MapPin />} color="rose">
              {tenant.address ? (
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 flex items-start gap-4">
                  <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-rose-600 shadow-xs shrink-0 mt-0.5">
                    <MapPin size={18} strokeWidth={2.2} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-800 leading-relaxed">
                      {tenant.address.address}, {tenant.address.areaLocality}<br />
                      {tenant.address.landmark && `${tenant.address.landmark}, `}
                      {tenant.address.city}, {tenant.address.district && `${tenant.address.district}, `} {tenant.address.state} - {tenant.address.pinCode}<br />
                      {tenant.address.country || 'India'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-[10px] font-black text-slate-400 tracking-normal">No address details registered</p>
              )}
            </Section>

            {/* RENT LEDGER TABLE SECTION */}
            <Section title="Rent Payment Ledger" icon={<History />} color="emerald">
              <div className="overflow-x-auto bg-white border border-slate-200/80 rounded-2xl shadow-xs">
                <table className="w-full text-left border-collapse min-w-[750px]">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="px-5 py-3.5 text-[9px] font-black tracking-normal">Billing Month</th>
                      <th className="px-5 py-3.5 text-[9px] font-black tracking-normal">Due / Settlement Date</th>
                      <th className="px-5 py-3.5 text-[9px] font-black tracking-normal">Total Due / Settlement</th>
                      <th className="px-5 py-3.5 text-[9px] font-black tracking-normal">Paid Amount</th>
                      <th className="px-5 py-3.5 text-[9px] font-black tracking-normal">Paid On</th>
                      <th className="px-5 py-3.5 text-[9px] font-black tracking-normal">Status</th>
                      <th className="px-5 py-3.5 text-[9px] font-black tracking-normal text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tenant.rentResponse && tenant.rentResponse.length > 0 ? (
                      tenant.rentResponse.map((rent, idx) => {
                        const isSettlement = !rent.rentMonth || (typeof rent.remarks === 'string' && rent.remarks.startsWith('Final Settlement:'))
                        const isMonthlyTenant = !tenant.joiningType || tenant.joiningType === 'MONTHLY'
                        const cycle = !isSettlement && isMonthlyTenant
                          ? getBillingCycleForMonth(tenant.dateOfJoining, rent.rentMonth)
                          : null
                        const dueDate = cycle?.from || rent.dueDate || (rent.rentMonth ? `${rent.rentMonth}-01` : null)
                        const isBeforeDueDate = dueDate && dayjs(dueDate).isValid() && dayjs(dueDate).startOf('day').isAfter(dayjs().startOf('day'), 'day')
                        const paidAmount = Number(rent.paidAmount || 0)
                        const refundAmount = Number(rent.refundAmount || 0)
                        const statusLabel = isSettlement
                          ? paidAmount > 0
                            ? 'PAID'
                            : refundAmount > 0
                              ? 'REFUNDED'
                              : 'SETTLED'
                          : rent.status
                        const isClosed = isSettlement || rent.status === 'PAID'
                        return (
                        <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-4">
                            <span className="text-[11px] font-black text-slate-900 tracking-wider block">
                              {rent.rentMonth || (isSettlement ? 'Final Settlement' : 'Rental Payment')}
                            </span>
                            {rent.modeOfPayment && (
                              <span className="text-[8px] font-bold text-slate-400 tracking-normal block">{rent.modeOfPayment}</span>
                            )}
                            {isSettlement && rent.remarks && (
                              <span className="text-[9px] font-bold text-slate-500 block mt-1 max-w-xs leading-snug">
                                {rent.remarks}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <span className="text-[10px] font-bold text-slate-600 tracking-wider">
                              {dueDate && dayjs(dueDate).isValid() ? dayjs(dueDate).format('DD MMM YYYY') : 'N/A'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-col">
                              <span className="text-[11px] font-black text-slate-900 tracking-tight">₹{(Number(rent.rentAmount || 0) + Number(rent.lateFee || 0)).toLocaleString('en-IN')}</span>
                              {((isSettlement && (Number(rent.charges || 0) > 0 || refundAmount > 0)) || Number(rent.lateFee || 0) > 0 || Number(rent.referralDiscountAmount || 0) > 0) && (
                                <div className="flex flex-wrap gap-1 mt-0.5">
                                  {Number(rent.referralDiscountAmount || 0) > 0 && (
                                    <span className="text-[7px] px-1 bg-emerald-50 text-emerald-700 rounded font-black">
                                      {rent.referralCode || 'Coupon'}: -₹{Number(rent.referralDiscountAmount).toLocaleString('en-IN')}
                                    </span>
                                  )}
                                  {isSettlement && Number(rent.charges || 0) > 0 && <span className="text-[7px] px-1 bg-blue-50 text-blue-600 rounded font-black">Chg: ₹{Number(rent.charges).toLocaleString('en-IN')}</span>}
                                  {Number(rent.lateFee || 0) > 0 && <span className="text-[7px] px-1 bg-amber-50 text-amber-600 rounded font-black">Fee: ₹{Number(rent.lateFee).toLocaleString('en-IN')}</span>}
                                  {isSettlement && refundAmount > 0 && <span className="text-[7px] px-1 bg-rose-50 text-rose-600 rounded font-black">Ref: ₹{refundAmount.toLocaleString('en-IN')}</span>}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-emerald-600">
                            <span className="text-[11px] font-black tracking-tight">₹{(rent.paidAmount || 0).toLocaleString()}</span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="text-[10px] font-bold text-slate-500 tracking-wider">
                              {rent.paidDate
                                ? dayjs(rent.paidDate).format('DD MMM YYYY')
                                : isSettlement || rent.status === 'PAID'
                                  ? '—'
                                  : 'PENDING'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-0.5 rounded-md text-[8px] font-black tracking-normal border ${
 isClosed ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : rent.status === 'PARTIALLY_PAID' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-600 border-rose-100'
 }`}>
                              {statusLabel}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex flex-col items-end gap-1.5">
                              {isSettlement ? (
                                <span className="px-3 py-1 text-[9px] font-black tracking-normal text-slate-400">—</span>
                              ) : rent.status === 'PAID' && Number(rent.pending || 0) <= 0 ? (
                                Array.isArray(rent.receipts) && rent.receipts.length > 0 ? (
                                  rent.receipts.map((r) => (
                                    <button
                                      key={r.id || r.receiptNumber}
                                      onClick={() => handlePrintReceipt(rent, r)}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-200 cursor-pointer shadow-xs text-[9px] font-black tracking-wider"
                                      title={`Download ${r.receiptNumber} (₹${Number(r.amountPaid || 0).toLocaleString()} • ${r.paymentMode || 'CASH'})`}
                                    >
                                      <Download size={12} />
                                      <span>{r.receiptNumber}</span>
                                      <span className="text-slate-400">• ₹{Number(r.amountPaid || 0).toLocaleString()}</span>
                                    </button>
                                  ))
                                ) : (
                                  <button
                                    onClick={() => handlePrintReceipt(rent)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg transition-all border border-amber-200 cursor-pointer shadow-xs text-[9px] font-black tracking-wider"
                                    title="Download Historical Record (Pre-Verification)"
                                  >
                                    <Download size={12} />
                                    <span>Download Receipt</span>
                                  </button>
                                )
                              ) : isBeforeDueDate ? (
                                <span
                                  title="Rent payment can be recorded on or after the due date"
                                  className="px-3 py-1 text-[9px] font-black tracking-normal text-slate-400"
                                >
                                  Available on {dayjs(dueDate).format('DD MMM YYYY')}
                                </span>
                              ) : (
                                <button
                                  onClick={() => setSelectedRent(rent)}
                                  className="px-3 py-1 bg-indigo-600 text-white text-[9px] font-black tracking-normal rounded-lg hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer"
                                >
                                  Mark Paid
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan="7" className="px-6 py-8 text-center text-[10px] font-black text-slate-400 tracking-normal">No rent transaction records found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>

          {/* RIGHT COLUMN: ACCOMMODATION & DOCUMENTS (4 COLS) */}
          <div className="lg:col-span-4 space-y-6">

            {/* ACCOMMODATION DETAILS CARD */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden group border border-slate-800">
              <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform duration-700 pointer-events-none">
                <BedIcon size={110} />
              </div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 text-indigo-400 mb-5">
                  <div className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
                  <span className="text-[10px] font-black tracking-normal">Accommodation Summary</span>
                </div>

                <div className="space-y-4 mb-6">
                  <div>
                    <p className="text-[9px] font-black text-slate-400 tracking-normal mb-0.5">Assigned PG</p>
                    <p className="text-base font-black tracking-tight">{tenant.pgName}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-400 tracking-normal mb-0.5">Room Allocation</p>
                    <p className="text-base font-black tracking-tight">{tenant.bedDetail || 'Not Assigned'}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-400 tracking-normal mb-0.5">Room Type</p>
                    <p className="text-base font-black tracking-tight">{tenant.roomType?.replace('_', ' ') || 'Standard'}</p>
                  </div>
                  {(tenant.joiningType === 'DAILY' || tenant.joiningType === 'WEEKLY') && (
                    <div className="rounded-xl p-3 bg-amber-500/15 border border-amber-400/40 space-y-2">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9px] font-black tracking-wider">
                        {tenant.joiningType} Stay
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[9px] font-bold text-slate-300 tracking-wider">Joined Date</p>
                          <p className="text-xs font-extrabold text-white mt-0.5">
                            {tenant.dateOfJoining ? dayjs(tenant.dateOfJoining).format('DD MMM YYYY') : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold text-amber-300 tracking-wider">Expected Checkout</p>
                          <p className="text-xs font-extrabold text-amber-200 mt-0.5">
                            {tenant.expectedCheckoutDate ? dayjs(tenant.expectedCheckoutDate).format('DD MMM YYYY') : 'N/A'}
                          </p>
                        </div>
                      </div>
                      {!tenant.vacated && (
                        <div className="pt-2 border-t border-amber-400/20 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-semibold text-amber-200/80 mr-1">Extend:</span>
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
                              className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400 text-amber-100 hover:text-slate-950 border border-amber-300/40 text-[10px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {(tenant.dateOfVacate || tenant.expectedVacatingDate) && (
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
                      <div>
                        <p className="text-[8px] font-black text-slate-400 tracking-normal mb-0.5">Vacate Date</p>
                        <p className="text-xs font-bold">{tenant.dateOfVacate ? dayjs(tenant.dateOfVacate).format('DD MMM YYYY') : 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 tracking-normal mb-0.5">Expected Vacating</p>
                        <p className="text-xs font-bold">{tenant.expectedVacatingDate ? dayjs(tenant.expectedVacatingDate).format('DD MMM YYYY') : 'N/A'}</p>
                      </div>
                    </div>
                  )}
                </div>

                {tenant.bedId && (
                  <Link
                    to={`/beds/${tenant.bedId}`}
                    onClick={() => setActiveBedId(tenant.bedId)}
                    className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-white text-slate-900 rounded-xl font-black text-[10px] tracking-normal hover:bg-indigo-50 transition-all shadow-md active:scale-95"
                  >
                     View Assigned Bed Details <ExternalLink size={14} />
                  </Link>
                )}
              </div>
            </div>

            {/* VERIFICATION DOCUMENTS SECTION */}
            <Section title="Verification Documents" icon={<ShieldCheck />} color="blue">
              <div className="space-y-3">
                {tenant.documents && tenant.documents.length > 0 ? (
                  tenant.documents.map((doc, idx) => (
                    <div key={idx} className="bg-white p-3.5 rounded-xl border border-slate-200/80 flex items-center justify-between group hover:border-indigo-300 transition-all shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                          <FileText size={16} strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-black text-slate-900 tracking-tight truncate">{doc.type}</p>
                          <p className="text-[8px] font-bold text-slate-400 tracking-wider truncate">
                            ID: {doc.type?.toUpperCase().includes('AADHAAR')
                              ? (doc.documentNumber ? `XXXX XXXX ${doc.documentNumber.slice(-4)}` : 'Verified')
                              : (doc.documentNumber || 'Verified')}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setPreviewImage({ id: doc.id, url: doc.url, title: doc.type })}
                        className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all cursor-pointer shadow-xs shrink-0"
                        title="View Document"
                      >
                        <ExternalLink size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="bg-slate-50 p-6 rounded-2xl border-2 border-dashed border-slate-200 text-center">
                    <p className="text-[10px] font-black text-slate-400 tracking-normal">No Documents Uploaded</p>
                  </div>
                )}
              </div>
            </Section>

            {/* ADMINISTRATIVE STATUS CARD */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="text-[10px] font-black text-slate-900 tracking-normal flex items-center gap-2 pb-2 border-b border-slate-100">
                <UserCheck size={16} className="text-indigo-600" /> Administrative Status
              </h3>
              <div className="space-y-3">
                <StatusToggle
                  label="Approval Status"
                  status={tenant.approved ? 'APPROVED' : 'PENDING'}
                  active={tenant.approved}
                />
                {!tenant.approved && (
                  <button
                    onClick={handleApprove}
                    disabled={approving}
                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-black text-[9px] tracking-normal hover:bg-emerald-700 transition-all disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {approving ? <Loader2 size={14} className="animate-spin" /> : <ThumbsUp size={14} />}
                    Approve Resident
                  </button>
                )}
                <StatusToggle label="Onboarding Status" status={tenant.approved ? 'COMPLETE' : 'IN-PROGRESS'} active={tenant.approved} />
                <StatusToggle label="Residency Status" status={tenant.vacated ? 'VACATED' : 'STAYING'} active={!tenant.vacated} />
                <StatusToggle label="Account Access" status={tenant.blocked ? 'BLOCKED' : 'ACTIVE'} active={!tenant.blocked} />
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* PAYMENT MODAL */}
      <AnimatePresence>
        {selectedRent && (
          <PaymentModal
            isOpen={!!selectedRent}
            tenantId={tenantId}
            onClose={() => setSelectedRent(null)}
            onSave={handlePayment}
            period={{
              key: selectedRent.rentMonth,
              label: selectedRent.rentMonth,
              from: selectedRent.dueDate,
              to: selectedRent.dueDate,
              __existing: selectedRent.id ? {
                paymentId: selectedRent.id,
                rent: selectedRent.rentAmount,
                amountPaid: selectedRent.paidAmount,
                pending: selectedRent.pending,
                modeOfPayment: selectedRent.modeOfPayment,
                remarks: selectedRent.remarks,
                referralDiscountAmount: selectedRent.referralDiscountAmount || 0,
                referralCode: selectedRent.referralCode || '',
                netPayableAmount: selectedRent.netPayableAmount,
                appliedReferrals: selectedRent.appliedReferrals || []
              } : null
            }}
            defaultRent={selectedRent.rentAmount}
          />
        )}
      </AnimatePresence>

      {/* IMAGE PREVIEW MODAL */}
      <AnimatePresence>
        {previewImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewImage(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            >
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                <span className="text-xs font-black tracking-normal">{previewImage.title}</span>
                <button
                  onClick={() => setPreviewImage(null)}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 bg-slate-100 flex items-center justify-center">
                <TenantDocumentViewer
                  documentId={previewImage.id}
                  documentUrl={previewImage.url}
                  title={previewImage.title}
                  imageClassName="max-h-[75vh] w-auto object-contain rounded-xl shadow-md"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* =====================================================
   HELPER SUB-COMPONENTS
===================================================== */
function HeaderStat({ label, value, icon, color }) {
  const colors = {
    indigo: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    rose: 'text-rose-600 bg-rose-50 border-rose-100',
    slate: 'text-slate-600 bg-slate-100 border-slate-200',
    purple: 'text-purple-600 bg-purple-50 border-purple-100',
    amber: 'text-amber-600 bg-amber-50 border-amber-100'
  }

  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all min-w-0">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${colors[color] || colors.indigo}`}>
        {React.cloneElement(icon, { size: 18, strokeWidth: 2.2 })}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-black text-slate-400 tracking-wider leading-none mb-1.5 truncate">{label}</p>
        <p className="text-sm sm:text-base font-black text-slate-900 truncate leading-none">{value}</p>
      </div>
    </div>
  )
}

function Section({ title, icon, children, color = "indigo" }) {
  const colors = {
    indigo: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    rose: 'text-rose-600 bg-rose-50 border-rose-100',
    purple: 'text-purple-600 bg-purple-50 border-purple-100',
    amber: 'text-amber-600 bg-amber-50 border-amber-100',
    blue: 'text-blue-600 bg-blue-50 border-blue-100'
  }

  const colorClass = colors[color] || colors.indigo

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5 px-1">
        <div className={`h-8 w-8 rounded-lg border flex items-center justify-center shadow-xs ${colorClass}`}>
          {React.cloneElement(icon, { size: 16, strokeWidth: 2.2 })}
        </div>
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      </div>
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        {children}
      </div>
    </div>
  )
}

function InfoItem({ label, value, icon, color = "indigo" }) {
  const colors = {
    indigo: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    rose: 'text-rose-600 bg-rose-50 border-rose-100',
    purple: 'text-purple-600 bg-purple-50 border-purple-100',
    amber: 'text-amber-600 bg-amber-50 border-amber-100',
    blue: 'text-blue-600 bg-blue-50 border-blue-100',
    slate: 'text-slate-600 bg-slate-50 border-slate-100',
    cyan: 'text-cyan-600 bg-cyan-50 border-cyan-100'
  }

  const colorClass = colors[color] || colors.indigo

  return (
    <div className="flex gap-3.5 items-center group">
      <div className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs ${colorClass}`}>
        {React.cloneElement(icon, { size: 15, strokeWidth: 2.2 })}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold text-slate-400 tracking-wider mb-0.5">{label}</p>
        <p className="text-sm font-semibold text-slate-900 truncate">{value || 'N/A'}</p>
      </div>
    </div>
  )
}

function StatusToggle({ label, status, active }) {
  return (
    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/80">
      <span className="text-[9px] font-black text-slate-500 tracking-wider">{label}</span>
      <span className={`px-2.5 py-0.5 rounded-md text-[8px] font-black tracking-normal border ${
 active ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'
 }`}>
        {status}
      </span>
    </div>
  )
}
