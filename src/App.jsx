// src/App.jsx
import React, { useState, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate, Link } from 'react-router-dom'
import { Suspense, lazy } from 'react'

import PageLoader from './components/PageLoader'
import AnalyticsConsent from './components/AnalyticsConsent'
import RequirePgReady from './components/RequirePgReady'
import useRouteLoader from './hooks/useRouteLoader'
import { Toaster } from 'react-hot-toast'
import LogoImg from './assets/managemypg.png'
import { clearLocalStoragePreservingAnalyticsConsent } from './storage'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const SignInPage = lazy(() => import('./pages/SignInPage'))
const SignUpPage = lazy(() => import('./pages/SignUpPage'))

const Login = lazy(() => import('./pages/Login'))
const OwnerProfile = lazy(() => import('./pages/OwnerProfile'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminOwnersList = lazy(() => import('./pages/AdminOwnersList'))
const AdminOwnerDetails = lazy(() => import('./pages/AdminOwnerDetails'))
const AdminDeletionRequests = lazy(() => import('./pages/AdminDeletionRequests'))
const AdminSubscriptions = lazy(() => import('./pages/AdminSubscriptions'))
const OwnerSubscriptions = lazy(() => import('./pages/OwnerSubscriptions'))
const TenantDeletionRequests = lazy(() => import('./pages/TenantDeletionRequests'))
const AccountDeletionPolicy = lazy(() => import('./pages/AccountDeletionPolicy'))
const AdminHeader = lazy(() => import('./components/AdminHeader'))
const Home = lazy(() => import('./pages/Home'))
const MyPgs = lazy(() => import('./pages/MyPgs'))
const PgDetail = lazy(() => import('./pages/PgDetail'))
const TenantRegistration = lazy(() => import('./pages/TenantRegistration'))
const BedDetail = lazy(() => import('./pages/BedDetail'))
const Reports = lazy(() => import('./pages/Reports'))
const Tenants = lazy(() => import('./pages/Tenants'))
const Offers = lazy(() => import('./pages/Offers'))
const OwnerComplaints = lazy(() => import('./pages/OwnerComplaints'))
const TenantDashboard = lazy(() => import('./pages/TenantDashboard'))
const VerifyReceipt = lazy(() => import('./pages/VerifyReceipt'))
const SidebarFresh = lazy(() => import('./pages/Sidebar'))
const TenantTransfer = lazy(() => import('./pages/TenantTransfer'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions'))
const TenantDetails = lazy(() => import('./pages/TenantDetails'))
const Bookings = lazy(() => import('./pages/Bookings'))
const Enquiries = lazy(() => import('./pages/Enquiries'))
const Workers = lazy(() => import('./pages/Workers'))
const ManageRents = lazy(() => import('./pages/ManageRents'))
const Expenses = lazy(() => import('./pages/Expenses'))
const Referrals = lazy(() => import('./pages/Referrals'))
const ForgotPasswordScreen = lazy(() => import('./pages/ForgotPasswordScreen'))
const ChangePasswordScreen = lazy(() => import('./pages/ChangePasswordScreen'))

const cx = (...c) => c.filter(Boolean).join(' ')

function Header() {
  const { pathname } = useLocation()
  const isLanding = pathname === '/'

  if (!isLanding) return null

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 md:h-[74px] flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="h-11 w-11 rounded-xl bg-white p-0.5 shadow-lg group-hover:shadow-indigo-500/20 transition-all overflow-hidden flex items-center justify-center border border-white/20 shrink-0">
            <img src={LogoImg} alt="ManageMyPg" className="w-full h-full object-contain scale-125" />
          </div>
          <div>
            <span className="font-black text-white text-lg md:text-xl tracking-tight block uppercase leading-none">
              ManageMyPg
            </span>
            <span className="text-[8.5px] uppercase tracking-[0.25em] text-indigo-400 font-black mt-1 block">
              Enterprise Suite v2.0
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-8 text-sm font-bold text-slate-300">
          <Link to="/#features" className="hover:text-indigo-300 transition-colors">Features</Link>
          <Link to="/#how-it-works" className="hover:text-indigo-300 transition-colors">How it works</Link>
          <Link to="/#security" className="hover:text-indigo-300 transition-colors">Security</Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/manage/mypg/signin" className="hidden sm:inline-flex px-4 py-2.5 rounded-xl text-sm font-bold text-slate-200 hover:bg-white/10 transition-colors">
            Sign in
          </Link>
          <Link to="/manage/mypg/signup" className="px-4 sm:px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-black shadow-lg shadow-indigo-950/50 hover:bg-indigo-500 hover:-translate-y-0.5 transition-all">
            Get started
          </Link>
        </div>
      </div>
    </header>
  )
}

function ComplaintsRouteFallback() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="shrink-0">
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                Service Resolution Desk
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight mt-0.5 whitespace-nowrap">
                Complaints Desk
              </h1>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="h-[68px] rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ScrollToHash() {
  const { pathname, hash } = useLocation()
  React.useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [pathname, hash])
  return null
}

// Wrapper to trigger redirect from landing after sign-in success
function LandingWrapper() {
  const navigate = useNavigate()
  return <LandingPage onSignedIn={() => navigate('/home', { replace: true })} />
}

export default function App() {
  const [collapsed, setCollapsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sidebar_collapsed')) ?? false } catch { return false }
  })
  useEffect(() => {
    try { localStorage.setItem('sidebar_collapsed', JSON.stringify(collapsed)) } catch {}
  }, [collapsed])

  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()
  const isLanding = pathname === '/'

  // Hide sidebar on landing and auth pages
  const isAdmin = typeof window !== 'undefined' && localStorage.getItem('isAdmin') === 'true'
  const isOwner = typeof window !== 'undefined' && localStorage.getItem('isOwner') === 'true'
  const isTenant  = typeof window !== 'undefined' && localStorage.getItem('isTenant') === 'true'
  // Hide sidebar for landing and auth pages. When admin is logged in, hide only on admin routes.
  const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/application/administrator')
  // const hideSidebar = ['/','/managemypg/signin','/managemypg/signup','/application/administrator/login','/mmp/register/:pgId'].includes(pathname) || (isAdmin && isAdminRoute)
  const hideSidebarRoutes = [
  '/',
  '/manage/mypg/signin',
  '/manage/mypg/signup',
  '/forgot-password',
  '/application/administrator/login',
  '/privacy-policy',
  '/account-deletion',
  '/terms-and-conditions'
]

const hideSidebar =
  hideSidebarRoutes.includes(pathname) ||
  pathname.startsWith('/mmp/register/') ||
  pathname.startsWith('/register/tenant/') ||
  isTenant ||
  isAdminRoute // Hide sidebar for all admin routes

  // Show mobile hamburger when the sidebar exists but the header doesn't (non-landing pages)
  const showMobileHamburger = !hideSidebar && pathname !== '/' && !isAdminRoute

  const routeLoading = useRouteLoader()
  const resetTimerRef = React.useRef(null)

  useEffect(() => {
    if (!isOwner && !isTenant && !isAdmin) return

    let timer
    let cancelled = false

    resetTimerRef.current = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (cancelled) return

        // Use a non-blocking toast instead of alert if possible, or keep alert for critical visibility
        alert('Session expired due to inactivity')

        const isAdmin = localStorage.getItem('isAdmin') === 'true'
        clearLocalStoragePreservingAnalyticsConsent()

        // Ensure hard redirect to clear all states
        window.location.href = isAdmin
          ? '/application/administrator/login'
          : '/manage/mypg/signin'
      }, 60 * 60 * 1000)
    }

    const handler = () => resetTimerRef.current?.()

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']
    events.forEach(evt => window.addEventListener(evt, handler))

    handler()

    return () => {
      cancelled = true
      clearTimeout(timer)
      events.forEach(evt => window.removeEventListener(evt, handler))
    }
  }, [isOwner, isTenant, isAdmin])



  return (
    <>
      <Toaster position="top-right" reverseOrder={false} />
      <Suspense fallback={<PageLoader show={true} />}>
        {/* Header behavior: AdminHeader for admin routes; Header ONLY for guest landing page. */}
        {isAdminRoute ? (
          isAdmin && <AdminHeader />
        ) : (
          <Header />
        )}
        <ScrollToHash />
        <PageLoader show={routeLoading} />

        <div className="min-h-screen flex overflow-x-hidden w-full max-w-full">
          {/* Sidebar hidden on landing and auth pages */}
          {!hideSidebar && (
            <Suspense fallback={null}>
              <SidebarFresh
                collapsed={collapsed}
                setCollapsed={setCollapsed}
                mobileOpen={mobileOpen}
                setMobileOpen={setMobileOpen}
              />
            </Suspense>
          )}

          <main className={cx(
            "flex-1 min-w-0 transition-all duration-300 relative overflow-x-hidden max-w-full",
            isLanding || !hideSidebar ? "px-0 py-0" : "px-2.5 sm:px-4 md:px-6 py-3 sm:py-4",
            !hideSidebar && (collapsed ? "md:ml-16" : "md:ml-52"),
            showMobileHamburger && "pt-14 md:pt-0"
          )}>
            {/* Mobile Top Bar (Visible when Header is hidden on Dashboard routes) */}
            {showMobileHamburger && (
              <header className="md:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-[#0b1220] border-b border-white/10 px-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="h-9 w-9 rounded-lg bg-white/[0.06] border border-white/10 text-slate-100 hover:bg-white/[0.12] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Open navigation"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-white p-0.5 overflow-hidden shrink-0">
                    <img src={LogoImg} alt="ManageMyPG" className="w-full h-full object-contain scale-110" />
                  </div>
                  <span className="font-bold text-white tracking-tight text-[15px] leading-none truncate">
                    ManageMyPG
                  </span>
                </div>
              </header>
            )}
            <Routes>
              <Route path="/" element={<LandingWrapper />} />
              <Route path="/manage/mypg/signin" element={<SignInPage />} />
              <Route path="/manage/mypg/signup" element={<SignUpPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordScreen />} />
              <Route path="/change-password" element={<RequireAuthenticated><ChangePasswordScreen /></RequireAuthenticated>} />
              <Route path="/login" element={<Navigate to="/manage/mypg/signin" replace />} />
              <Route path="/application/administrator/login" element={<AdminLogin />} />
              <Route path="/admin/dashboard" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
              <Route path="/admin/owners" element={<RequireAdmin><AdminOwnersList /></RequireAdmin>} />
              <Route path="/admin/owner-details" element={<RequireAdmin><AdminOwnerDetails /></RequireAdmin>} />
              <Route path="/admin/owner/:id" element={<RequireAdmin><AdminOwnerDetails /></RequireAdmin>} />
              <Route path="/admin/deletion-requests" element={<RequireAdmin><AdminDeletionRequests /></RequireAdmin>} />
              <Route path="/admin/subscriptions" element={<RequireAdmin><AdminSubscriptions /></RequireAdmin>} />
              <Route path="/subscriptions" element={<RequireOwner><OwnerSubscriptions /></RequireOwner>} />
              <Route path="/tenant-deletion-requests" element={<RequireOwner><RequirePgReady><TenantDeletionRequests /></RequirePgReady></RequireOwner>} />
              <Route path="/account-deletion" element={<AccountDeletionPolicy />} />
              <Route path="/home" element={<RequireOwner><Home /></RequireOwner>} />
              <Route path="/my-pgs" element={<RequireOwner><MyPgs /></RequireOwner>} />
              <Route path="/pg-details" element={<RequireOwner><RequirePgReady scope="detail"><PgDetail /></RequirePgReady></RequireOwner>} />
              <Route path="/pg/:id" element={<RequireOwner><RequirePgReady scope="detail"><PgDetail /></RequirePgReady></RequireOwner>} />
              <Route path="/bed-details" element={<RequireOwner><RequirePgReady><BedDetail /></RequirePgReady></RequireOwner>} />
              <Route path="/beds/:bedId" element={<RequireOwner><RequirePgReady><BedDetail /></RequirePgReady></RequireOwner>} />
              <Route path="/reports" element={<RequireOwner><RequirePgReady><Reports /></RequirePgReady></RequireOwner>} />
              <Route path="/offers" element={<RequireOwner><RequirePgReady><Offers /></RequirePgReady></RequireOwner>} />
              <Route path="/tenants" element={<RequireOwner><RequirePgReady><Tenants /></RequirePgReady></RequireOwner>} />
              <Route path="/workers" element={<RequireOwner><RequirePgReady><Workers /></RequirePgReady></RequireOwner>} />
              <Route path="/rents" element={<RequireOwner><RequirePgReady><ManageRents /></RequirePgReady></RequireOwner>} />
              <Route path="/expenses" element={<RequireOwner><RequirePgReady><Expenses /></RequirePgReady></RequireOwner>} />
              <Route path="/referrals" element={<RequireOwner><RequirePgReady><Referrals /></RequirePgReady></RequireOwner>} />
              <Route path="/bookings" element={<RequireOwner><RequirePgReady><Bookings /></RequirePgReady></RequireOwner>} />
              <Route path="/enquiries" element={<RequireOwner><RequirePgReady><Enquiries /></RequirePgReady></RequireOwner>} />
              <Route path="/complaints" element={
                <RequireOwner>
                  <RequirePgReady>
                    <Suspense fallback={<ComplaintsRouteFallback />}>
                      <OwnerComplaints />
                    </Suspense>
                  </RequirePgReady>
                </RequireOwner>
              } />
              <Route path="/ownerProfile" element={<RequireOwner><OwnerProfile mode="profile" /></RequireOwner>} />
              <Route path="/owner/onboarding" element={<RequireOwner><OwnerProfile mode="onboarding" /></RequireOwner>} />
              <Route path="/mmp/register/:pgId" element={<TenantRegistration />} />
              <Route path="/register/tenant/:pgId" element={<TenantRegistration />} />
              <Route path="/owner/register-tenant/:pgId" element={<RequireOwner><RequirePgReady scope="detail"><TenantRegistration ownerAssisted /></RequirePgReady></RequireOwner>} />
              <Route path="/tenant/dashboard" element={<RequireTenant><TenantDashboard /></RequireTenant>} />
              <Route path="/tenant-transfer" element={<RequireOwner><RequirePgReady><TenantTransfer /></RequirePgReady></RequireOwner>} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
              <Route path="/tenant-details" element={<RequireOwner><RequirePgReady><TenantDetails /></RequirePgReady></RequireOwner>} />
              <Route path="/tenant/:tenantId" element={<RequireOwner><RequirePgReady><TenantDetails /></RequirePgReady></RequireOwner>} />
              <Route path="/verify-receipt" element={<RequireOwner><RequirePgReady><VerifyReceipt /></RequirePgReady></RequireOwner>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </Suspense>
      <AnalyticsConsent />
    </>
  )
}

