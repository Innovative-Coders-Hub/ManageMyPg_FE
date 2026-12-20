import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearLocalStoragePreservingAnalyticsConsent } from '../storage'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Lock,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react'
import { changePassword, verifyChangePassword } from '../api/ownerAuth'
import toast from 'react-hot-toast'
import LogoImg from '../assets/managemypg.png'
import PgSecurity from '../assets/pg-security.jpg'
import SEO from '../components/SEO'

const containerVariants = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
      staggerChildren: 0.1
    }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
}

const STEPS = {
  REQUEST: 'REQUEST',
  OTP: 'OTP'
}

export default function ChangePasswordScreen() {
  const navigate = useNavigate()
  const [step, setStep] = useState(STEPS.REQUEST)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRequestSubmit = async (e) => {
    e.preventDefault()
    if (newPassword.length < 12) {
      setError('New password must be at least 12 characters long')
      return
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from the current one')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setError('')
    setLoading(true)
    try {
      await changePassword(currentPassword, newPassword, confirmPassword)
      toast.success('OTP sent to your registered email')
      setStep(STEPS.OTP)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to initiate password change')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifySubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await verifyChangePassword(otp)
      toast.success('Password updated successfully. Please login again.')

      // Logout and redirect
      clearLocalStoragePreservingAnalyticsConsent()
      navigate('/manage/mypg/signin', { replace: true })
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617] relative overflow-hidden font-sans selection:bg-indigo-500/30 p-4 sm:p-6">
      <SEO
        title="Change Password"
        description="Securely update your ManageMyPg account password to maintain property and data security."
        canonical="/change-password"
      />
      <style dangerouslySetInnerHTML={{ __html: `body { background-color: #020617 !important; }` }} />

      {/* Unified Indigo-Slate Ambient Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950 pointer-events-none" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-[130px]" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-purple-600/20 rounded-full blur-[130px]" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-5xl relative z-10"
      >
        <div className="grid lg:grid-cols-12 rounded-3xl border border-white/15 bg-white/[0.04] backdrop-blur-2xl shadow-[0_32px_80px_-20px_rgba(0,0,0,0.75)] overflow-hidden">
          {/* Left Visual Showcase Panel (Desktop) */}
          <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 overflow-hidden bg-slate-950">
            <img
              src={PgSecurity}
              alt="ManageMyPg Security Portal"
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
                Protect your{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                  PG account
                </span>{" "}
                with strong credentials.
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed font-medium max-w-md">
                Update your password regularly and confirm changes via email OTP to keep property, rent, and tenant records secure.
              </p>
            </div>

            {/* Bottom Security Policy Cards */}
            <div className="relative z-10 grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15">
                <div className="flex items-center gap-2 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-1">
                  <KeyRound size={13} />
                  Password Policy
                </div>
                <p className="text-lg font-black text-white">
                  12+ Chars
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15">
                <div className="flex items-center gap-2 text-indigo-300 text-[10px] font-black uppercase tracking-widest mb-1">
                  <Smartphone size={13} />
                  Verification
                </div>
                <p className="text-lg font-black text-white">
                  6-Digit OTP
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-6 p-6 sm:p-9 lg:p-11 flex flex-col justify-center bg-slate-950/60">
            {/* Top Bar */}
            <div className="mb-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => step === STEPS.REQUEST ? navigate(-1) : setStep(STEPS.REQUEST)}
                className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-all group cursor-pointer"
              >
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                  {step === STEPS.REQUEST ? 'Go Back' : 'Change Password Step'}
                </span>
              </button>

              <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-300">
                <ShieldCheck size={13} />
                Security Update
              </span>
            </div>

            {/* Header */}
            <motion.div variants={itemVariants} className="mb-6">
              <div className="flex items-center gap-3 mb-4 lg:hidden">
                <div className="h-10 w-10 rounded-xl bg-white p-0.5 shadow-md overflow-hidden flex items-center justify-center border border-white/20 shrink-0">
                  <img src={LogoImg} alt="ManageMyPg" className="w-full h-full object-contain scale-125" />
                </div>
                <span className="font-black text-white text-base tracking-tight uppercase">
                  ManageMyPg
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {step === STEPS.REQUEST ? 'Change Password' : 'Verify Change'}
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm font-medium mt-1">
                {step === STEPS.REQUEST
                  ? 'Keep your account secure by updating your password'
                  : 'Enter the 6-digit code sent to your email'}
              </p>
            </motion.div>

            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-rose-300"
                >
                  <AlertCircle size={18} className="shrink-0" />
                  <span className="text-xs font-bold tracking-tight">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {step === STEPS.REQUEST && (
                <motion.form
                  key="step-request"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  onSubmit={handleRequestSubmit}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] ml-1 block">
                      Current Password
                    </label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-400 transition-colors" size={18} />
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-white/[0.05] border border-white/15 rounded-2xl pl-12 pr-12 py-3.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] outline-none transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer"
                      >
                        {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] ml-1 block">
                      New Password (Min 12 chars)
                    </label>
                    <div className="relative group">
                      <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-400 transition-colors" size={18} />
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-white/[0.05] border border-white/15 rounded-2xl pl-12 pr-12 py-3.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] outline-none transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] ml-1 block">
                      Confirm New Password
                    </label>
                    <div className="relative group">
                      <CheckCircle2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-400 transition-colors" size={18} />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-white/[0.05] border border-white/15 rounded-2xl pl-12 pr-12 py-3.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] outline-none transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full relative group overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 p-4 text-xs font-black text-white uppercase tracking-[0.2em] transition-all shadow-[0_20px_40px_-12px_rgba(79,70,229,0.45)] disabled:opacity-50 mt-2 cursor-pointer"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {loading ? <Loader2 className="animate-spin" size={20} /> : <>Next Step <ArrowRight size={18} /></>}
                    </span>
                  </button>
                </motion.form>
              )}

              {step === STEPS.OTP && (
                <motion.form
                  key="step-otp"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  onSubmit={handleVerifySubmit}
                  className="space-y-6"
                >
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] ml-1 block">
                      Verification Code
                    </label>
                    <div className="relative group">
                      <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-400 transition-colors" size={18} />
                      <input
                        type="text"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-full bg-white/[0.05] border border-white/15 rounded-2xl pl-12 pr-4 py-4 text-center text-xl font-bold tracking-[0.5em] text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] outline-none transition-all"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full relative group overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 p-4 text-xs font-black text-white uppercase tracking-[0.2em] transition-all shadow-[0_20px_40px_-12px_rgba(79,70,229,0.45)] disabled:opacity-50 cursor-pointer"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {loading ? <Loader2 className="animate-spin" size={20} /> : <>Verify & Update <CheckCircle2 size={18} /></>}
                    </span>
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
