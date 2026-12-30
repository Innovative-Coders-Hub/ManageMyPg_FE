import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Bed,
  CalendarDays,
  Users2,
  Banknote,
  LineChart,
  LockKeyhole,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
} from "lucide-react"
import PgRoom from "../assets/pg-room.jpg"

const features = [
  {
    id: "beds",
    title: "Complete Bed Visibility",
    desc: "See which beds are occupied, available, reserved, or planned to become available.",
    stat: "Occupied, available & reserved",
    tag: "Bed management",
    icon: <Bed className="w-5 h-5" />,
    accent: "from-sky-400 to-indigo-400",
    badgeBg: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  },
  {
    id: "vacancy",
    title: "Upcoming Vacancies",
    desc: "Track planned move-out dates and review upcoming bed availability.",
    stat: "Plan for upcoming move-outs",
    tag: "Vacancies",
    icon: <CalendarDays className="w-5 h-5" />,
    accent: "from-purple-400 to-pink-400",
    badgeBg: "bg-purple-500/15 text-purple-300 border-purple-400/30",
  },
  {
    id: "tenants",
    title: "Centralized Tenant Data",
    desc: "Keep profiles, stay history, documents, and notes together for each tenant.",
    stat: "Profiles, documents & stay history",
    tag: "Tenant records",
    icon: <Users2 className="w-5 h-5" />,
    accent: "from-emerald-400 to-teal-400",
    badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  },
  {
    id: "rent",
    title: "Rent & Dues Automation",
    desc: "Record payments, advances, refunds, and outstanding dues for each tenant.",
    stat: "Payments, advances, refunds & dues",
    tag: "Rent tracking",
    icon: <Banknote className="w-5 h-5" />,
    accent: "from-amber-400 to-orange-400",
    badgeBg: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  },
  {
    id: "analytics",
    title: "PG Reports",
    desc: "Review occupancy, collections, and outstanding balances in operational reports.",
    stat: "Occupancy, collections & reports",
    tag: "PG reports",
    icon: <LineChart className="w-5 h-5" />,
    accent: "from-rose-400 to-indigo-400",
    badgeBg: "bg-rose-500/15 text-rose-300 border-rose-400/30",
  },
  {
    id: "team-access",
    title: "Clear Team Access",
    desc: "Keep owner and team access organized while managing tenant and financial records.",
    stat: "Owner & team accounts",
    tag: "Access",
    icon: <LockKeyhole className="w-5 h-5" />,
    accent: "from-indigo-400 to-cyan-400",
    badgeBg: "bg-indigo-500/15 text-indigo-300 border-indigo-400/30",
  },
]

