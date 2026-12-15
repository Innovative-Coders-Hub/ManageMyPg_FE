import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronLeft,
  CheckCircle2,
  Sparkles,
  Rocket,
  Clock,
  ShieldCheck,
  Camera,
  Upload,
  Trash2,
} from 'lucide-react'
import { registerOwner, sendRegistrationEmailOtp, verifyRegistrationEmailOtp } from '../api/ownerAuth'
import { isStrictValidEmail, validateRegistrationEmail } from '../utils/emailValidator'
import ProfileImageCropper from '../components/models/ProfileImageCropper'
import SuccessPopup from '../components/SuccessPopup'
import SEO from '../components/SEO'
import LogoImg from '../assets/managemypg.png'
import PgSignUp from '../assets/pg-signup.jpg'
import AnimatedCounter from '../components/AnimatedCounter'

const containerVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.04,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
}

export default function SignUpPage() {
  const navigate = useNavigate()
  const [username, setUserName] = useState('')
  const [fullName, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [agree, setAgree] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [apiError, setApiError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordMatch, setPasswordMatch] = useState(false)

  // Email OTP verification state
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [verifyLoading, setVerifyLoading] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [otpMessage, setOtpMessage] = useState('')

  // Profile image state (mandatory for owner creation)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoCropped, setPhotoCropped] = useState(null)
  const [showCropper, setShowCropper] = useState(false)

  const isValidEmail = isStrictValidEmail(email)

  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => {
        setShowSuccess(false)
        navigate('/manage/mypg/signin')
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [showSuccess, navigate])

  const handlePasswordChange = (val) => {
    setPassword(val)
    if (confirmPassword && val !== confirmPassword) {
      setPasswordError('Passwords do not match')
      setPasswordMatch(false)
    } else if (confirmPassword && val === confirmPassword) {
      setPasswordError('')
      setPasswordMatch(true)
    }
  }

  const handleConfirmChange = (val) => {
    setConfirmPassword(val)
    if (val && password === val) {
      setPasswordError('')
      setPasswordMatch(true)
    } else if (val) {
      setPasswordError('Passwords do not match')
      setPasswordMatch(false)
    } else {
      setPasswordError('')
      setPasswordMatch(false)
    }
  }

  const handleEmailChange = (val) => {
    setEmail(val)
    if (otpSent || emailVerified) {
      setOtpSent(false)
      setOtpCode('')
      setEmailVerified(false)
      setOtpMessage('')
    }
    setApiError('')
  }

  const handleSendOtp = async () => {
    const emailErr = validateRegistrationEmail(email)
    if (emailErr) {
      setApiError(emailErr)
      return
    }
    setApiError('')
    setOtpMessage('')
    setOtpLoading(true)
    try {
      const res = await sendRegistrationEmailOtp({
        email: email.trim(),
        userType: 'OWNER',
      })
      setOtpSent(true)
      setOtpMessage(res?.message || 'Verification OTP sent to your email')
    } catch (err) {
      setApiError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          'Failed to send verification OTP'
      )
    } finally {
      setOtpLoading(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) {
      setApiError('Please enter the OTP sent to your email')
      return
    }
    setApiError('')
    setOtpMessage('')
    setVerifyLoading(true)
    try {
      const res = await verifyRegistrationEmailOtp({
        email: email.trim(),
        otp: otpCode.trim(),
      })
      setEmailVerified(true)
      setOtpSent(false)
      setOtpMessage(res?.message || 'Email verified successfully')
    } catch (err) {
      setApiError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          'Invalid or expired OTP'
      )
    } finally {
      setVerifyLoading(false)
    }
  }

  const dataURLtoBlob = (dataURL) => {
    const arr = dataURL.split(',')
    const mime = arr[0].match(/:(.*?);/)[1]
    const bstr = atob(arr[1])
    let n = bstr.length
    const u8arr = new Uint8Array(n)
    while (n--) u8arr[n] = bstr.charCodeAt(n)
    return new Blob([u8arr], { type: mime })
  }

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setPhotoPreview(reader.result)
      setShowCropper(true)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleCropSave = (croppedDataURL) => {
    setPhotoCropped(croppedDataURL)
    const blob = dataURLtoBlob(croppedDataURL)
    setPhotoFile(new File([blob], 'owner_profile.jpg', { type: 'image/jpeg' }))
    setShowCropper(false)
    setPhotoPreview(null)
    setApiError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setApiError('')

    if (!emailVerified) {
      setApiError('Please verify your email address first')
      return
    }
    if (!photoFile) {
      setApiError('Profile image is mandatory')
      return
    }
    if (!agree) {
      setApiError('Please accept Terms & Privacy')
      return
    }
    if (!passwordMatch) return

    setLoading(true)
    try {
      const payload = { username, fullName, email, phone, password }
      const formData = new FormData()
      formData.append('request', JSON.stringify(payload))
      formData.append('file', photoFile)
      const response = await registerOwner(formData)
      if (!response?.success) {
        setApiError(response?.message ?? 'Registration failed')
        return
      }
      setShowSuccess(true)
    } catch (err) {
      setApiError(err?.response?.data?.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden font-sans selection:bg-indigo-500/30 p-4 sm:p-6 lg:p-10">
      <SEO
        title="Sign Up"
        description="Join ManageMyPg and start managing your PG portfolio efficiently with our comprehensive suite of tools."
      />
      <style dangerouslySetInnerHTML={{ __html: `body { background-color: #020617 !important; }` }} />

      {/* Unified Indigo-Slate Ambient Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950 pointer-events-none" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-[130px]" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-purple-600/20 rounded-full blur-[130px]" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-6xl relative z-10"
      >
        <div className="grid lg:grid-cols-12 rounded-3xl border border-white/15 bg-white/[0.04] backdrop-blur-2xl shadow-[0_32px_80px_-20px_rgba(0,0,0,0.75)] overflow-hidden">
          {/* Left Visual Showcase Panel (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-9 overflow-hidden bg-slate-950">
            <img
              src={PgSignUp}
              alt="Modern PG Co-living Rooftop & Study Lounge"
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
                <Sparkles size={12} className="text-indigo-300" />
                Launch in Minutes
              </span>
              <h2 className="text-3xl font-black text-white tracking-tight leading-tight">
                Scale your{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                  PG business
                </span>{" "}
                with zero chaos.
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed font-medium">
                Onboard floors, rooms, and beds in under 5 minutes and automate your entire rent cycle.
              </p>
            </div>

            {/* Bottom Live Metric Cards */}
            <div className="relative z-10 grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15">
                <div className="flex items-center gap-2 text-indigo-300 text-[10px] font-black uppercase tracking-widest mb-1">
                  <Rocket size={13} />
                  PG Owners
                </div>
                <p className="text-lg font-black text-white">
                  <AnimatedCounter to={500} suffix="+ Active" />
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15">
                <div className="flex items-center gap-2 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-1">
                  <Clock size={13} />
                  Quick Setup
                </div>
                <p className="text-lg font-black text-white">
                  <AnimatedCounter to={5} prefix="< " suffix=" min" />
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-slate-950/60">
            {/* Back Link */}
            <div className="mb-5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-all group cursor-pointer"
              >
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">Return to Home</span>
              </button>

              <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-300">
                Owner Registration
              </span>
            </div>

            {/* Header */}
            <motion.div variants={itemVariants} className="mb-5">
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
                Create Account
              </h1>
              <p className="mt-1 text-slate-400 text-xs sm:text-sm font-medium">
                Join the ManageMyPg network today
              </p>
            </motion.div>

            {/* Error Message */}
            <AnimatePresence>
              {apiError && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center gap-2.5 text-rose-200"
                >
                  <AlertCircle size={16} className="shrink-0 text-rose-400" />
                  <span className="text-xs font-bold tracking-tight">{apiError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Step 1: Email Verification */}
              <motion.div variants={itemVariants} className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                    Email Address
                  </label>
                  {emailVerified && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-400">
                      <CheckCircle2 size={12} /> Verified
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative group flex-1">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={15} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                      required
                    />
                  </div>
                  {isValidEmail && !emailVerified && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={otpLoading}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black uppercase tracking-wider transition-all border border-indigo-400/40 disabled:opacity-50 cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
                    >
                      {otpLoading ? <Loader2 size={14} className="animate-spin" /> : null}
                      {otpSent ? 'Resend OTP' : 'Send OTP'}
                    </button>
                  )}
                </div>

                {!emailVerified && email.includes('@') && email.includes('.') && !isValidEmail && (
                  <p className="text-[11px] font-semibold text-rose-400 ml-1">
                    {validateRegistrationEmail(email)}
                  </p>
                )}

                {otpSent && !emailVerified && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <div className="relative group flex-1">
                      <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-400" size={15} />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                        className="w-full bg-white/[0.05] border border-indigo-400/40 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white tracking-widest font-mono placeholder:text-slate-500 placeholder:tracking-normal focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={verifyLoading || otpCode.length < 6}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black uppercase tracking-wider transition-all border border-emerald-400/40 disabled:opacity-50 cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
                    >
                      {verifyLoading ? <Loader2 size={14} className="animate-spin" /> : null}
                      Verify
                    </button>
                  </div>
                )}

                {otpMessage && (
                  <p className="text-[11px] font-semibold text-emerald-400 ml-1">
                    {otpMessage}
                  </p>
                )}
                {!emailVerified && (
                  <p className="text-[11px] text-slate-400 ml-1">
                    Verify your email with OTP to unlock the remaining registration details.
                  </p>
                )}
              </motion.div>

              <div className={`space-y-3.5 transition-opacity ${!emailVerified ? 'opacity-50 pointer-events-none select-none' : ''}`}>
              {/* Profile Photo (Mandatory) */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="relative shrink-0">
                  {photoCropped ? (
                    <img
                      src={photoCropped}
                      alt="Owner Profile"
                      className="h-14 w-14 rounded-full object-cover border-2 border-indigo-400"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-full bg-white/[0.06] border border-dashed border-white/25 flex items-center justify-center text-slate-400">
                      <Camera size={20} />
                    </div>
                  )}
                  {photoCropped && (
                    <button
                      type="button"
                      onClick={() => { setPhotoCropped(null); setPhotoFile(null) }}
                      className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow cursor-pointer hover:bg-rose-600"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.18em]">
                    Profile Photo <span className="text-rose-400">*</span>
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {photoFile ? 'Photo ready for upload' : 'Required for owner verification'}
                  </p>
                </div>
                <label className="cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[11px] font-black uppercase tracking-wider hover:bg-indigo-500/30 transition-colors shrink-0">
                  <Upload size={13} />
                  {photoCropped ? 'Change' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={!emailVerified}
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Row 1: Username & Full Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                    Username
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={15} />
                    <input
                      value={username}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="shiva_k"
                      disabled={!emailVerified}
                      className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                      required
                    />
                  </div>
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                    Full Name
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={15} />
                    <input
                      value={fullName}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Shiva Krishna"
                      disabled={!emailVerified}
                      className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                      required
                    />
                  </div>
                </motion.div>
              </div>

              {/* Row 2: Phone Number */}
              <motion.div variants={itemVariants} className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                  Phone Number
                </label>
                <div className="relative group">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={15} />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9000000000"
                    disabled={!emailVerified}
                    className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                    required
                  />
                </div>
              </motion.div>

              {/* Row 3: Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                    Password
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={15} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => handlePasswordChange(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-mono"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                    Confirm Password
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={15} />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => handleConfirmChange(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-mono"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </motion.div>
              </div>

              {/* Password Feedback */}
              <div className="flex flex-col gap-0.5 min-h-[16px]">
                {passwordError && (
                  <span className="text-[10px] font-bold text-rose-400 uppercase tracking-tight ml-1">
                    {passwordError}
                  </span>
                )}
                {passwordMatch && (
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-tight ml-1 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Passwords Match
                  </span>
                )}
              </div>

              {/* Checkbox */}
              <motion.div variants={itemVariants} className="flex items-center gap-2.5 ml-1">
                <input
                  id="agree-checkbox"
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="w-4 h-4 rounded border-white/25 bg-white/10 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-950 cursor-pointer shrink-0"
                />
                <label htmlFor="agree-checkbox" className="text-[10px] font-bold text-slate-300 uppercase tracking-wide leading-tight cursor-pointer">
                  I agree to the{' '}
                  <Link to="/terms-and-conditions" className="text-indigo-300 hover:underline">
                    Terms
                  </Link>{' '}
                  &amp;{' '}
                  <Link to="/privacy-policy" className="text-indigo-300 hover:underline">
                    Privacy Policy
                  </Link>
                </label>
              </motion.div>

              {/* Submit Button */}
              <motion.button
                variants={itemVariants}
                whileHover={{ scale: 1.01, y: -1 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading || !passwordMatch || !emailVerified}
                className="w-full relative group overflow-hidden rounded-xl bg-indigo-600 py-3.5 px-6 text-xs font-black text-white uppercase tracking-[0.2em] transition-all hover:bg-indigo-500 shadow-xl shadow-indigo-950/60 border border-indigo-400/40 disabled:opacity-50 disabled:shadow-none cursor-pointer mt-1"
              >
                <div className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <Loader2 className="animate-spin" size={17} />
                  ) : (
                    <>
                      Create Account
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </div>
              </motion.button>
              </div>
            </form>

            {/* Footer Link */}
            <motion.div variants={itemVariants} className="mt-5 pt-4 border-t border-white/10 text-center">
              <p className="text-slate-400 text-xs font-semibold">
                Already have an account?{' '}
                <Link
                  to="/manage/mypg/signin"
                  className="text-indigo-300 hover:text-indigo-200 font-black uppercase tracking-wider text-[11px] transition-colors"
                >
                  Sign In
                </Link>
              </p>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {showSuccess && <SuccessPopup />}

      <AnimatePresence>
        {showCropper && photoPreview && (
          <ProfileImageCropper
            image={photoPreview}
            onCancel={() => { setShowCropper(false); setPhotoPreview(null) }}
            onSave={handleCropSave}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
