import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import SEO from '../components/SEO'
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronLeft,
  Fingerprint,
  Activity,
  ShieldCheck,
  IndianRupee,
  BedDouble,
} from 'lucide-react'
import { ownerLogin, clearOwnerAuthCache } from '../api/ownerAuth'
import { getOwnerSubscriptions } from '../api/subscriptions'
import { notifyPgReadinessChanged } from '../context/PgReadinessContext'
import toast from 'react-hot-toast'
import LogoImg from '../assets/managemypg.png'
import PgSignIn from '../assets/pg-signin.jpg'
import useDarkBodyBg from '../hooks/useDarkBodyBg'

export default function SignInPage() {
  useDarkBodyBg()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectFrom = typeof location.state?.from === 'string' && location.state.from.startsWith('/') && !location.state.from.startsWith('//') ? location.state.from : null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isCapsLock, setIsCapsLock] = useState(false)
  const [requiresAccountType, setRequiresAccountType] = useState(false)
  const [accountType, setAccountType] = useState('')

  const checkCapsLock = (e) => {
    if (e.getModifierState('CapsLock')) setIsCapsLock(true)
    else setIsCapsLock(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (requiresAccountType && !accountType) {
        setError('Choose whether you are signing in as an owner or tenant.')
        return
      }

      const loginResponse = await ownerLogin({
        email: email.trim(),
        password,
        ...(accountType ? { accountType } : {})
      })
      const data = loginResponse?.data ?? loginResponse
      if (!data?.role) {
        throw new Error('Login response did not include account role. Please try again.')
      }

      const isBlocked = data.isBlocked === true || data.isBlocked === 'true'
      const isApproved = data.isApproved === true || data.isApproved === 'true'
      const role = typeof data.role === 'string' ? data.role.toUpperCase() : ''
      const businessName = data.pgName || ''

      if (isBlocked) {
        setError('Your account has been blocked. Please contact support.')
        return
      }

      if (role === 'OWNER' && !isApproved) {
        setError('Your account is under verification. Please wait until admin approval.')
        return
      }

      if (!['OWNER', 'TENANT'].includes(role)) {
        throw new Error('This account type cannot sign in through this page.')
      }

      clearOwnerAuthCache()
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('tokenType')
      localStorage.removeItem('tokenExpiry')
      localStorage.setItem('role', role)

      if (role === 'OWNER') {
        localStorage.removeItem('isAdmin')
        localStorage.removeItem('isTenant')
        localStorage.setItem('isOwner', 'true')
        localStorage.setItem('isApproved', isApproved)
        localStorage.setItem('isBlocked', isBlocked)
        localStorage.setItem('businessName', businessName)

        notifyPgReadinessChanged()
        const hasAddress = Boolean(data.isAddress)
        if (hasAddress) {
          let targetRoute = redirectFrom || '/home'
          let subToast = null
          try {
            const subRes = await getOwnerSubscriptions()
            const subs = subRes?.data?.data
            if (Array.isArray(subs) && subs.length > 0) {
              const sorted = [...subs].sort(
                (a, b) => new Date(b.createdAt || b.approvedAt || 0) - new Date(a.createdAt || a.approvedAt || 0)
              )
              const latestByPg = new Map()
              sorted.forEach((s) => {
                if (s?.pgId && !latestByPg.has(String(s.pgId))) {
                  latestByPg.set(String(s.pgId), s)
                }
              })
              const latestList = Array.from(latestByPg.values())
              const hasPendingApproved = latestList.some(
                (s) => s.pgApproved && s.effectiveStatus !== 'ACTIVE'
              )
              const hasActiveSub = latestList.some((s) => s.effectiveStatus === 'ACTIVE')

              if (hasPendingApproved && !hasActiveSub) {
                targetRoute = '/subscriptions'
                subToast = 'Please complete your subscription payment to activate your PG.'
              } else if (hasPendingApproved && hasActiveSub) {
                subToast = 'Signed in! One or more approved PGs have a pending subscription payment.'
              }
            }
          } catch {
            // Fail open to dashboard so owners are never trapped on login.
          }

          if (subToast) toast(subToast)
          else toast.success('Signed in successfully!')
          navigate(targetRoute, { replace: true })
        } else {
          toast.success('Welcome! Please complete your onboarding.')
          navigate('/owner/onboarding', { replace: true })
        }
      }

      if (role === 'TENANT') {
        localStorage.removeItem('isAdmin')
        localStorage.removeItem('isOwner')
        localStorage.setItem('tenantId', data.id)
        localStorage.setItem('isTenant', 'true')
        toast.success('Signed in successfully!')
        navigate('/tenant/dashboard', { replace: true })
      }
    } catch (err) {
      if (err.status === 409 && err.code === 'ACCOUNT_TYPE_REQUIRED') {
        setRequiresAccountType(true)
        setError('')
      } else if (err.status === 401) {
        setError(err.message || 'Invalid email/mobile or password')
      } else if (err.status === 403) {
        setError('Your account has been blocked. Please contact support.')
      } else {
        setError(err.message || 'Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden font-sans selection:bg-indigo-500/30 p-4 sm:p-6 lg:p-10">
      <SEO
        title="Sign In"
        description="Login to your ManageMyPg portal to manage your PG business, track payments, and monitor resident records."
        canonical="/manage/mypg/signin"
      />

      {/* Unified Indigo-Slate Ambient Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950 pointer-events-none" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-[130px]" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-purple-600/20 rounded-full blur-[130px]" />
      </div>

      <div className="w-full max-w-5xl relative z-10">
        <div className="grid lg:grid-cols-12 rounded-3xl border border-white/15 bg-white/[0.04] backdrop-blur-2xl shadow-[0_32px_80px_-20px_rgba(0,0,0,0.75)] overflow-hidden">
          {/* Left Visual Showcase Panel (Desktop) */}
          <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 overflow-hidden bg-slate-950">
            <img
              src={PgSignIn}
              alt="Modern PG Reception & Digital Check-In Lounge"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-indigo-950/75 to-slate-950/95" />

            {/* Top Brand */}
            <div className="relative z-10 flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-white p-0.5 shadow-lg overflow-hidden flex items-center justify-center border border-white/20 shrink-0">
                <img src={LogoImg} alt="ManageMyPg" className="w-full h-full object-contain scale-125" />
              </div>
              <div>
                <span className="font-black text-white text-lg tracking-tight block uppercase leading-none">
                  ManageMyPg
                </span>
                <span className="text-[8.5px] uppercase tracking-[0.25em] text-indigo-300 font-black mt-1 block">
                  Enterprise Suite v2.0
                </span>
              </div>
            </div>

            {/* Middle Headline */}
            <div className="relative z-10 space-y-4 my-auto py-8">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[10px] font-black uppercase tracking-widest text-indigo-200">
                <ShieldCheck size={12} className="text-emerald-400" />
                AES-256 Protected Portal
              </span>
              <h2 className="text-3xl xl:text-4xl font-black text-white tracking-tight leading-tight">
                Command your{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                  PG empire
                </span>{" "}
                from one place.
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed font-medium max-w-md">
                Track beds in real time, automate monthly rent reminders, and keep every tenant record organized.
              </p>
            </div>

            {/* Bottom Live Metric Cards */}
            <div className="relative z-10 grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15">
                <div className="flex items-center gap-2 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-1">
                  <IndianRupee size={13} />
                  Rent Tracked
                </div>
                <p className="text-lg font-black text-white">
                  ₹2,45,000+
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15">
                <div className="flex items-center gap-2 text-indigo-300 text-[10px] font-black uppercase tracking-widest mb-1">
                  <BedDouble size={13} />
                  Occupancy
                </div>
                <p className="text-lg font-black text-white">
                  94% Live
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-6 p-6 sm:p-9 lg:p-11 flex flex-col justify-center bg-slate-950/60">
            {/* Back Link */}
            <div className="mb-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-all group cursor-pointer"
              >
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">Return to Home</span>
              </button>

              <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-300">
                <Fingerprint size={13} />
                Secure Sign In
              </span>
            </div>

            {/* Header */}
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-4 lg:hidden">
                <div className="h-11 w-11 rounded-xl bg-white p-0.5 shadow-lg overflow-hidden flex items-center justify-center border border-white/20 shrink-0">
                  <img src={LogoImg} alt="ManageMyPg" className="w-full h-full object-contain scale-125" />
                </div>
                <div>
                  <span className="font-black text-white text-base tracking-tight block uppercase leading-none">
                    ManageMyPg
                  </span>
                  <span className="text-[8px] uppercase tracking-[0.25em] text-indigo-400 font-black mt-1 block">
                    Enterprise Suite v2.0
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Welcome Back
              </h1>
              <p className="mt-1.5 text-slate-400 text-xs sm:text-sm font-medium">
                Sign in to access your PG management portal
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center gap-2.5 text-rose-200">
                <AlertCircle size={16} className="shrink-0 text-rose-400" />
                <span className="text-xs font-bold tracking-tight">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email or Mobile Field */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                  Email or Mobile Number
                </label>
                <div className="relative group">
                  <Mail
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors"
                    size={16}
                  />
                  <input
                    type="text"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setRequiresAccountType(false)
                      setAccountType('')
                      setError('')
                    }}
                    placeholder="name@example.com or 9876543210"
                    className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              {requiresAccountType && (
                <fieldset className="space-y-2">
                  <legend className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                    Choose account type
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    {['OWNER', 'TENANT'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={accountType === type}
                        onClick={() => {
                          setAccountType(type)
                          setError('')
                        }}
                        className={`rounded-xl border px-4 py-2.5 text-xs font-black uppercase tracking-wider transition-colors ${
                          accountType === type
                            ? 'border-indigo-400 bg-indigo-500/20 text-white'
                            : 'border-white/15 bg-white/[0.05] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {type === 'OWNER' ? 'Owner' : 'Tenant'}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {/* Password Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                    Password
                  </label>
                  {isCapsLock && (
                    <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                      <Activity size={10} /> Caps Lock On
                    </span>
                  )}
                </div>
                <div className="relative group">
                  <Lock
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors"
                    size={16}
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={checkCapsLock}
                    placeholder="••••••••••••"
                    className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div className="flex justify-end pr-0.5 pt-1">
                  <Link
                    to="/forgot-password"
                    title="Forgot Password"
                    className="text-[10px] font-bold text-indigo-300 hover:text-indigo-200 uppercase tracking-wider transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>
              </div>

              {/* Submit Button */}
              <button
                disabled={loading}
                className="w-full relative group overflow-hidden rounded-xl bg-indigo-600 py-3.5 px-6 text-xs font-black text-white uppercase tracking-[0.2em] transition-all hover:bg-indigo-500 hover:-translate-y-px active:scale-[0.98] shadow-xl shadow-indigo-950/60 border border-indigo-400/40 disabled:opacity-50 disabled:shadow-none cursor-pointer mt-2"
              >
                <div className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <Loader2 className="animate-spin" size={17} />
                  ) : (
                    <>
                      Sign In
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </div>
              </button>
            </form>

            {/* New to platform */}
            <div className="mt-6 pt-5 border-t border-white/10 text-center">
              <p className="text-slate-400 text-xs font-semibold">
                New to ManageMyPg?{' '}
                <Link
                  to="/manage/mypg/signup"
                  className="text-indigo-300 hover:text-indigo-200 font-black uppercase tracking-wider text-[11px] transition-colors"
                >
                  Create Account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
