import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, LogOut, X } from 'lucide-react'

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
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={loading ? undefined : onCancel}
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            className="relative z-10 w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200/80"
          >
            {/* Top Gradient Header Strip */}
            <div className="relative px-6 pt-6 pb-5 bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white text-center overflow-hidden">
              <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10 blur-xl pointer-events-none" />
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                aria-label="Close modal"
                className="absolute right-4 top-4 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
              >
                <X size={16} />
              </button>

              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white shadow-sm">
                {isLogout ? <LogOut size={26} /> : <AlertCircle size={26} />}
              </div>

              <h2 className="text-lg font-black uppercase tracking-tight text-white">
                {title}
              </h2>
            </div>

            {/* Body & Actions */}
            <div className="p-6 text-center">
              <p className="text-slate-600 text-sm leading-relaxed font-medium">
                {message}
              </p>

              <div className="mt-6 flex w-full gap-3">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={loading}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-[11px] font-black uppercase tracking-wider text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  {cancelText}
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={loading}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-[11px] font-black uppercase tracking-wider text-white transition-all active:scale-[0.98] disabled:opacity-50 shadow-md cursor-pointer ${
                    isDanger
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-100'
                      : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'
                  }`}
                >
                  {loading ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <>
                      {isLogout && <LogOut size={14} />}
                      {confirmText}
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
