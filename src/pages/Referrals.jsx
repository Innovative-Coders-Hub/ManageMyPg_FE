import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'
import {
  Building2,
  Gift,
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react'
import { getApprovedPgs as getAllPgs } from '../api/ownerDashboardApi'
import { getPgReferralsByMonth } from '../api/ownerAuth'
import { useAppScope } from '../context/AppScopeContext'
import CustomDropdown from '../components/CustomDropdown'
import AuthImage from '../components/AuthImage'
import SEO from '../components/SEO'

const ReferralAvatar = ({ name, src, tone = 'bg-indigo-600' }) => {
  const initials = name
    ? name.split(' ').filter(Boolean).slice(0, 2).map(s => s[0]?.toUpperCase()).join('')
    : '?'
  return (
    <div className={`w-8 h-8 rounded-xl ${tone} text-white font-black text-[11px] flex items-center justify-center shrink-0 overflow-hidden border border-slate-200/80 shadow-xs`}>
      {src ? (
        <AuthImage
          src={src}
          alt={name || 'Resident'}
          className="h-full w-full object-cover"
          fallback={<span>{initials || '?'}</span>}
        />
      ) : (
        <span>{initials || '?'}</span>
      )}
    </div>
  )
}

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const STATUS_BADGE = {
  AVAILABLE: {
    label: 'Not Used',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  UPCOMING: {
    label: 'Not Used',
    cls: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  REDEEMED: {
    label: 'Used',
    cls: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  EXPIRED: {
    label: 'Expired',
    cls: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  NO_CODE: {
    label: 'No Code',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
  },
}

const formatDate = (iso) => {
  if (!iso) return '—'
  const d = dayjs(iso)
  return d.isValid() ? d.format('DD MMM YYYY') : iso
}

export default function Referrals() {
  const { activePgId: pgId, setActivePgId } = useAppScope()

  const [pgs, setPgs] = useState([])
  const [selectedMonth, setSelectedMonth] = useState(() => dayjs().format('YYYY-MM'))
  const [monthOpen, setMonthOpen] = useState(false)
  const [pickerYear, setPickerYear] = useState(() => dayjs().year())
  const monthPickerRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [overview, setOverview] = useState(null)

  useEffect(() => {
    let cancelled = false
    const loadPgs = async () => {
      try {
        const pgsData = await getAllPgs()
        if (cancelled) return
        const finalPgs = Array.isArray(pgsData) ? pgsData : (pgsData?.data || [])
        setPgs(finalPgs)
        if (finalPgs.length > 0) {
          if (!pgId || !finalPgs.some(p => p.id === pgId)) {
            setActivePgId(finalPgs[0].id)
          }
        } else if (pgId) {
          setActivePgId('')
        }
      } catch (err) {
        if (!cancelled) console.error('Failed to load PGs', err)
      }
    }
    loadPgs()
    return () => {
      cancelled = true
    }
  }, [pgId, setActivePgId])

  const fetchReferrals = useCallback(async () => {
    if (!pgId) {
      setOverview(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setErrorMsg('')
    try {
      const data = await getPgReferralsByMonth(pgId, selectedMonth)
      setOverview(data)
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to load referrals.')
      setOverview(null)
    } finally {
      setLoading(false)
    }
  }, [pgId, selectedMonth])

  useEffect(() => {
    fetchReferrals()
  }, [fetchReferrals])

  useEffect(() => {
    const handleOutside = (e) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(e.target)) {
        setMonthOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const referralsList = useMemo(() => overview?.referrals || [], [overview?.referrals])

  const selectedMonthIdx = Number(selectedMonth.split('-')[1]) - 1
  const selectedYearNum = Number(selectedMonth.split('-')[0])

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO
        title="Referrals - ManageMyPG"
        description="Track tenant referrals, earned referral codes, redemption status, and expiry by PG and month."
      />

      {/* STICKY HEADER WITH RIGHT-ALIGNED PG & MONTH SELECTION */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="shrink-0">
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                <Gift size={14} />
                <span>Owner Referral Analytics</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5 whitespace-nowrap">
                Referrals &amp; Rewards
              </h1>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 lg:justify-end">
              <CustomDropdown
                label="Property Scope"
                value={pgId}
                options={pgs.map((pg) => ({ id: pg.id, label: pg.pgName }))}
                onChange={(val) => setActivePgId(val)}
                icon={Building2}
                className="w-full sm:w-56"
              />

              <div className="w-full sm:w-56 relative" ref={monthPickerRef}>
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                  Month &amp; Year
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPickerYear(selectedYearNum)
                    setMonthOpen((prev) => !prev)
                  }}
                  className="w-full flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 hover:border-indigo-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Calendar size={15} className="text-indigo-600 shrink-0" />
                    <span>{dayjs(`${selectedMonth}-01`).format('MMMM YYYY')}</span>
                  </span>
                  <ChevronDown
                    size={15}
                    className={`text-slate-400 transition-transform ${monthOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {monthOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 z-50">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => setPickerYear((y) => y - 1)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                        aria-label="Previous year"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span className="text-sm font-black text-slate-900">{pickerYear}</span>
                      <button
                        type="button"
                        onClick={() => setPickerYear((y) => y + 1)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                        aria-label="Next year"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {MONTHS_SHORT.map((label, idx) => {
                        const isSelected =
                          pickerYear === selectedYearNum && idx === selectedMonthIdx
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => {
                              setSelectedMonth(
                                `${pickerYear}-${String(idx + 1).padStart(2, '0')}`
                              )
                              setMonthOpen(false)
                            }}
                            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                            }`}
                          >
                            {label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {/* CONTENT */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-sm font-semibold text-slate-500">
              Loading referrals for {dayjs(`${selectedMonth}-01`).format('MMM YYYY')}...
            </div>
          ) : errorMsg ? (
            <div className="py-16 px-4 text-center">
              <AlertCircle size={32} className="mx-auto text-rose-500 mb-2" />
              <p className="text-sm font-bold text-slate-900">Unable to load referrals</p>
              <p className="text-xs text-slate-500 mt-1">{errorMsg}</p>
            </div>
          ) : referralsList.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <Gift size={36} className="mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-bold text-slate-800">No Referrals Found</p>
              <p className="text-xs text-slate-500 mt-1">
                No referral codes were mapped for this PG in {dayjs(`${selectedMonth}-01`).format('MMM YYYY')}.
              </p>
            </div>
          ) : (
            <>
              {/* MOBILE CARD VIEW */}
              <div className="md:hidden divide-y divide-slate-100">
                {referralsList.map((item) => {
                  const badge = STATUS_BADGE[item.status] || STATUS_BADGE.AVAILABLE
                  const discountText =
                    item.discountValue != null
                      ? item.discountType === 'PERCENT'
                        ? `${item.discountValue}% OFF`
                        : `₹${item.discountValue} OFF`
                      : ''
                  return (
                    <div key={item.rewardId || item.referredTenantId} className="p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        {item.referralCode ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 font-black">
                            <span>{item.referralCode}</span>
                            {discountText ? <span className="text-[10px] font-bold">• {discountText}</span> : null}
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-100 text-amber-700 font-bold">
                            <span>No Reward Code</span>
                          </div>
                        )}
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <ReferralAvatar name={item.referrerName} src={item.referrerProfileImageUrl} tone="bg-[#1d7af2]" />
                          <div className="min-w-0">
                            <div className="text-[9px] font-black text-slate-400 uppercase">Referred By</div>
                            <div className="font-bold text-slate-900 mt-0.5 truncate">{item.referrerName || '—'}</div>
                            <div className="text-slate-500 truncate">{item.referrerMobile || '—'}</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 min-w-0 text-right">
                          <div className="min-w-0">
                            <div className="text-[9px] font-black text-slate-400 uppercase">Referred Tenant</div>
                            <div className="font-bold text-slate-900 mt-0.5 truncate">{item.referredName || '—'}</div>
                            <div className="text-slate-500 truncate">{item.referredMobile || '—'}</div>
                          </div>
                          <ReferralAvatar name={item.referredName} src={item.referredProfileImageUrl} tone="bg-violet-600" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                        <div>Referred: <span className="font-bold text-slate-800">{formatDate(item.referredDate)}</span></div>
                        <div className="text-right">
                          {item.redeemed
                            ? `Used: ${item.redeemedAt ? formatDate(item.redeemedAt) : item.redeemedMonth}`
                            : !item.referralCode
                            ? 'Code not issued'
                            : item.status === 'EXPIRED'
                            ? 'Not used before expiry'
                            : item.status === 'UPCOMING'
                            ? `Upcoming • ${item.eligibleFromMonth || '—'}`
                            : `Eligible: ${item.eligibleFromMonth || '—'}`}
                        </div>
                        <div>Created: {formatDate(item.codeCreatedAt || item.promotionCreatedAt)}</div>
                        <div className="text-right">
                          Expiry:{' '}
                          {!item.referralCode
                            ? '—'
                            : item.codeExpireAt
                            ? formatDate(item.codeExpireAt)
                            : 'No Expiry'}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* DESKTOP TABLE VIEW */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-black uppercase tracking-wider">
                    <th className="py-3.5 px-4">Referral Code</th>
                    <th className="py-3.5 px-4">Referred By</th>
                    <th className="py-3.5 px-4">Referred Tenant</th>
                    <th className="py-3.5 px-4">Referred Date</th>
                    <th className="py-3.5 px-4">Code Created / Expiry</th>
                    <th className="py-3.5 px-4">Status / Usage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {referralsList.map((item) => {
                    const badge = STATUS_BADGE[item.status] || STATUS_BADGE.AVAILABLE
                    const discountText =
                      item.discountValue != null
                        ? item.discountType === 'PERCENT'
                          ? `${item.discountValue}% OFF`
                          : `₹${item.discountValue} OFF`
                        : ''
                    return (
                      <tr key={item.rewardId || item.referredTenantId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 align-top">
                          {item.referralCode ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 font-black">
                              <span>{item.referralCode}</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-100 text-amber-700 font-bold">
                              <span>No Code</span>
                            </div>
                          )}
                          {discountText && (
                            <div className="text-[11px] font-bold text-slate-600 mt-1">
                              {discountText}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="flex items-center gap-2.5">
                            <ReferralAvatar name={item.referrerName} src={item.referrerProfileImageUrl} tone="bg-[#1d7af2]" />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900">{item.referrerName || '—'}</div>
                              <div className="text-slate-500">{item.referrerMobile || '—'}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="flex items-center gap-2">
                            <ArrowRight size={12} className="text-slate-400 shrink-0" />
                            <ReferralAvatar name={item.referredName} src={item.referredProfileImageUrl} tone="bg-violet-600" />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900">{item.referredName || '—'}</div>
                              <div className="text-slate-500">{item.referredMobile || '—'}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top font-semibold text-slate-700">
                          {formatDate(item.referredDate)}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="text-slate-700 font-semibold">
                            Created: {formatDate(item.codeCreatedAt || item.promotionCreatedAt)}
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            Expiry:{' '}
                            {!item.referralCode
                              ? '—'
                              : item.codeExpireAt
                              ? formatDate(item.codeExpireAt)
                              : 'No Expiry'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${badge.cls}`}>
                            {badge.label}
                          </span>
                          <div className="text-[11px] text-slate-500 mt-1">
                            {item.redeemed
                              ? `Used: ${item.redeemedAt ? formatDate(item.redeemedAt) : item.redeemedMonth}`
                              : !item.referralCode
                              ? 'Code not issued'
                              : item.status === 'EXPIRED'
                              ? 'Not used before expiry'
                              : item.status === 'UPCOMING'
                              ? `Upcoming • Eligible from: ${item.eligibleFromMonth || '—'}`
                              : `Eligible from: ${item.eligibleFromMonth || '—'}`}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
