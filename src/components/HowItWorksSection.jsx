import { motion } from "framer-motion"
import { ClipboardList, UserPlus, BarChart3, ArrowRight, Sparkles } from "lucide-react"
import PgLounge from "../assets/pg-lounge.jpg"
import AnimatedCounter from "./AnimatedCounter"

const steps = [
  {
    step: "01",
    title: "Onboard your PG",
    desc: "Set up your floors, rooms, and beds in under 5 minutes. Our intuitive builder makes it effortless.",
    badge: "< 5 mins setup",
    icon: <ClipboardList className="w-6 h-6" />,
  },
  {
    step: "02",
    title: "Digital Enrollment",
    desc: "Register tenants, capture KYC documents, and assign beds with a single click. No more paper forms.",
    badge: "1-click KYC",
    icon: <UserPlus className="w-6 h-6" />,
  },
  {
    step: "03",
    title: "Automate & Scale",
    desc: "Track occupancy, manage dues, and monitor vacancies. Watch your business grow with zero stress.",
    badge: "Live autopilot",
    icon: <BarChart3 className="w-6 h-6" />,
  },
]

export default function HowItWorksSection() {
  return (
    <section className="relative w-full py-10 lg:py-12 overflow-hidden bg-slate-950">
      {/* Full-bleed PG Lounge Background Image */}
      <img
        src={PgLounge}
        alt="Modern PG co-living lounge"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Deep Atmospheric Gradient Overlay */}
      <div className="absolute inset-0 bg-slate-950/75" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-indigo-950/70 to-slate-950/90" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[10px] uppercase tracking-[0.25em] text-indigo-200 font-black mb-4"
          >
            <Sparkles size={12} className="text-indigo-300" />
            Simple Process
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.55 }}
            className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight"
          >
            Manage your empire in{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
              3 steps
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ delay: 0.1, duration: 0.55 }}
            className="mt-5 text-slate-200/90 text-base sm:text-lg max-w-xl mx-auto font-medium leading-relaxed"
          >
            We've distilled complex PG operations into a streamlined workflow designed for busy owners.
          </motion.p>
        </div>

        {/* Steps Container */}
        <div className="grid lg:grid-cols-3 gap-7 lg:gap-9 relative">
          {/* Animated Connection Line (Desktop) */}
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
            className="hidden lg:block origin-left absolute top-[4.5rem] left-24 right-24 h-0.5 bg-gradient-to-r from-indigo-400/20 via-indigo-300/60 to-purple-400/20 z-0"
          />

          {steps.map((item, index) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.18 }}
              transition={{ delay: index * 0.15, duration: 0.55 }}
              whileHover={{ y: -6 }}
              className="group relative flex flex-col items-center text-center p-8 rounded-3xl bg-white/[0.08] backdrop-blur-md border border-white/15 shadow-2xl hover:bg-white/[0.13] hover:border-indigo-300/50 transition-all duration-300 z-10"
            >
              {/* Step Icon & Number Badge */}
              <div className="mb-6 relative h-16 w-16 flex items-center justify-center rounded-2xl bg-indigo-500/25 text-indigo-200 border border-indigo-300/30 shadow-lg group-hover:scale-110 group-hover:bg-indigo-500 group-hover:text-white transition-all duration-300">
                <div className="absolute -top-2.5 -right-2.5 h-7 w-7 rounded-full bg-white text-slate-950 text-[10px] font-black flex items-center justify-center shadow-md">
                  {item.step}
                </div>
                {item.icon}
              </div>

              <span className="mb-3 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/25 text-emerald-300 text-[9px] font-black uppercase tracking-widest">
                {item.badge}
              </span>

              <h3 className="text-xl font-black text-white tracking-tight mb-3">
                {item.title}
              </h3>

              <p className="text-slate-200/85 font-medium text-xs sm:text-sm leading-relaxed">
                {item.desc}
              </p>

              {index < 2 && (
                <div className="lg:hidden mt-6 text-indigo-300/70">
                  <ArrowRight className="rotate-90 w-5 h-5" />
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Dynamic Automation Calculation Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.18 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 grid grid-cols-3 gap-2 sm:gap-5 max-w-3xl mx-auto"
        >
          <div className="p-2.5 sm:p-4 rounded-2xl bg-white/[0.07] backdrop-blur-md border border-white/15 text-center min-w-0">
            <p className="text-base sm:text-2xl font-black text-white">
              &lt; <AnimatedCounter to={5} suffix=" min" />
            </p>
            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest text-indigo-200 mt-0.5">PG Setup</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-2xl bg-white/[0.07] backdrop-blur-md border border-white/15 text-center min-w-0">
            <p className="text-base sm:text-2xl font-black text-emerald-300">
              <AnimatedCounter to={3} suffix="x" />
            </p>
            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest text-indigo-200 mt-0.5">Faster Collection</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-2xl bg-white/[0.07] backdrop-blur-md border border-white/15 text-center min-w-0">
            <p className="text-base sm:text-2xl font-black text-sky-300">
              <AnimatedCounter to={100} suffix="%" />
            </p>
            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest text-indigo-200 mt-0.5">Audit-Ready Logs</p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
