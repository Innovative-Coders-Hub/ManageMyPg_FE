import { motion } from "framer-motion"
import { Link } from "react-router-dom"
import { ArrowRight, CheckCircle2, Zap, Shield, BarChart3 } from "lucide-react"
import PgHero from "../assets/pg-hero-living.jpg"

export default function HeroSection() {
  return (
    <section className="relative min-h-[520px] lg:min-h-[580px] flex items-center overflow-hidden bg-slate-950">
      {/* Full-bleed PG Background Image */}
      <img
        src={PgHero}
        alt="Modern PG & Co-living Residence"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Rich Gradient Overlays for Contrast & Depth */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/30" />

      {/* Content Overlaid on Top */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16 w-full">
        <div className="max-w-2xl">
          {/* Audience tag */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-indigo-200 text-[11px] font-black uppercase tracking-widest border border-white/20 mb-6"
          >
            <Zap size={13} className="fill-indigo-300 text-indigo-300" />
            Built for Modern PG & Hostel Owners
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="text-4xl sm:text-5xl lg:text-[4.25rem] font-black leading-[1.04] tracking-[-0.04em] text-white"
          >
            Manage Your PG Business{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
              in One Place
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7 }}
            className="mt-6 text-slate-200/90 text-base sm:text-lg leading-relaxed max-w-xl font-medium"
          >
            From tenant admission to vacating and final settlement, manage tenant records, bed availability, rent payments, advances, refunds, and outstanding dues in one place.
          </motion.p>

          <motion.div
            className="mt-8 flex flex-col sm:flex-row gap-3.5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <Link
              to="/manage/mypg/signup"
              className="group flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-indigo-600 text-white font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-950/50 hover:bg-indigo-500 hover:-translate-y-0.5 transition-all duration-300 active:scale-95 cursor-pointer"
            >
              Get Started
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/manage/mypg/signin"
              className="px-8 py-4 rounded-xl border border-white/25 bg-white/10 backdrop-blur-md text-white font-black text-xs uppercase tracking-widest hover:bg-white/20 hover:border-white/40 transition-all text-center cursor-pointer active:scale-95"
            >
              Sign in
            </Link>
          </motion.div>

          {/* Trust markers */}
          <motion.div
            className="mt-10 sm:mt-12 pt-6 border-t border-white/15 grid grid-cols-3 gap-2 sm:gap-4 max-w-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-300"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <Shield size={17} className="text-emerald-400 shrink-0" />
              <span className="min-w-0">
                <strong className="block text-white text-xs sm:text-base tracking-tight">Tenants</strong>
                Lifecycle records
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <CheckCircle2 size={17} className="text-emerald-400 shrink-0" />
              <span className="min-w-0">
                <strong className="block text-white text-xs sm:text-base tracking-tight">Beds</strong>
                Availability
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <BarChart3 size={17} className="text-emerald-400 shrink-0" />
              <span>
                <strong className="block text-white text-base tracking-tight">Live</strong>
                Insights
              </span>
            </div>
          </motion.div>
        </div>

        {/* Subtle Glassmorphic Live Pill on Bottom-Right (Desktop) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="hidden lg:flex items-center gap-4 absolute bottom-10 right-8 px-5 py-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white shadow-2xl"
        >
          <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-[9px] font-black uppercase tracking-widest text-indigo-200">
              PG operations at a glance
            </p>
            <p className="text-xs font-black text-white">
              Keep rent, occupancy, and tenant updates organized
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
