import React, { useId } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, AlertTriangle, Loader2, LogOut, X } from 'lucide-react'

export default function ConfirmModal({
  open,
  title = 'Confirm action',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  loading = false,
  variant = 'default', // 'default' | 'logout' | 'danger'
  onConfirm,
  onCancel,
}) {
  const titleId = useId()
  const descId = useId()

  React.useEffect(() => {
    if (!open) return

    const esc = (e) => {
      if (e.key === 'Escape' && !loading) onCancel()
    }

    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, loading, onCancel])

  const isLogout = variant === 'logout'
  const isDanger = variant === 'danger' || isLogout

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={loading ? undefined : onCancel}
          />

          {/* Modal Card */}
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={message ? descId : undefined}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', damping: 28, stiffness: 360 }}
            className="relative z-10 w-full max-w-[380px] overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)]"
          >
            {/* Subtle top accent bar */}
            <div className={`h-1 w-full ${isDanger ? 'bg-rose-500' : 'bg-[#1d7af2]'}`} />

            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              aria-label="Close modal"
              className="absolute right-3.5 top-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <X size={16} />
            </button>

            {/* Content */}
            <div className="px-6 pt-6 pb-5 text-center">
              <div
                className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ring-8 ${
                  isDanger
                    ? 'bg-rose-50 text-rose-600 ring-rose-50/70'
                    : 'bg-[#eaf3ff] text-[#1d7af2] ring-[#eaf3ff]/70'
                }`}
              >
                {isLogout ? (
                  <LogOut size={21} strokeWidth={2.2} />
                ) : isDanger ? (
                  <AlertTriangle size={21} strokeWidth={2.2} />
                ) : (
                  <AlertCircle size={21} strokeWidth={2.2} />
                )}
              </div>

              <h2 id={titleId} className="text-[17px] font-bold tracking-tight text-slate-900">
                {title}
              </h2>

              {message && (
                <p id={descId} className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
                  {message}
                </p>
              )}
            </div>

            {/* Footer actions */}
            <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="flex-1 min-h-[42px] rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`flex-1 min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-colors active:scale-[0.98] disabled:opacity-50 cursor-pointer ${
                  isDanger
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#1d7af2] hover:bg-[#1565d8]'
                }`}
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    {isLogout && <LogOut size={15} strokeWidth={2.2} />}
                    <span>{confirmText}</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
