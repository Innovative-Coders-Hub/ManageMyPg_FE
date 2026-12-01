import { motion } from "framer-motion"
import { Building2, BedDouble, Sparkles, IndianRupee, FileBarChart2 } from "lucide-react"
import PgExterior from "../assets/pg-exterior.jpg"
import PgRoom from "../assets/pg-room.jpg"
import PgLounge from "../assets/pg-lounge.jpg"
import AnimatedCounter from "./AnimatedCounter"

const showcaseItems = [
  {
    image: PgExterior,
    tag: "Property & Floors",
    title: "Multi-Floor PG Control",
    desc: "Organize every building, floor, and room type in one place. Scale from one hostel to a multi-city PG chain effortlessly.",
    metric: "Floors • Rooms • Capacity",
    icon: <Building2 size={15} />,
  },
  {
    image: PgRoom,
    tag: "Rooms & Beds",
    title: "Bed-Level Live Tracking",
    desc: "Know which beds are available, occupied, or reserved at a glance — across single, twin, and multi-sharing rooms.",
    metric: "AC & Non-AC Inventory",
    icon: <BedDouble size={15} />,
  },
  {
    image: PgLounge,
    tag: "Resident Experience",
    title: "Frictionless Co-Living",
    desc: "From digital KYC onboarding to automated rent receipts and complaint tracking, give tenants a modern living experience.",
    metric: "Digital KYC & Billing",
    icon: <Sparkles size={15} />,
  },
]

export default function PgShowcaseSection() {
  return (
    <section className="relative w-full bg-slate-950 py-10 lg:py-12 border-t border-slate-800/80 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 lg:mb-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[10px] uppercase tracking-[0.25em] text-indigo-200 font-black mb-4"
          >
            Designed for Real PG Spaces
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight"
          >
            Every corner of your PG,{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
              effortlessly organized
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ delay: 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-2xl mx-auto text-slate-300 text-base sm:text-lg font-medium leading-relaxed"
          >
            Whether you run a boutique co-living residence or a student hostel, ManageMyPg adapts to your exact room and bed setup.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-3 gap-7 lg:gap-8">
          {showcaseItems.map((item, index) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.18 }}
              transition={{ delay: index * 0.12, duration: 0.55 }}
              className="group rounded-3xl border border-white/15 bg-white/[0.06] backdrop-blur-md overflow-hidden shadow-2xl hover:bg-white/[0.1] hover:border-indigo-400/40 transition-all duration-300 flex flex-col"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 text-white text-[10px] font-black uppercase tracking-widest shadow-xs">
                  <span className="text-indigo-300">{item.icon}</span>
                  {item.tag}
                </span>
                <span className="absolute bottom-3.5 left-3.5 text-[10px] font-black uppercase tracking-widest text-indigo-200">
                  {item.metric}
                </span>
              </div>

              <div className="p-6 sm:p-7 flex-1 flex flex-col">
                <h3 className="text-lg font-black text-white tracking-tight mb-2.5">
                  {item.title}
                </h3>
                <p className="text-slate-300 font-medium text-xs sm:text-sm leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Dynamic Rent & Portfolio Calculation Strip */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.18 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-md flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
              <IndianRupee size={17} />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Monthly Rent Tracked</p>
              <p className="text-base sm:text-lg font-black text-white">
                <AnimatedCounter to={245000} prefix="₹" suffix="+" />
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-md flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
              <BedDouble size={17} />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Avg. Occupancy Rate</p>
              <p className="text-base sm:text-lg font-black text-white">
                <AnimatedCounter to={94} suffix="%" />
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-md flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-purple-500/20 border border-purple-400/30 text-purple-300 flex items-center justify-center shrink-0">
              <FileBarChart2 size={17} />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Reports Exported</p>
              <p className="text-base sm:text-lg font-black text-white">
                <AnimatedCounter to={1250} suffix="+" />
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-md flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
              <Building2 size={17} />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Beds Managed Live</p>
              <p className="text-base sm:text-lg font-black text-white">
                <AnimatedCounter to={12400} suffix="+" />
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
