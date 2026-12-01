import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  ShieldCheck,
  Eye,
  Zap,
  ScrollText,
  Building2,
  HeartHandshake,
  ChevronLeft,
  ChevronRight,
  Lock,
  CheckCircle2,
} from "lucide-react"
import AnimatedCounter from "./AnimatedCounter"

const trustPoints = [
  {
    title: "Secure Access & Authentication",
    desc: "Modern login, token-based authentication, and role-controlled access keep your PG data protected.",
    tag: "AES-256 & JWT",
    icon: <ShieldCheck className="w-6 h-6" />,
    color: "text-blue-300",
    bg: "bg-blue-500/20 border-blue-400/30",
    glow: "from-blue-500/30 to-indigo-500/10",
  },
  {
    title: "Transparent Data Access",
    desc: "We handle your PG data responsibly. Data access or export requests are supported in accordance with our policies.",
    tag: "Zero Lock-In",
    icon: <Eye className="w-6 h-6" />,
    color: "text-purple-300",
    bg: "bg-purple-500/20 border-purple-400/30",
    glow: "from-purple-500/30 to-indigo-500/10",
  },
  {
    title: "Designed for Daily Reliability",
    desc: "Built using proven architecture so the app remains stable even as your PG grows.",
    tag: "99.9% Uptime",
    icon: <Zap className="w-6 h-6" />,
    color: "text-amber-300",
    bg: "bg-amber-500/20 border-amber-400/30",
    glow: "from-amber-500/25 to-orange-500/10",
  },
  {
    title: "Audit-Friendly & Transparent",
    desc: "Every important action is traceable, helping you stay organized and accountable.",
    tag: "Full Audit Trail",
    icon: <ScrollText className="w-6 h-6" />,
    color: "text-emerald-300",
    bg: "bg-emerald-500/20 border-emerald-400/30",
    glow: "from-emerald-500/30 to-teal-500/10",
  },
  {
    title: "Own Your Business Identity",
    desc: "Register your PG and manage all operations under your business name, while ManageMyPg powers the backend.",
    tag: "Your Brand",
    icon: <Building2 className="w-6 h-6" />,
    color: "text-rose-300",
    bg: "bg-rose-500/20 border-rose-400/30",
    glow: "from-rose-500/30 to-pink-500/10",
  },
  {
    title: "Support That Understands PGs",
    desc: "Get help from people who understand PG operations, not just software. We're here for you.",
    tag: "Dedicated Help",
    icon: <HeartHandshake className="w-6 h-6" />,
    color: "text-indigo-300",
    bg: "bg-indigo-500/20 border-indigo-400/30",
    glow: "from-indigo-500/30 to-sky-500/10",
  },
]

const securityHighlights = [
  { label: "Encryption", value: <AnimatedCounter to={256} prefix="AES-" suffix=" Standard" /> },
  { label: "Access Control", value: "Role-Based (RBAC)" },
  { label: "Availability", value: <AnimatedCounter to={99.9} decimals={1} suffix="% Cloud Uptime" /> },
  { label: "Data Ownership", value: <AnimatedCounter to={100} suffix="% Yours" /> },
]

function getOrbitRadius(width) {
  if (width >= 1280) return 440
  if (width >= 1024) return 340
  return 225
}

