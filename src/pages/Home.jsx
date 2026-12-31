import React, { useEffect, useMemo, useRef, useState, memo, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import SEO from "../components/SEO";
import { getOwnerDashboard } from "../api/ownerDashboardApi";
import {
  Building2,
  Users,
  IndianRupee,
  AlertCircle,
  ChevronDown,
  ArrowRight,
  PieChart,
  LayoutDashboard,
  Bell,
  Activity,
  Calendar,
  ShieldCheck,
  Plus,
  ArrowUpRight,
  Clock,
  Sparkles,
  CreditCard,
  Receipt,
  Wrench,
  BarChart3,
  MessageSquarePlus
} from 'lucide-react'

const RevenueChart = lazy(() => import('../components/OwnerRevenueChart'))

/* =====================================================
   HELPERS & GREETING
===================================================== */
function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

/* =====================================================
   MINI FORECAST BAR
===================================================== */
function ForecastBar({ forecast }) {
  const months = ['Current', 'Next Month', 'In 2 Months']
  const displayForecast = forecast && forecast.length > 0 ? forecast : [75, 80, 85]

  return (
    <div className="space-y-4">
      {displayForecast.slice(0, 3).map((v, i) => {
        const val = Math.min(100, Math.max(0, Math.round(v)))
        return (
          <div key={i} className="group">
            <div className="flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
              <span>{months[i] || `Month +${i + 1}`}</span>
              <span className="font-extrabold text-slate-800">{val}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-100">
              <div
                style={{ width: `${val}%` }}
                className={`h-full rounded-full transition-all duration-500 ${
                  val >= 80 ? "bg-emerald-500 shadow-sm shadow-emerald-200" : val >= 60 ? "bg-amber-500" : "bg-rose-500"
                }`}
              />
            </div>
          </div>
        )
      })}
    </div>
  );
}

/* =====================================================
   KPI METRIC TILE
===================================================== */
const Tile = memo(function Tile({ title, value, to, icon: Icon, featured = false, iconBg = 'bg-[#eaf3ff]', iconColor = 'text-[#1d7af2]', subtitle, progressPct }) {
  return (
    <div className="transition-transform hover:-translate-y-0.5 h-full">
      <Link to={to} className="block group h-full">
        <div
          className={`relative overflow-hidden rounded-xl p-3.5 sm:p-4 border h-full flex flex-col justify-between transition-all duration-200 ${
            featured
              ? 'bg-gradient-to-br from-[#1d7af2] to-[#1257bd] border-[#1565d8] text-white shadow-[0_6px_18px_rgba(29,122,242,0.2)]'
              : 'border-[#e7edf5] bg-white text-[#172033] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-md hover:border-[#cce1fb]'
          }`}
        >
          <div className="relative flex justify-between items-start gap-2.5">
            <div className="min-w-0 pr-1">
              <span className={`text-[9px] font-black uppercase tracking-wider block mb-0.5 truncate ${featured ? 'text-white/80' : 'text-slate-400'}`}>
                {title}
              </span>
              <h3 className={`text-lg sm:text-xl font-black tracking-tight leading-tight truncate ${featured ? 'text-white' : 'text-[#172033]'}`}>
                {value}
              </h3>
              {subtitle && (
                <p className={`text-[9.5px] font-bold mt-1 truncate ${featured ? 'text-white/80' : 'text-slate-500'}`}>
                  {subtitle}
                </p>
              )}
            </div>

            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 group-hover:scale-105 transition-transform duration-200 ${
                featured ? 'bg-white/20 text-white border border-white/25' : `${iconBg} ${iconColor}`
              }`}
            >
              <Icon size={17} strokeWidth={2.2} />
            </div>
          </div>

          {typeof progressPct === 'number' && (
            <div className="mt-3">
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${featured ? 'bg-white/20' : 'bg-slate-100'}`}>
                <div
                  style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                  className={`h-full rounded-full ${featured ? 'bg-white' : 'bg-[#1d7af2]'}`}
                />
              </div>
            </div>
          )}
        </div>
      </Link>
    </div>
  );
})

