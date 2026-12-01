import { useState } from "react"
import { motion } from "framer-motion"
import {
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Clock,
  FileSpreadsheet,
  BedDouble,
  IndianRupee,
  CalendarClock,
  MessageSquareWarning,
} from "lucide-react"
import AnimatedCounter from "./AnimatedCounter"

const transformations = [
  {
    id: "records",
    icon: <FileSpreadsheet size={16} />,
    before: "Excel sheets and handwritten notes",
    beforeTag: "Manual",
    after: "Single live dashboard for your PG",
    afterTag: "Unified",
  },
  {
    id: "beds",
    icon: <BedDouble size={16} />,
    before: "Unclear bed availability",
    beforeTag: "Blind spots",
    after: "Real-time bed and tenant visibility",
    afterTag: "Live Sync",
  },
  {
    id: "rent",
    icon: <IndianRupee size={16} />,
    before: "Missed or delayed rent tracking",
    beforeTag: "Delayed",
    after: "Clear rent, dues, and payment history",
    afterTag: "Automated",
  },
  {
    id: "vacating",
    icon: <CalendarClock size={16} />,
    before: "No visibility on upcoming vacating",
    beforeTag: "Surprise exits",
    after: "Upcoming vacancies visible in advance",
    afterTag: "30d Forecast",
  },
  {
    id: "comms",
    icon: <MessageSquareWarning size={16} />,
    before: "Too many WhatsApp messages to manage",
    beforeTag: "Scattered",
    after: "Everything structured and organized",
    afterTag: "Zero Chaos",
  },
]

