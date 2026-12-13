import { TrendingUp } from 'lucide-react'

export default function OwnerRevenueChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-44 flex flex-col items-center justify-center gap-2 text-slate-400">
        <TrendingUp size={28} className="text-slate-300 stroke-[1.5]" />
        <span className="text-[10px] font-black uppercase tracking-widest">No collection history recorded</span>
      </div>
    )
  }

  const values = data.map(value => typeof value === 'number' ? value : 0)
  const max = Math.max(...values, 1000)
  const min = Math.min(...values, 0)
  const range = max - min || 1

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3 sm:gap-4 h-40 px-2 pt-6 pb-2 border-b border-slate-100 relative">
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20 py-2">
          <div className="border-b border-dashed border-slate-300 w-full" />
          <div className="border-b border-dashed border-slate-300 w-full" />
          <div className="border-b border-dashed border-slate-300 w-full" />
        </div>

        {values.map((value, index) => {
          const heightPct = Math.max(8, Math.round(((value - min) / range) * 100))
          return (
            <div key={index} className="flex-1 flex flex-col items-center justify-end group h-full relative z-10">
              <div className="relative w-full flex flex-col items-center justify-end h-full">
                <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-black px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none shadow-lg whitespace-nowrap z-30">
                  ₹{value.toLocaleString()}
                </div>
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full rounded-t-xl bg-gradient-to-t from-indigo-600 to-indigo-500 group-hover:from-indigo-700 group-hover:to-indigo-600 transition-all duration-200 shadow-sm relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
              <div className="text-[10px] font-black text-slate-400 mt-2 uppercase tracking-wider">
                M{index + 1}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
        <span>Historical Collections</span>
        <span className="text-slate-900 flex items-center gap-1 font-extrabold">
          Peak: ₹{max.toLocaleString()}
        </span>
      </div>
    </div>
  )
}