/* =====================================================
   HOME – OWNER DASHBOARD
===================================================== */
export default function Home() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [selectedPgId, setSelectedPgId] = useState(null);
  const [openPG, setOpenPG] = useState(false);
  const pgDropdownRef = useRef(null);

  useEffect(() => {
    if (!openPG) return;
    const onOutside = (e) => {
      if (pgDropdownRef.current && !pgDropdownRef.current.contains(e.target)) {
        setOpenPG(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenPG(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [openPG]);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setDashboardError('');
        const res = await getOwnerDashboard();
        if (!res?.success) {
          throw new Error(res?.message || 'Dashboard data could not be loaded.')
        }

        setDashboardData(res.data);
        if (res.data?.pgSummaries && res.data.pgSummaries.length > 1) {
          setSelectedPgId('overall');
          localStorage.setItem('selectedPgName', 'Overall Portfolio');
        } else if (res.data?.pgSummaries && res.data.pgSummaries.length === 1) {
          const first = res.data.pgSummaries[0];
          setSelectedPgId(first.pgId);
          localStorage.setItem('selectedPgName', first.pgName);
        } else {
          setSelectedPgId('overall');
        }
      } catch (error) {
        console.error("Failed to fetch dashboard:", error);
        setDashboardError(error?.response?.data?.message || error?.message || 'Dashboard data could not be loaded.')
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const displayData = useMemo(() => {
    if (!dashboardData) return null;

    if (selectedPgId === 'overall') {
      const m = dashboardData.metrics || {};
      const history = dashboardData.monthlyAnalytics?.lastThreeMonths
        ?.map(month => Number(month.totalRentCollected) || 0)
        .reverse();

      return {
        name: "Overall Portfolio",
        totalBeds: m.totalBeds || 0,
        occupiedBeds: m.totalOccupiedBeds || 0,
        occupancyRate: m.overallOccupancyRate || 0,
        pendingRents: m.totalPendingRents || 0,
        rentsCollected: m.totalRentsCollected || 0,
        openComplaints: m.totalOpenComplaints || 0,
        vacatings: m.totalTodayVacatings || 0,
        dueEnquiryFollowUps: m.totalDueEnquiryFollowUps || 0,
        overdueEnquiryFollowUps: m.totalOverdueEnquiryFollowUps || 0,
        pendingSalaryWorkerCount: m.totalPendingSalaryWorkerCount || 0,
        pendingSalaryAmount: Number(m.totalPendingSalaryAmount || 0),
        shortTermCheckoutsDue: m.totalShortTermCheckoutsDue || 0,
        isOverall: true,
        revenueHistory: history?.length ? history : [Number(m.totalRentsCollected) || 0],
        occupancyForecast: [m.overallOccupancyRate || 0, m.overallOccupancyRate || 0, m.overallOccupancyRate || 0],
        alerts: (m.totalPendingApprovals > 0) ? [`${m.totalPendingApprovals} pending tenant approvals`] : [],
      };
    }

    const pg = dashboardData.pgSummaries?.find(p => p.pgId === selectedPgId);
    if (!pg) return null;

    return {
      name: pg.pgName,
      totalBeds: pg.totalBeds || 0,
      occupiedBeds: pg.occupiedBeds || 0,
      occupancyRate: pg.occupancyRate || 0,
      pendingRents: pg.pendingRents || 0,
      rentsCollected: pg.totalRentsCollected || 0,
      openComplaints: pg.openComplaints || 0,
      vacatings: pg.todayVacatings || 0,
      dueEnquiryFollowUps: pg.dueEnquiryFollowUps || 0,
      overdueEnquiryFollowUps: pg.overdueEnquiryFollowUps || 0,
      pendingSalaryWorkerCount: pg.pendingSalaryWorkerCount || 0,
      pendingSalaryAmount: Number(pg.pendingSalaryAmount || 0),
      shortTermCheckoutsDue: pg.shortTermCheckoutsDue || 0,
      isOverall: false,
      revenueHistory: [Number(pg.totalRentsCollected) || 0],
      occupancyForecast: [pg.occupancyRate || 0],
      alerts: pg.pendingApprovals > 0 ? [`${pg.pendingApprovals} pending tenant approvals`] : [],
    };
  }, [dashboardData, selectedPgId]);

  // Render the primary heading while the dashboard request is in flight.
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] pb-16" aria-busy="true">
        <SEO title="Owner Dashboard" description="Monitor your PG metrics, occupancy rate, and rent collection at a glance." />
        <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                  <Sparkles size={14} />
                  <span>{dayjs().format('dddd, DD MMMM YYYY')}</span>
                </div>
                <h1 className="text-2xl font-black text-[#172033] tracking-tight mt-0.5">
                  {getGreeting()}, Owner
                </h1>
              </div>
              <div className="hidden sm:block h-10 w-40 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 mt-6" role="status" aria-label="Loading dashboard data">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-36 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
            <div className="lg:col-span-2 h-80 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
            <div className="h-80 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (dashboardError) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] px-4 py-12">
        <SEO title="Owner Dashboard" description="Monitor your PG metrics, occupancy rate, and rent collection at a glance." />
        <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-black text-slate-900">Dashboard unavailable</h1>
          <p className="mt-3 text-sm text-slate-600">{dashboardError}</p>
        </div>
      </div>
    );
  }

  // No PGs fallback state
  if (!dashboardData || (dashboardData.pgSummaries?.length === 0 && selectedPgId !== 'overall')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] gap-6 text-center px-4">
        <div className="h-20 w-20 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center border border-indigo-100 shadow-sm">
          <Building2 size={40} />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">No PG Properties Registered</h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2 max-w-sm mx-auto">
            Add your first PG property to start tracking occupancy, rent collection, and tenant requests.
          </p>
        </div>
        <Link to="/my-pgs" className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2">
          <Plus size={16} /> Add Your First PG
        </Link>
      </div>
    );
  }

  const collectionEfficiency = Math.round(
    ((displayData?.rentsCollected || 0) / ((displayData?.rentsCollected || 0) + (displayData?.pendingRents || 0) || 1)) * 100
  )

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO
        title={displayData?.name ? `${displayData.name} - Owner Dashboard` : "Owner Dashboard"}
        description="Monitor your PG metrics, occupancy rate, and rent collection at a glance."
      />

      {/* HEADER BAR WITH PROPER GREETING & PROPERTY SELECTOR */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                <Sparkles size={14} />
                <span>{dayjs().format('dddd, DD MMMM YYYY')}</span>
              </div>
              <h1 className="text-2xl font-black text-[#172033] tracking-tight mt-0.5">
                {getGreeting()}, Owner
              </h1>
            </div>

            {/* ACTION CONTROLS & PG SELECTOR */}
            <div className="flex items-center gap-3">
              {/* PROPERTY SELECTOR DROPDOWN */}
              <div className="relative" ref={pgDropdownRef}>
                <button
                  onClick={() => setOpenPG(!openPG)}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[10px] font-black text-slate-800 shadow-sm hover:border-indigo-300 hover:bg-white transition-all uppercase tracking-widest"
                >
                  <Building2 size={16} className="text-indigo-600" />
                  <span className="truncate max-w-[160px]">{displayData?.name || "Select PG Unit"}</span>
                  <ChevronDown size={14} className={`ml-1 text-slate-400 transition-transform duration-300 ${openPG ? 'rotate-180' : ''}`} />
                </button>

                {openPG && (
                    <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[min(18rem,calc(100vw-2rem))] bg-white rounded-2xl shadow-2xl border border-slate-200 z-30 overflow-hidden">
                      <div className="p-2 space-y-1">
                        <div className="px-3 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                          Select Property Portfolio
                        </div>
                        <button
                          onClick={() => {
                            setSelectedPgId('overall');
                            localStorage.setItem('selectedPgName', 'Overall Portfolio');
                            setOpenPG(false);
                            window.dispatchEvent(new Event('storage'));
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-3 text-left text-[10px] font-black uppercase tracking-widest rounded-xl transition-colors ${
                            selectedPgId === 'overall'
                              ? 'bg-indigo-50 text-indigo-600'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <div className={`h-2 w-2 rounded-full ${selectedPgId === 'overall' ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                            <span className="truncate">Overall Portfolio</span>
                          </div>
                          <span className="text-[9px] px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-bold">
                            {dashboardData.pgSummaries?.length || 0} PGs
                          </span>
                        </button>

                        {dashboardData.pgSummaries?.map(pg => (
                          <button
                            key={pg.pgId}
                            onClick={() => {
                              setSelectedPgId(pg.pgId);
                              localStorage.setItem('selectedPgName', pg.pgName);
                              setOpenPG(false);
                              window.dispatchEvent(new Event('storage'));
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-3 text-left text-[10px] font-black uppercase tracking-widest rounded-xl transition-colors ${
                              selectedPgId === pg.pgId
                                ? 'bg-indigo-50 text-indigo-600'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <div className={`h-2 w-2 rounded-full ${selectedPgId === pg.pgId ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                              <span className="truncate">{pg.pgName}</span>
                            </div>
                            <span className="text-[9px] font-bold text-slate-400">
                              {pg.occupiedBeds}/{pg.totalBeds} Beds
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                )}
              </div>

              {/* QUICK ADD ACTION BUTTON */}
              <Link
                to="/my-pgs"
                className="hidden sm:flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1d7af2] text-white text-[10px] font-black uppercase tracking-widest shadow-[0_4px_14px_rgba(29,122,242,0.25)] hover:bg-[#1565d8] transition-all active:scale-95"
              >
                <Plus size={16} />
                <span>Add Property</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* DASHBOARD CONTENT GRID */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 mt-5">
        {/* KPI METRICS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Tile
            title="Bed Occupancy"
            value={`${displayData?.occupiedBeds || 0} / ${displayData?.totalBeds || 0}`}
            to="/tenants"
            icon={Building2}
            featured
            subtitle={`${displayData?.occupancyRate || 0}% occupied`}
            progressPct={displayData?.occupancyRate || 0}
          />
          <Tile
            title={displayData?.isOverall ? "Total Collected" : "Collected Rent"}
            value={`₹${(displayData?.rentsCollected || 0).toLocaleString()}`}
            to="/rents"
            icon={IndianRupee}
            iconBg="bg-[#e8faf1]"
            iconColor="text-[#168a58]"
            subtitle={`${collectionEfficiency}% collection rate`}
          />
          <Tile
            title="Pending Rents"
            value={`₹${(displayData?.pendingRents || 0).toLocaleString()}`}
            to="/rents"
            icon={Clock}
            iconBg="bg-[#fff6e6]"
            iconColor="text-[#c27a0c]"
            subtitle="Outstanding dues"
          />
          <Tile
            title="Open Operations"
            value={`${displayData?.openComplaints || 0} Complaints`}
            to="/complaints"
            icon={AlertCircle}
            iconBg="bg-[#eaf3ff]"
            iconColor="text-[#1d7af2]"
            subtitle={`${displayData?.vacatings || 0} vacatings today`}
          />
        </div>

        {/* PROPERTY PORTFOLIO TABLE + ACTION CENTER */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT 8 COLS: PROPERTY PORTFOLIO TABLE */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#e7edf5] shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-[#e7edf5] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-[#172033] uppercase tracking-tight">Property Portfolio</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  Occupancy, rent collections, and open tickets by property
                </p>
              </div>
              <Link
                to="/my-pgs"
                className="text-[10px] font-black text-[#1d7af2] hover:text-[#1565d8] uppercase tracking-widest flex items-center gap-1 shrink-0"
              >
                All PGs <ArrowRight size={13} />
              </Link>
            </div>

            {dashboardData?.pgSummaries?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="mmp-table-head text-[9.5px] font-black uppercase tracking-wider">
                      <th className="py-2.5 px-3">Property</th>
                      <th className="py-2.5 px-2.5">Occupancy</th>
                      <th className="py-2.5 px-2.5">Collected</th>
                      <th className="py-2.5 px-2.5">Pending</th>
                      <th className="py-2.5 px-2.5 text-center hidden sm:table-cell">Tickets</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e7edf5] text-[11.5px]">
                    {dashboardData.pgSummaries.map((pg) => {
                      const isFocused = selectedPgId === pg.pgId;
                      return (
                        <tr
                          key={pg.pgId}
                          onClick={() => {
                            setSelectedPgId(pg.pgId);
                            localStorage.setItem('selectedPgName', pg.pgName);
                          }}
                          className={`cursor-pointer transition-colors ${
                            isFocused ? 'bg-[#eaf3ff]/50' : 'hover:bg-[#f8fafc]'
                          }`}
                        >
                          <td className="py-3 px-3 font-bold text-[#172033]">
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-lg bg-[#eaf3ff] text-[#1d7af2] flex items-center justify-center shrink-0">
                                <Building2 size={14} />
                              </div>
                              <span className="truncate max-w-[110px] sm:max-w-[140px] xl:max-w-[170px]">{pg.pgName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-2.5 whitespace-nowrap">
                            <span className="font-extrabold text-[#172033]">
                              {pg.occupiedBeds || 0}/{pg.totalBeds || 0}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 ml-1">
                              ({pg.occupancyRate || 0}%)
                            </span>
                          </td>
                          <td className="py-3 px-2.5 font-extrabold text-[#168a58] whitespace-nowrap">
                            ₹{(pg.totalRentsCollected || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-2.5 font-extrabold text-[#c27a0c] whitespace-nowrap">
                            ₹{(pg.pendingRents || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-2.5 text-center hidden sm:table-cell">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black ${
                              (pg.openComplaints || 0) > 0
                                ? 'bg-[#fff0f1] text-[#d3445b] border border-[#fecaca]'
                                : 'bg-[#f0f4f9] text-slate-500'
                            }`}>
                              {pg.openComplaints || 0}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <Link
                              to={`/pg/${pg.pgId}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f0f4f9] hover:bg-[#1d7af2] text-[#172033] hover:text-white text-[9.5px] font-black uppercase tracking-wider transition-colors"
                            >
                              Manage <ArrowRight size={11} />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center flex-1 flex flex-col items-center justify-center">
                <div className="h-12 w-12 rounded-xl bg-[#eaf3ff] text-[#1d7af2] flex items-center justify-center mb-3">
                  <Building2 size={22} />
                </div>
                <p className="text-xs font-black text-[#172033] uppercase">No Properties Added Yet</p>
                <p className="text-[11px] text-slate-500 mt-1 mb-4">Add your first PG property to start tracking beds and rents.</p>
                <Link
                  to="/my-pgs"
                  className="px-4 py-2 rounded-xl bg-[#1d7af2] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#1565d8] transition-colors"
                >
                  + Add Property
                </Link>
              </div>
            )}
          </div>

          {/* RIGHT 4 COLS: ACTION CENTER & QUICK ACTIONS */}
          <div className="lg:col-span-4 space-y-5">
            {/* Attention Required Card */}
            <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-[#e7edf5]">
                <h3 className="text-xs font-black text-[#172033] uppercase tracking-widest flex items-center gap-2">
                  <Bell size={15} className="text-[#1d7af2]" /> Attention Required
                </h3>
                <span className="text-[10px] font-black bg-[#f0f4f9] text-slate-600 px-2.5 py-0.5 rounded-full">
                  {(displayData?.alerts?.length || 0)
                    + (displayData?.openComplaints > 0 ? 1 : 0)
                    + (displayData?.pendingRents > 0 ? 1 : 0)
                    + (displayData?.dueEnquiryFollowUps > 0 ? 1 : 0)
                    + (displayData?.pendingSalaryWorkerCount > 0 ? 1 : 0)
                    + (displayData?.shortTermCheckoutsDue > 0 ? 1 : 0)}
                </span>
              </div>

              <div className="space-y-2.5">
                {displayData?.alerts?.map((alertMsg, i) => (
                  <Link
                    key={i}
                    to={alertMsg.includes('tenant') ? '/tenants' : '/complaints'}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fff6e6] border border-[#fcd34d]/60 hover:border-[#c27a0c]/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertCircle size={15} className="text-[#c27a0c] shrink-0" />
                      <span className="text-[11px] font-bold text-[#172033] truncate">{alertMsg}</span>
                    </div>
                    <ArrowRight size={14} className="text-[#c27a0c] shrink-0" />
                  </Link>
                ))}

                {(displayData?.dueEnquiryFollowUps || 0) > 0 && (
                  <Link
                    to="/enquiries"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#eaf3ff]/70 border border-[#cce1fb] hover:border-[#1d7af2]/50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MessageSquarePlus size={15} className="text-[#1d7af2] shrink-0" />
                      <span className="text-[11px] font-bold text-[#172033] truncate">
                        {displayData.dueEnquiryFollowUps} enquiry follow-up(s) due
                        {displayData.overdueEnquiryFollowUps > 0 ? ` (${displayData.overdueEnquiryFollowUps} overdue)` : ''}
                      </span>
                    </div>
                    <ArrowRight size={14} className="text-[#1d7af2] shrink-0" />
                  </Link>
                )}

                {(displayData?.pendingSalaryWorkerCount || 0) > 0 && (
                  <Link
                    to="/workers"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fff6e6]/80 border border-[#fde68a] hover:border-[#c27a0c]/50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IndianRupee size={15} className="text-[#c27a0c] shrink-0" />
                      <span className="text-[11px] font-bold text-[#172033] truncate">
                        {displayData.pendingSalaryWorkerCount} staff salary unpaid (₹{displayData.pendingSalaryAmount.toLocaleString('en-IN')})
                      </span>
                    </div>
                    <ArrowRight size={14} className="text-[#c27a0c] shrink-0" />
                  </Link>
                )}

                {(displayData?.shortTermCheckoutsDue || 0) > 0 && (
                  <Link
                    to="/tenants"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fff0f1] border border-[#fecaca] hover:border-[#d3445b]/50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Calendar size={15} className="text-[#d3445b] shrink-0" />
                      <span className="text-[11px] font-bold text-[#172033] truncate">
                        {displayData.shortTermCheckoutsDue} short-term checkout(s) due / overdue
                      </span>
                    </div>
                    <ArrowRight size={14} className="text-[#d3445b] shrink-0" />
                  </Link>
                )}

                {(displayData?.pendingRents || 0) > 0 && (
                  <Link
                    to="/rents"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f8fafc] border border-[#e7edf5] hover:border-[#cce1fb] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Clock size={15} className="text-[#c27a0c] shrink-0" />
                      <span className="text-[11px] font-bold text-[#172033] truncate">
                        ₹{displayData.pendingRents.toLocaleString()} pending rent dues
                      </span>
                    </div>
                    <ArrowRight size={14} className="text-slate-400 shrink-0" />
                  </Link>
                )}

                {(displayData?.openComplaints || 0) > 0 && (
                  <Link
                    to="/complaints"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f8fafc] border border-[#e7edf5] hover:border-[#cce1fb] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Wrench size={15} className="text-[#1d7af2] shrink-0" />
                      <span className="text-[11px] font-bold text-[#172033] truncate">
                        {displayData.openComplaints} open resident complaint(s)
                      </span>
                    </div>
                    <ArrowRight size={14} className="text-slate-400 shrink-0" />
                  </Link>
                )}

                {(!displayData?.alerts || displayData.alerts.length === 0) &&
                  (displayData?.pendingRents || 0) === 0 &&
                  (displayData?.openComplaints || 0) === 0 &&
                  (displayData?.dueEnquiryFollowUps || 0) === 0 &&
                  (displayData?.pendingSalaryWorkerCount || 0) === 0 &&
                  (displayData?.shortTermCheckoutsDue || 0) === 0 && (
                  <div className="py-5 text-center">
                    <div className="h-10 w-10 rounded-xl bg-[#e8faf1] text-[#168a58] flex items-center justify-center mx-auto mb-2">
                      <ShieldCheck size={20} />
                    </div>
                    <p className="text-xs font-black text-[#172033]">All Operations Smooth</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">No pending approvals, dues, or complaints.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions Card */}
            <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <h3 className="text-xs font-black text-[#172033] uppercase tracking-widest mb-3">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Collect Rent', to: '/rents', icon: Receipt, badge: 0 },
                  { label: 'Tenants', to: '/tenants', icon: Users, badge: displayData?.shortTermCheckoutsDue || 0 },
                  { label: 'Bookings', to: '/bookings', icon: Calendar, badge: 0 },
                  { label: 'Enquiries', to: '/enquiries', icon: MessageSquarePlus, badge: displayData?.dueEnquiryFollowUps || 0 },
                  { label: 'Workers', to: '/workers', icon: Users, badge: displayData?.pendingSalaryWorkerCount || 0 },
                  { label: 'Complaints', to: '/complaints', icon: Wrench, badge: displayData?.openComplaints || 0 },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="relative flex items-center justify-between gap-2 p-3 rounded-xl bg-[#f8fafc] border border-[#e7edf5] hover:border-[#cce1fb] hover:bg-[#eaf3ff]/50 text-[#172033] hover:text-[#1d7af2] transition-all"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <item.icon size={15} className="text-[#1d7af2] shrink-0" />
                      <span className="text-[11px] font-bold truncate">{item.label}</span>
                    </div>
                    {item.badge > 0 && (
                      <span className="shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RENT COLLECTION TREND */}
        <div className="bg-white rounded-2xl border border-[#e7edf5] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-black text-[#172033] uppercase tracking-tight">Rent Collection Trend</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                Monthly rent collection performance for {displayData?.name}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Collection Rate</span>
                <span className="text-sm font-black text-[#168a58]">{collectionEfficiency}%</span>
              </div>
            </div>
          </div>

          <Suspense fallback={<div className="h-44 rounded-xl bg-slate-50 animate-pulse" role="status" aria-label="Loading rent collection chart" />}>
            <RevenueChart data={displayData?.revenueHistory} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