// Simple admin guard (authorization enforced server-side via HttpOnly session cookie)
function RequireAdmin({ children }){
  const { pathname } = useLocation()
  const isAdmin = typeof window !== 'undefined' && localStorage.getItem('isAdmin') === 'true'
  if (!isAdmin) return <Navigate to="/application/administrator/login" state={{ from: pathname }} replace />
  return children
}

function RequireOwner({ children }) {
  const { pathname, search } = useLocation()
  const isOwner = typeof window !== 'undefined' && localStorage.getItem('isOwner') === 'true'

  if (!isOwner) {
    return <Navigate to="/manage/mypg/signin" state={{ from: `${pathname}${search || ''}` }} replace />
  }

  return children
}
function RequireTenant({ children }) {
  const { pathname } = useLocation()
  const isTenant = typeof window !== 'undefined' && localStorage.getItem('isTenant') === 'true'

  if (!isTenant) {
    return <Navigate to="/manage/mypg/signin" state={{ from: pathname }} replace />
  }

  return children
}
function RequireAuthenticated({ children }) {
  const { pathname, search } = useLocation()
  const isOwner = typeof window !== 'undefined' && localStorage.getItem('isOwner') === 'true'
  const isTenant = typeof window !== 'undefined' && localStorage.getItem('isTenant') === 'true'

  if (!isOwner && !isTenant) {
    return <Navigate to="/manage/mypg/signin" state={{ from: `${pathname}${search || ''}` }} replace />
  }

  return children
}