export default function OutcomeFeaturesSection() {
  const [activeIdx, setActiveIdx] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % features.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [isPaused])

  const activeFeature = features[activeIdx]

  return (
    <section id="features" className="relative w-full bg-slate-950 py-10 lg:py-12 scroll-mt-20 overflow-hidden border-t border-slate-800/80">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 lg:mb-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[10px] uppercase tracking-[0.25em] text-indigo-200 font-black mb-4"
          >
            <Sparkles size={12} className="text-indigo-300" />
            Powerful Capabilities
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight"
          >
            Everything you need to <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
              run your PG at peak efficiency
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ delay: 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 text-slate-300 text-base sm:text-lg max-w-2xl mx-auto font-medium leading-relaxed"
          >
            Built to replace spreadsheets and guesswork with high-density information and actionable insights.
          </motion.p>
        </div>

        {/* Interactive Split Stage */}
        <div
          className="grid lg:grid-cols-12 gap-7 lg:gap-9 items-stretch"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Left: Interactive Feature Selector */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 grid sm:grid-cols-2 lg:grid-cols-1 gap-3"
          >
            {features.map((item, idx) => {
              const isActive = idx === activeIdx
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`relative text-left p-4 sm:p-5 rounded-2xl border transition-all duration-300 cursor-pointer backdrop-blur-md ${
                    isActive
                      ? "bg-white/[0.12] border-indigo-400/50 shadow-xl"
                      : "bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:border-white/20"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeFeatureAccent"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute left-0 top-3 bottom-3 w-1 rounded-full bg-gradient-to-b from-indigo-400 to-purple-400"
                    />
                  )}

                  <div className="flex items-start gap-4 pl-2">
                    <div
                      className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300 ${
                        isActive
                          ? "bg-indigo-500 text-white shadow-md shadow-indigo-950/50"
                          : "bg-white/10 text-indigo-200"
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`text-sm sm:text-base font-black tracking-tight transition-colors ${
                            isActive ? "text-white" : "text-slate-200"
                          }`}
                        >
                          {item.title}
                        </h3>
                        <ArrowUpRight
                          size={15}
                          className={`shrink-0 transition-all ${
                            isActive
                              ? "text-indigo-300 translate-x-0.5 -translate-y-0.5"
                              : "text-slate-500"
                          }`}
                        />
                      </div>
                      <p className="mt-1 text-slate-300/80 text-xs leading-relaxed font-medium line-clamp-2">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </button>
              )
            })}
          </motion.div>

          {/* Right: Animated Live Preview Stage */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 relative rounded-3xl bg-slate-950 text-white p-6 sm:p-8 lg:p-10 shadow-2xl border border-slate-800 overflow-hidden flex flex-col justify-between min-h-[420px]"
          >
            {/* Subtle PG Room Background Texture */}
            <img
              src={PgRoom}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-15"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-indigo-950/85 to-slate-950/95" />

            {/* Ambient animated orb */}
            <motion.div
              key={activeFeature.id + "-glow"}
              initial={{ opacity: 0.2, scale: 0.9 }}
              animate={{ opacity: 0.45, scale: 1.1 }}
              transition={{ duration: 1.2 }}
              className={`pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gradient-to-br ${activeFeature.accent} blur-[110px] opacity-30`}
            />

            <div className="relative z-10 flex flex-col h-full justify-between gap-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeFeature.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="space-y-6"
                >
                  {/* Top Pill + Headline */}
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest ${activeFeature.badgeBg}`}
                      >
                        {activeFeature.icon}
                        {activeFeature.tag}
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        {String(activeIdx + 1).padStart(2, "0")} / {String(features.length).padStart(2, "0")}
                      </span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                      {activeFeature.title}
                    </h3>
                    <p className="mt-2.5 text-slate-300 text-sm leading-relaxed font-medium">
                      {activeFeature.desc}
                    </p>
                  </div>

                  {/* Feature-Specific Animated Widget */}
                  <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-5">
                    <FeatureLiveWidget id={activeFeature.id} />
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Bottom Stat & Progress Dots */}
              <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-black text-emerald-300">
                  <CheckCircle2 size={15} />
                  <span>{activeFeature.stat}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {features.map((f, i) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-label={`Select ${f.title}`}
                      onClick={() => setActiveIdx(i)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        i === activeIdx ? "w-6 bg-indigo-400" : "w-1.5 bg-white/25 hover:bg-white/45"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function FeatureLiveWidget({ id }) {
  if (id === "beds") {
    const beds = [
      { name: "Bed 1", status: "Occupied", cls: "bg-indigo-500/25 border-indigo-400/40 text-indigo-200" },
      { name: "Bed 2", status: "Available", cls: "bg-emerald-500/25 border-emerald-400/40 text-emerald-200" },
      { name: "Bed 3", status: "Reserved", cls: "bg-amber-500/25 border-amber-400/40 text-amber-200" },
      { name: "Bed 4", status: "Occupied", cls: "bg-indigo-500/25 border-indigo-400/40 text-indigo-200" },
    ]
    return (
      <div className="grid grid-cols-2 gap-3">
        {beds.map((b, i) => (
          <motion.div
            key={b.name}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.07 }}
            className={`p-3 rounded-xl border ${b.cls}`}
          >
            <p className="text-[10px] font-black uppercase tracking-wider opacity-80">{b.name}</p>
            <p className="text-xs font-black mt-1">{b.status}</p>
          </motion.div>
        ))}
      </div>
    )
  }

  if (id === "vacancy") {
    const upcoming = [
      { room: "Move-out date", days: "Planned" },
      { room: "Bed availability", days: "Review" },
      { room: "Next admission", days: "Plan" },
    ]
    return (
      <div className="space-y-3">
        {upcoming.map((u, i) => (
          <div key={u.room}>
            <div className="flex justify-between text-[11px] font-bold mb-1">
              <span className="text-white">{u.room}</span>
              <span className="text-purple-300">{u.days}</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                initial={{ opacity: 0.5 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.7, delay: i * 0.1 }}
                className="h-full w-full rounded-full bg-gradient-to-r from-purple-400 to-pink-400"
              />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (id === "tenants") {
    const profiles = [
      { name: "Tenant profile", meta: "Stay details & documents" },
      { name: "Room assignment", meta: "Current bed & stay history" },
    ]
    return (
      <div className="space-y-2.5">
        {profiles.map((p, i) => (
          <motion.div
            key={p.name}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center justify-between p-3 rounded-xl bg-white/[0.06] border border-white/10"
          >
            <div>
              <p className="text-xs font-black text-white">{p.name}</p>
              <p className="text-[10px] font-semibold text-slate-300">{p.meta}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-[9px] font-black uppercase">
              Record
            </span>
          </motion.div>
        ))}
      </div>
    )
  }

  if (id === "rent") {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {["Payments recorded", "Advances & refunds", "Outstanding dues"].map((item) => (
          <div key={item} className="rounded-xl border border-white/10 bg-white/[0.06] p-3 text-center text-xs font-bold text-amber-100">
            {item}
          </div>
        ))}
      </div>
    )
  }

  if (id === "analytics") {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {["Occupancy", "Collections", "Outstanding rent"].map((item) => (
          <div key={item} className="rounded-xl border border-white/10 bg-white/[0.06] p-3 text-center text-xs font-bold text-rose-100">
            {item}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-indigo-500/25 border border-indigo-400/40 flex items-center justify-center text-indigo-200">
          <Users2 size={22} />
        </div>
        <div>
          <p className="text-xs font-black text-white">Team access</p>
          <p className="text-[11px] text-slate-300">Manage access for your PG team</p>
        </div>
      </div>
      <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-[9px] font-black uppercase">
        Active
      </span>
    </div>
  )
}