export default function BeforeAfterSection() {
  const [activeIndex, setActiveIndex] = useState(null)

  return (
    <section
      id="how-it-works"
      className="relative w-full bg-slate-950 py-10 lg:py-12 scroll-mt-20 overflow-hidden border-t border-slate-800/80"
    >
      {/* Unified dark indigo-slate gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center mb-8 lg:mb-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[10px] uppercase tracking-[0.25em] text-indigo-200 font-black mb-4"
          >
            <Sparkles size={12} className="text-indigo-300" />
            The Transformation
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.55 }}
            className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight"
          >
            From daily chaos to <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
              complete operational clarity
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ delay: 0.1, duration: 0.55 }}
            className="mt-5 max-w-2xl mx-auto text-slate-300 text-base sm:text-lg font-medium leading-relaxed"
          >
            Managing a PG shouldn't feel like a second job. Hover any item to see how ManageMyPg replaces manual stress with automated control.
          </motion.p>
        </div>

        {/* Comparison Grid */}
        <div className="grid lg:grid-cols-[1fr_auto_1fr] gap-6 lg:gap-5 items-stretch">
          {/* BEFORE CARD */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="relative rounded-3xl border border-rose-500/20 bg-white/[0.04] backdrop-blur-md p-6 sm:p-8 lg:p-9 overflow-hidden shadow-2xl"
          >
            <div className="absolute -top-6 -right-6 p-8 opacity-[0.05] pointer-events-none">
              <AlertTriangle size={160} className="text-rose-400" />
            </div>

            <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-center justify-between gap-3 mb-7">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/15 text-rose-300 text-[10px] font-black uppercase tracking-widest border border-rose-400/30">
                  <XCircle size={14} className="text-rose-400" />
                  The Old Way
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Manual &amp; Error-Prone
                </span>
              </div>

              <ul className="space-y-3 flex-1">
                {transformations.map((item, index) => {
                  const isActive = activeIndex === index
                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, x: -12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: false, amount: 0.18 }}
                      transition={{ delay: index * 0.07 }}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-200 cursor-default ${
                        isActive
                          ? "bg-rose-500/15 border-rose-400/50 shadow-lg -translate-x-0.5"
                          : "bg-white/[0.04] border-white/10 hover:border-rose-400/30"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-8 w-8 flex items-center justify-center rounded-xl shrink-0 border transition-colors ${
                            isActive
                              ? "bg-rose-500 text-white border-rose-400"
                              : "bg-rose-500/15 text-rose-300 border-rose-400/25"
                          }`}
                        >
                          {item.icon}
                        </div>
                        <span className="text-slate-200 font-bold text-xs sm:text-sm truncate">
                          {item.before}
                        </span>
                      </div>
                      <span className="hidden sm:inline-block shrink-0 px-2.5 py-1 rounded-lg bg-white/5 text-slate-400 text-[9px] font-black uppercase tracking-wider">
                        {item.beforeTag}
                      </span>
                    </motion.li>
                  )
                })}
              </ul>
            </div>
          </motion.div>

          {/* CENTER ANIMATED CONNECTOR */}
          <div className="flex items-center justify-center py-1 lg:py-0">
            <motion.div
              animate={{ x: [0, 5, 0] }}
              transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
              className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-950/60 flex items-center justify-center rotate-90 lg:rotate-0 border-2 border-white/20"
            >
              <ArrowRight size={20} />
            </motion.div>
          </div>

          {/* AFTER CARD */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="relative rounded-3xl border border-indigo-400/30 bg-white/[0.07] backdrop-blur-md p-6 sm:p-8 lg:p-9 shadow-2xl overflow-hidden text-white"
          >
            {/* Ambient animated glow */}
            <motion.div
              animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.4, 0.25] }}
              transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
              className="absolute -bottom-24 -right-24 w-72 h-72 bg-indigo-500/30 rounded-full blur-[90px] pointer-events-none"
            />
            <div className="absolute -top-6 -right-6 p-8 opacity-[0.07] pointer-events-none">
              <Sparkles size={160} className="text-indigo-300" />
            </div>

            <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-center justify-between gap-3 mb-7">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest shadow-md shadow-indigo-950/40">
                  <CheckCircle2 size={14} />
                  The ManageMyPg Way
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">
                  Automated &amp; Live
                </span>
              </div>

              <ul className="space-y-3 flex-1">
                {transformations.map((item, index) => {
                  const isActive = activeIndex === index
                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, x: 12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: false, amount: 0.18 }}
                      transition={{ delay: index * 0.07 }}
                      whileHover={{ x: 4 }}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-200 cursor-default ${
                        isActive
                          ? "bg-indigo-500/25 border-indigo-400 shadow-lg shadow-indigo-950/50"
                          : "bg-white/[0.06] border-white/10 hover:bg-white/[0.11] hover:border-indigo-400/50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-8 w-8 flex items-center justify-center rounded-xl shrink-0 transition-transform ${
                            isActive
                              ? "bg-emerald-400 text-slate-950 scale-105"
                              : "bg-indigo-500/30 text-indigo-200 border border-indigo-400/30"
                          }`}
                        >
                          <CheckCircle2 size={15} />
                        </div>
                        <span className="text-white font-bold text-xs sm:text-sm truncate">
                          {item.after}
                        </span>
                      </div>
                      <span className="hidden sm:inline-block shrink-0 px-2.5 py-1 rounded-lg bg-emerald-400/15 border border-emerald-400/25 text-emerald-300 text-[9px] font-black uppercase tracking-wider">
                        {item.afterTag}
                      </span>
                    </motion.li>
                  )
                })}
              </ul>

              {/* Animated Productivity Footer */}
              <div className="mt-6 pt-5 border-t border-white/10">
                <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-indigo-200 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} className="text-emerald-400" />
                    Owner Time Reclaimed
                  </span>
                  <span className="text-emerald-300">
                    <AnimatedCounter to={10} suffix="+ hrs / week" /> •{" "}
                    <AnimatedCounter to={98} suffix="% Rent Accuracy" />
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: "92%" }}
                    viewport={{ once: false, amount: 0.18 }}
                    transition={{ duration: 1.1, delay: 0.25, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
