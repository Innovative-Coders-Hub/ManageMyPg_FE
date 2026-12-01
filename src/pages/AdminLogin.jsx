import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronLeft,
  Activity,
  Fingerprint,
  Server,
  Cpu,
} from 'lucide-react'
import { adminLogin } from '../api/adminAuth'
import LogoImg from '../assets/managemypg.png'
import PgExterior from '../assets/pg-exterior.jpg'
import SEO from '../components/SEO'
import AnimatedCounter from '../components/AnimatedCounter'

const containerVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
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

export default function AdminLogin() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [isCapsLock, setIsCapsLock] = useState(false)

  // System Health Simulation
  const [systemStatus, setSystemStatus] = useState('Online')
  useEffect(() => {
    const statuses = ['Stable', 'Online', 'Secure', 'Synced']
    const interval = setInterval(() => {
      setSystemStatus(statuses[Math.floor(Math.random() * statuses.length)])
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const checkCapsLock = (e) => {
    if (e.getModifierState('CapsLock')) setIsCapsLock(true)
    else setIsCapsLock(false)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await adminLogin({ email, password })
      const apiResponse = response.data
      const loginData = apiResponse.data || apiResponse

      if (!loginData?.accessToken) throw new Error('Invalid response format')

      const { accessToken, refreshToken, expiresIn } = loginData
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('tokenType', 'Bearer')
      if (refreshToken) localStorage.setItem('refreshToken', refreshToken)
      if (expiresIn) {
        const expiryMs = expiresIn > 10000 ? expiresIn : expiresIn * 1000
        localStorage.setItem('tokenExpiry', Date.now() + expiryMs)
      }

      localStorage.setItem('role', 'ADMIN')
      localStorage.setItem('isAdmin', 'true')

      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      const apiError = err?.response?.data
      setError(apiError?.message || err?.message || 'Authentication failed. Please check credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden font-sans selection:bg-indigo-500/30 p-4 sm:p-6 lg:p-10">
      <SEO
        title="Admin Access"
        description="Secure administrator portal for ManageMyPg. Authorized access only."
        canonical="/admin/login"
      />
      <style dangerouslySetInnerHTML={{ __html: `body { background-color: #020617 !important; }` }} />

      {/* Unified Indigo-Slate Ambient Background + Subtle Grid */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/75 to-slate-950 pointer-events-none" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/25 rounded-full blur-[130px]" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-purple-600/20 rounded-full blur-[130px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-25" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-5xl relative z-10"
      >
        {/* Glowing Gradient Border Frame */}
        <div className="rounded-3xl p-[1.5px] bg-gradient-to-br from-indigo-500/50 via-purple-500/35 to-sky-400/50 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)]">
          <div className="grid lg:grid-cols-12 rounded-[calc(1.5rem-1.5px)] bg-slate-950/90 backdrop-blur-2xl overflow-hidden">
            {/* Left Command Core Panel (Desktop) */}
            <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 overflow-hidden bg-slate-950 border-r border-white/10">
              <img
                src={PgExterior}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-20"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/95 via-indigo-950/80 to-slate-950/95" />

              {/* Top Brand */}
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-white p-0.5 shadow-lg overflow-hidden flex items-center justify-center border border-white/20 shrink-0">
                    <img src={LogoImg} alt="ManageMyPg" className="w-full h-full object-contain scale-125" />
                  </div>
                  <div>
                    <span className="font-black text-white text-lg tracking-tight block uppercase leading-none">
                      ManageMyPg
                    </span>
                    <span className="text-[8.5px] uppercase tracking-[0.25em] text-indigo-300 font-black mt-1 block">
                      Founder Command Console
                    </span>
                  </div>
                </div>
              </div>

              {/* Center Animated Radar / Security Core */}
              <div className="relative z-10 my-auto py-8 flex flex-col items-center text-center">
                <div className="relative h-48 w-48 flex items-center justify-center mb-6">
                  {/* Outer Rotating Ring */}
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 24, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border border-dashed border-indigo-400/40"
                  />
                  {/* Inner Counter-Rotating Ring */}
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ repeat: Infinity, duration: 16, ease: 'linear' }}
                    className="absolute inset-5 rounded-full border border-purple-400/30 border-t-sky-300/70"
                  />
                  {/* Core Pulse Glow */}
                  <motion.div
                    animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.6, 0.35] }}
                    transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
                    className="absolute inset-10 rounded-full bg-indigo-500/30 blur-xl"
                  />
                  {/* Center Shield Core */}
                  <div className="relative h-20 w-20 rounded-2xl bg-slate-900/90 border border-indigo-400/40 shadow-2xl flex items-center justify-center text-indigo-300">
                    <Shield size={34} />
                  </div>
                </div>

                <h2 className="text-2xl font-black text-white tracking-tight">
                  Master Control{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                    Center
                  </span>
                </h2>
                <p className="mt-2 text-slate-300 text-xs leading-relaxed max-w-xs font-medium">
                  Full-stack platform oversight, owner approvals, and live network telemetry.
                </p>
              </div>

              {/* Bottom Telemetry Cards */}
              <div className="relative z-10 grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md">
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-indigo-300 mb-1">
                    <Server size={11} />
                    Network
                  </div>
                  <p className="text-sm font-black text-white">
                    <AnimatedCounter to={500} suffix="+ PGs" />
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md">
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-emerald-300 mb-1">
                    <Cpu size={11} />
                    Uptime
                  </div>
                  <p className="text-sm font-black text-white">
                    <AnimatedCounter to={99.9} decimals={1} suffix="%" />
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md">
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-sky-300 mb-1">
                    <Lock size={11} />
                    Cipher
                  </div>
                  <p className="text-sm font-black text-white">
                    <AnimatedCounter to={256} prefix="AES-" />
                  </p>
                </div>
              </div>
            </div>

            {/* Right Login Panel */}
            <div className="lg:col-span-6 p-6 sm:p-9 lg:p-11 flex flex-col justify-center">
              {/* Top Navigation */}
              <div className="mb-7 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-all group cursor-pointer"
                >
                  <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em]">Return to Site</span>
                </button>

                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[9px] font-black text-emerald-300 uppercase tracking-widest">
                    {systemStatus}
                  </span>
                </div>
              </div>

              {/* Header */}
              <motion.div variants={itemVariants} className="mb-7">
                <div className="flex items-center gap-3 mb-4 lg:hidden">
                  <div className="h-11 w-11 rounded-xl bg-white p-0.5 shadow-lg overflow-hidden flex items-center justify-center border border-white/20 shrink-0">
                    <img src={LogoImg} alt="ManageMyPg" className="w-full h-full object-contain scale-125" />
                  </div>
                  <div>
                    <span className="font-black text-white text-base tracking-tight block uppercase leading-none">
                      ManageMyPg
                    </span>
                    <span className="text-[8px] uppercase tracking-[0.25em] text-indigo-400 font-black mt-1 block">
                      Founder Command Console
                    </span>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 text-[9.5px] font-black uppercase tracking-widest mb-3">
                  <Fingerprint size={12} />
                  Authorized Access Only
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Administrator Access
                </h1>
                <p className="mt-1.5 text-slate-400 text-xs sm:text-sm font-medium">
                  Enter master credentials to unlock the command center
                </p>
              </motion.div>

              {/* Error Message */}
              <AnimatePresence>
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

              {/* Form */}
              <form onSubmit={submit} className="space-y-4">
                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 block">
                    Operator ID
                  </label>
                  <div className="relative group">
                    <Mail
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors"
                      size={16}
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@managemypg.com"
                      className="w-full bg-white/[0.05] border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                      required
                    />
                  </div>
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-1.5">
                  <div className="flex items-center justify-between ml-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                      Security Key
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
                      aria-label={showPassword ? 'Hide security key' : 'Show security key'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </motion.div>

                <motion.button
                  variants={itemVariants}
                  whileHover={{ scale: 1.01, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={loading}
                  className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-3.5 px-6 text-xs font-black text-white uppercase tracking-[0.2em] transition-all hover:from-indigo-500 hover:to-purple-500 shadow-xl shadow-indigo-950/60 border border-indigo-400/40 disabled:opacity-50 cursor-pointer mt-2"
                >
                  <div className="relative z-10 flex items-center justify-center gap-2">
                    {loading ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <>
                        Authenticate &amp; Enter
                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </div>
                </motion.button>
              </form>

              {/* Footer Info */}
              <motion.div
                variants={itemVariants}
                className="mt-7 pt-5 border-t border-white/10 flex items-center justify-between"
              >
                <div className="flex flex-col">
                  <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest">
                    Protocol
                  </span>
                  <span className="text-[11px] font-bold text-slate-300">TLS 1.3 / AES-256</span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest">
                    Build ID
                  </span>
                  <span className="text-[11px] font-bold text-slate-300">ADMIN_v2.4.0</span>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
