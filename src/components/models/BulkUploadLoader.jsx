import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileSpreadsheet, ShieldCheck, Database, Sparkles, CheckCircle2 } from 'lucide-react'

const UPLOAD_STEPS = [
  {
    icon: FileSpreadsheet,
    title: 'Reading Excel Workbook',
    subtitle: 'Parsing tenant rows, formulas, and address details...'
  },
  {
    icon: ShieldCheck,
    title: 'Validating Tenant Records',
    subtitle: 'Checking required fields, formats, and duplicate entries...'
  },
  {
    icon: Database,
    title: 'Onboarding Residents',
    subtitle: 'Saving valid tenants and mapping them to your PG...'
  },
  {
    icon: Sparkles,
    title: 'Finalizing Summary',
    subtitle: 'Preparing results and queuing welcome emails...'
  }
]

export default function BulkUploadLoader({ pgName, fileName }) {
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % UPLOAD_STEPS.length)
    }, 2400)
    return () => clearInterval(interval)
  }, [])

  const currentStep = UPLOAD_STEPS[stepIndex]
  const StepIcon = currentStep.icon

  return (
    <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/80 p-8 shadow-inner">
      {/* Ambient animated background orbs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-indigo-200/50 blur-2xl"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-violet-200/50 blur-2xl"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Dual-ring orbital spinner */}
        <div className="relative flex h-24 w-24 items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-full border-[3px] border-indigo-200 border-t-indigo-600 border-r-violet-500"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-2.5 rounded-full border-2 border-dashed border-indigo-300/80"
          />
          <motion.div
            animate={{ scale: [1, 1.07, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={stepIndex}
                initial={{ opacity: 0, scale: 0.75, rotate: -10 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.75, rotate: 10 }}
                transition={{ duration: 0.25 }}
              >
                <StepIcon size={26} />
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Animated step title & subtitle */}
        <div className="mt-5 min-h-[52px] flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={stepIndex}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28 }}
            >
              <h4 className="text-base font-black tracking-tight text-slate-900">
                {currentStep.title}
              </h4>
              <p className="mt-1 text-xs font-medium text-slate-600 max-w-md">
                {currentStep.subtitle}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Shimmering indeterminate progress bar */}
        <div className="mt-5 h-2 w-full max-w-md overflow-hidden rounded-full bg-indigo-100 border border-indigo-200/60">
          <motion.div
            animate={{ x: ['-100%', '220%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600"
          />
        </div>

        {/* Step progress pills */}
        <div className="mt-4 flex items-center gap-2">
          {UPLOAD_STEPS.map((step, idx) => {
            const isActive = idx === stepIndex
            const isDone = idx < stepIndex
            return (
              <div
                key={step.title}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : isDone
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {isDone && <CheckCircle2 size={10} />}
                <span>Step {idx + 1}</span>
              </div>
            )
          })}
        </div>

        {/* File & PG badge */}
        <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-white/90 px-4 py-2 border border-slate-200/80 text-[11px] font-bold text-slate-600 shadow-2xs">
          {fileName && (
            <span className="text-slate-900 font-black truncate max-w-[200px]">{fileName}</span>
          )}
          {fileName && pgName && <span className="text-slate-300">•</span>}
          {pgName && (
            <span>
              PG: <span className="text-indigo-700 font-black">{pgName}</span>
            </span>
          )}
          <span className="text-slate-300">•</span>
          <span className="text-amber-600 font-extrabold">Please wait, do not close</span>
        </div>
      </div>
    </div>
  )
}
