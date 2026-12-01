import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react'
import { forgotPassword, verifyForgotPasswordOtp, resetPassword } from '../api/ownerAuth'
import toast from 'react-hot-toast'
import LogoImg from '../assets/managemypg.png'
import PgLounge from '../assets/pg-lounge.jpg'
import SEO from '../components/SEO'

const containerVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.06,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
}

const STEPS = {
  IDENTIFIER: 'IDENTIFIER',
  OTP: 'OTP',
  RESET: 'RESET',
}

const recoverySteps = [
  { key: STEPS.IDENTIFIER, num: '01', title: 'Identify Account', desc: 'Enter your registered email' },
  { key: STEPS.OTP, num: '02', title: 'Verify 6-Digit OTP', desc: 'Confirm identity via code' },
  { key: STEPS.RESET, num: '03', title: 'Set New Password', desc: 'Create a 12+ char password' },
]

export default function ForgotPasswordScreen() {
  const navigate = useNavigate()
  const [step, setStep] = useState(STEPS.IDENTIFIER)
  const [identifier, setIdentifier] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [timer, setTimer] = useState(120)
  const timerRef = useRef(null)

  useEffect(() => {
    if (step === STEPS.OTP && timer > 0) {
      timerRef.current = setInterval(() => {
        setTimer((prev) => prev - 1)
      }, 1000)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [step, timer])

  const handleIdentifierSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await forgotPassword(identifier)
      toast.success('OTP sent successfully')
      setStep(STEPS.OTP)
      setTimer(120)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to send OTP. Please check your identifier.')
    } finally {
      setLoading(false)
    }
  }

  const handleOtpSubmit = async (e) => {
    e.preventDefault()
    if (timer === 0) {
      setError('OTP expired. Please request a new one.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await verifyForgotPasswordOtp(identifier, otp)
      toast.success('OTP verified')
      setStep(STEPS.RESET)
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleResetSubmit = async (e) => {
    e.preventDefault()
    if (newPassword.length < 12) {
      setError('Password must be at least 12 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setError('')
    setLoading(true)
    try {
      await resetPassword(identifier, otp, newPassword, confirmPassword)
      toast.success('Password reset successfully! Please login.')
      navigate('/manage/mypg/signin')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to reset password')
    } finally {
      setLoading(false)
    }
  }

  const resendOtp = async () => {
    setError('')
    setLoading(true)
    try {
      await forgotPassword(identifier)
      setTimer(120)
      toast.success('New OTP sent')
    } catch (err) {
      setError('Failed to resend OTP')
    } finally {
      setLoading(false)
    }
  }

  const activeStepIndex = recoverySteps.findIndex((s) => s.key === step)

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden font-sans selection:bg-indigo-500/30 p-4 sm:p-6 lg:p-10">
      <SEO
        title="Forgot Password"
        description="Recover your ManageMyPg account password. Enter your email or mobile to receive a secure verification code."
        canonical="/forgot-password"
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
          {/* Left Recovery Progress Showcase (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-9 overflow-hidden bg-slate-950">
            <img
              src={PgLounge}
              alt="Modern PG Co-living Lounge"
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

            {/* Middle Headline + Live 3-Step Recovery Tracker */}
            <div className="relative z-10 space-y-6 my-auto py-8">
              <div>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-3">
                  <ShieldCheck size={12} className="text-emerald-400" />
                  Account Recovery
                </span>
                <h2 className="text-2xl xl:text-3xl font-black text-white tracking-tight leading-tight">
                  Get back into your{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                    PG portal
                  </span>{" "}
                  safely.
                </h2>
              </div>

              <div className="space-y-3">
                {recoverySteps.map((s, idx) => {
                  const isCurrent = idx === activeStepIndex
                  const isDone = idx < activeStepIndex
                  return (
                    <div
                      key={s.key}
                      className={`flex items-center gap-3.5 p-3 rounded-2xl border backdrop-blur-md transition-all duration-300 ${
                        isCurrent
                          ? 'bg-white/[0.12] border-indigo-400/50 shadow-lg'
                          : isDone
                          ? 'bg-emerald-500/10 border-emerald-400/30'
                          : 'bg-white/[0.04] border-white/10 opacity-65'
                      }`}
                    >
                      <div
                        className={`h-8 w-8 rounded-xl flex items-center justify-center text-[10px] font-black shrink-0 ${
                          isDone
                            ? 'bg-emerald-400 text-slate-950'
                            : isCurrent
                            ? 'bg-indigo-500 text-white'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {isDone ? <CheckCircle2 size={15} /> : s.num}
                      </div>
                      <div>
                        <p className="text-xs font-black text-white leading-none">{s.title}</p>
                        <p className="text-[11px] text-slate-300 mt-1">{s.desc}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="relative z-10 text-[10px] font-black uppercase tracking-widest text-indigo-200/80">
              OTP expires in 2 minutes • AES-256 Protected
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-9 lg:p-11 flex flex-col justify-center bg-slate-950/60">
            {/* Back Link */}
            <div className="mb-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  step === STEPS.IDENTIFIER
                    ? navigate('/manage/mypg/signin')
                    : setStep((prev) => (prev === STEPS.RESET ? STEPS.OTP : STEPS.IDENTIFIER))
                }
                className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-all group cursor-pointer"
              >
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                  {step === STEPS.IDENTIFIER ? 'Back to Login' : 'Previous Step'}
                </span>
              </button>

              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">
                Step {activeStepIndex + 1} of 3
              </span>
            </div>

            {/* Header */}
            <motion.div variants={itemVariants} className="mb-6">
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
                {step === STEPS.IDENTIFIER && 'Forgot Password?'}
                {step === STEPS.OTP && 'Verify Identity'}
                {step === STEPS.RESET && 'Set New Password'}
              </h1>
              <p className="mt-1.5 text-slate-400 text-xs sm:text-sm font-medium">
                {step === STEPS.IDENTIFIER && 'Enter your registered email to receive an OTP'}
                {step === STEPS.OTP && `We've sent a 6-digit code to ${identifier}`}
                {step === STEPS.RESET && 'Create a strong password for your account'}
              </p>
            </motion.div>

            {/* Error Alert */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="mb-5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center gap-2.5 text-rose-200"
                >
                  <AlertCircle size={16} className="shrink-0 text-rose-400" />
                  <span className="text-xs font-bold tracking-tight">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Step Forms */}
            <AnimatePresence mode="wait">
              {step === STEPS.IDENTIFIER && (
                <motion.form
                  key="step1"
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleIdentifierSubmit}
                  className="space-y-5"
                >
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                      Registered Email
                    </label>
                    <div className="relative group">
                      <Mail
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors"
                        size={16}
                      />
                      <input
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="e.g. owner@example.com"
                        className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                        required
                      />
                    </div>
                  </div>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.01, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={loading}
                    className="w-full relative group rounded-xl bg-indigo-600 py-3.5 px-6 text-xs font-black text-white uppercase tracking-[0.2em] transition-all hover:bg-indigo-500 shadow-xl shadow-indigo-950/60 border border-indigo-400/40 disabled:opacity-50 cursor-pointer"
                  >
                    <span className="flex items-center justify-center gap-2">
                      {loading ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <>
                          Send OTP <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </span>
                  </motion.button>
                </motion.form>
              )}

              {step === STEPS.OTP && (
                <motion.form
                  key="step2"
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleOtpSubmit}
                  className="space-y-5"
                >
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                      6-Digit Code
                    </label>
                    <div className="relative group">
                      <Smartphone
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors"
                        size={16}
                      />
                      <input
                        type="text"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-4 py-3.5 text-center text-xl font-black tracking-[0.5em] text-white placeholder:text-slate-600 focus:border-indigo-400 focus:bg-white/[0.08] outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="flex justify-between items-center px-1 pt-1">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          timer < 30 ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        Expires in: {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={resendOtp}
                        disabled={timer > 0 || loading}
                        className="text-[10px] font-bold text-indigo-300 hover:text-indigo-200 uppercase tracking-wider transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        Resend OTP
                      </button>
                    </div>
                  </div>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.01, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={loading}
                    className="w-full relative group rounded-xl bg-indigo-600 py-3.5 px-6 text-xs font-black text-white uppercase tracking-[0.2em] transition-all hover:bg-indigo-500 shadow-xl shadow-indigo-950/60 border border-indigo-400/40 disabled:opacity-50 cursor-pointer"
                  >
                    <span className="flex items-center justify-center gap-2">
                      {loading ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <>
                          Verify OTP <CheckCircle2 size={16} />
                        </>
                      )}
                    </span>
                  </motion.button>
                </motion.form>
              )}

              {step === STEPS.RESET && (
                <motion.form
                  key="step3"
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleResetSubmit}
                  className="space-y-5"
                >
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                        New Password
                      </label>
                      <div className="relative group">
                        <Lock
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors"
                          size={16}
                        />
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] outline-none transition-all font-mono"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                        Confirm New Password
                      </label>
                      <div className="relative group">
                        <KeyRound
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors"
                          size={16}
                        />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] outline-none transition-all font-mono"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.01, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={loading}
                    className="w-full relative group rounded-xl bg-indigo-600 py-3.5 px-6 text-xs font-black text-white uppercase tracking-[0.2em] transition-all hover:bg-indigo-500 shadow-xl shadow-indigo-950/60 border border-indigo-400/40 disabled:opacity-50 cursor-pointer"
                  >
                    <span className="flex items-center justify-center gap-2">
                      {loading ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <>
                          Reset Password <Lock size={16} />
                        </>
                      )}
                    </span>
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