export default function TrustSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [orbitRadius, setOrbitRadius] = useState(() =>
    typeof window !== "undefined" ? getOrbitRadius(window.innerWidth) : 400
  )
  const total = trustPoints.length

  useEffect(() => {
    const handleResize = () => setOrbitRadius(getOrbitRadius(window.innerWidth))
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total)
    }, 3200)
    return () => clearInterval(timer)
  }, [isPaused, total])

  const handlePrev = () => setActiveIndex((prev) => (prev - 1 + total) % total)
  const handleNext = () => setActiveIndex((prev) => (prev + 1) % total)
  const activeItem = trustPoints[activeIndex]

  return (
    <section
      id="security"
      className="w-full bg-slate-950 py-10 lg:py-12 overflow-hidden relative border-t border-slate-800 scroll-mt-20"
    >
      {/* Background Glows */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.16)_0%,transparent_65%)] pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-purple-500/10 rounded-full blur-[110px] pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center mb-6 lg:mb-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-[10px] uppercase tracking-[0.25em] text-indigo-300 font-black mb-4"
          >
            <Lock size={12} className="text-indigo-300" />
            Enterprise Security
          </motion.div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Built to run your PG with <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-sky-300">
              absolute confidence
            </span>
          </h2>
          <p className="mt-5 text-slate-400 text-base sm:text-lg max-w-2xl mx-auto font-medium leading-relaxed">
            Your operations depend on this system. We’ve designed it to be secure, reliable, and transparent from day one.
          </p>
        </div>

        {/* 3D Circular Orbit Carousel (Tablet & Desktop — Full Width) */}
        <div
          className="hidden md:block relative w-full"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Orbit Track Stage */}
          <div className="relative h-[430px] lg:h-[450px] flex items-center justify-center">
            {/* Wide Rotating Dashed Halo Rings */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 55, ease: "linear" }}
              className="absolute w-[600px] lg:w-[820px] xl:w-[1040px] h-[220px] lg:h-[250px] rounded-[100%] border border-dashed border-indigo-400/20 pointer-events-none"
            />
            <div className="absolute w-[420px] lg:w-[600px] xl:w-[760px] h-[140px] lg:h-[170px] rounded-[100%] border border-white/5 pointer-events-none" />

            {/* Orbiting Cards */}
            {trustPoints.map((item, idx) => {
              let diff = (idx - activeIndex + total) % total
              if (diff > total / 2) diff -= total

              const theta = (diff * 2 * Math.PI) / total
              const x = Math.sin(theta) * orbitRadius
              const y = Math.cos(theta) * 76 - 14
              const depth = (Math.cos(theta) + 1) / 2 // 1 = front, 0 = back
              const scale = 0.7 + depth * 0.34
              const opacity = 0.32 + depth * 0.68
              const zIndex = Math.round(depth * 30)
              const isFront = diff === 0

              return (
                <motion.div
                  key={item.title}
                  onClick={() => setActiveIndex(idx)}
                  animate={{
                    x,
                    y,
                    scale,
                    opacity,
                    zIndex,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 135,
                    damping: 22,
                    mass: 0.9,
                  }}
                  style={{ zIndex }}
                  className={`absolute w-[250px] lg:w-[300px] xl:w-[330px] rounded-3xl p-6 lg:p-7 border backdrop-blur-xl cursor-pointer transition-colors duration-300 ${
                    isFront
                      ? "bg-slate-900/95 border-indigo-400/60 shadow-[0_25px_70px_-15px_rgba(99,102,241,0.45)]"
                      : "bg-slate-900/75 border-slate-700/70 hover:border-indigo-400/40"
                  }`}
                >
                  {isFront && (
                    <div
                      className={`pointer-events-none absolute -inset-px rounded-3xl bg-gradient-to-br ${item.glow} opacity-40 -z-10 blur-md`}
                    />
                  )}

                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div
                      className={`h-11 w-11 lg:h-12 lg:w-12 rounded-2xl flex items-center justify-center border ${item.bg} ${item.color}`}
                    >
                      {item.icon}
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[9px] lg:text-[10px] font-black uppercase tracking-widest text-indigo-200">
                      {item.tag}
                    </span>
                  </div>

                  <h3 className="text-base lg:text-lg font-black text-white tracking-tight mb-2.5">
                    {item.title}
                  </h3>

                  <p className="text-slate-300 text-xs lg:text-sm leading-relaxed font-medium">
                    {item.desc}
                  </p>
                </motion.div>
              )
            })}
          </div>

          {/* Orbit Controls */}
          <div className="mt-4 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous security feature"
              className="h-10 w-10 rounded-full bg-white/10 border border-white/15 text-white hover:bg-indigo-600 hover:border-indigo-500 flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>

            <div className="flex items-center gap-2">
              {trustPoints.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  aria-label={`View ${item.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeIndex
                      ? "w-7 bg-indigo-400"
                      : "w-2 bg-white/20 hover:bg-white/40"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next security feature"
              className="h-10 w-10 rounded-full bg-white/10 border border-white/15 text-white hover:bg-indigo-600 hover:border-indigo-500 flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Mobile Interactive Animated Card Carousel */}
        <div
          className="md:hidden"
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          <div className="relative overflow-hidden rounded-3xl border border-indigo-400/40 bg-slate-900/90 p-6 shadow-2xl min-h-[230px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeItem.title}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.28 }}
              >
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div
                    className={`h-11 w-11 rounded-2xl flex items-center justify-center border ${activeItem.bg} ${activeItem.color}`}
                  >
                    {activeItem.icon}
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[10px] font-black uppercase tracking-widest text-indigo-200">
                    {activeItem.tag}
                  </span>
                </div>
                <h3 className="text-lg font-black text-white mb-2">{activeItem.title}</h3>
                <p className="text-slate-300 text-sm leading-relaxed font-medium">{activeItem.desc}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-5 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous security feature"
              className="h-9 w-9 rounded-full bg-white/10 border border-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2">
              {trustPoints.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  aria-label={`View ${item.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex ? "w-6 bg-indigo-400" : "w-2 bg-white/25"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next security feature"
              className="h-9 w-9 rounded-full bg-white/10 border border-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Full-Width Security Pillars Summary Bar */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {securityHighlights.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.18 }}
              transition={{ delay: idx * 0.08 }}
              className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.04] border border-white/10"
            >
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">
                  {item.label}
                </p>
                <p className="text-xs sm:text-sm font-black text-white truncate">
                  {item.value}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
