import { motion } from "framer-motion"
import { Link } from "react-router-dom"
import { Sparkles, Zap, ShieldCheck, Globe, Rocket } from "lucide-react"
import PgRoom from "../assets/pg-room.jpg"
import AnimatedCounter from "./AnimatedCounter"

export default function FinalCTASection() {
  return (
    <section className="relative w-full py-10 lg:py-12 overflow-hidden bg-slate-950 border-t border-slate-800">
      {/* Full-bleed PG Room Background Image */}
      <img
        src={PgRoom}
        alt="Modern PG bedroom interior"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Deep Atmospheric Gradient Overlay */}
      <div className="absolute inset-0 bg-slate-950/75" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-indigo-950/70 to-slate-950/90" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* Social Proof Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md shadow-xs"
          >
            <div className="flex -space-x-2" aria-hidden="true">
              {["PS", "RK", "AM"].map((initials) => (
                <div
                  key={initials}
                  className="h-7 w-7 rounded-full border-2 border-slate-950 bg-indigo-500 text-white text-[9px] font-black flex items-center justify-center shrink-0"
                >
                  {initials}
                </div>
              ))}
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-200 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Join <AnimatedCounter to={500} suffix="+" /> PG Owners
            </span>
          </motion.div>

          {/* Main Headline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.6 }}
            className="space-y-4"
          >
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Ready to reclaim your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                Peace of Mind?
              </span>
            </h2>

            <p className="text-slate-200/90 text-sm sm:text-lg font-medium leading-relaxed max-w-2xl mx-auto">
              Stop fighting spreadsheets. Start building your empire with the most intuitive PG management OS.
            </p>
          </motion.div>

          {/* Action CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ delay: 0.15, duration: 0.55 }}
            className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/manage/mypg/signup"
              className="group relative w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-indigo-950/60 hover:-translate-y-0.5 active:scale-95 cursor-pointer border border-indigo-400/40"
            >
              <span>Register Now</span>
              <Rocket
                size={16}
                className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"
              />
            </Link>

            <Link
              to="/manage/mypg/signin"
              className="w-full sm:w-auto flex items-center justify-center px-8 py-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-widest border border-white/25 transition-all backdrop-blur-md active:scale-95 cursor-pointer"
            >
              Sign In
            </Link>
          </motion.div>

          {/* 4 Glassmorphic Proof Cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="pt-10 border-t border-white/15 grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            <ProofCard
              label="Uptime"
              value={<AnimatedCounter to={99.9} decimals={1} suffix="%" />}
              icon={<Globe className="text-indigo-300" size={18} />}
            />
            <ProofCard
              label="Security"
              value={<AnimatedCounter to={256} prefix="AES-" />}
              icon={<ShieldCheck className="text-emerald-300" size={18} />}
            />
            <ProofCard
              label="Setup Time"
              value={<AnimatedCounter to={5} prefix="< " suffix="m" />}
              icon={<Zap className="text-amber-300" size={18} />}
            />
            <ProofCard
              label="Support"
              value={<><AnimatedCounter to={24} />/7</>}
              icon={<Sparkles className="text-purple-300" size={18} />}
            />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function ProofCard({ label, value, icon }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="p-4 sm:p-5 rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-md flex flex-col items-center justify-center text-center gap-1.5 hover:bg-white/[0.14] hover:border-indigo-300/40 transition-all shadow-lg"
    >
      <div className="flex items-center gap-2 text-white font-black text-sm sm:text-base tracking-tight">
        {icon}
        <span>{value}</span>
      </div>
      <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{label}</span>
    </motion.div>
  )
}
