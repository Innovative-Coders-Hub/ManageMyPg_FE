import React from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Lock,
  Building2,
  CreditCard,
  IndianRupee,
  FileText,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { useAppScope } from '../context/AppScopeContext'
import { usePgReadiness } from '../context/PgReadinessContext'

const inr = (v) =>
  `₹${Number(v || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

/**
 * Blocks operational owner pages from mounting (preventing any backend requests)
 * until the target/active PG passes all 4 mandatory setup gates:
 *   1. Admin Approval
 *   2. Active Subscription (when assigned; legacy pre-V32 PGs pass automatically)
 *   3. Room Rates Configured
 *   4. Terms & Conditions Uploaded
 */
export default function RequirePgReady({ children, scope = 'active' }) {
  const params = useParams()
  const { activePgId, setActivePgId, activePgDetailId } = useAppScope()
  const { pgs, readyPgs, loaded, loading, refreshReadiness, getPgReadiness } = usePgReadiness()

  // Wait for initial readiness check BEFORE mounting the operational page so zero BE calls fire prematurely.
  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#eef2f6] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-6 py-5 flex items-center gap-3 text-sm text-slate-600">
          <RefreshCw size={16} className="animate-spin text-indigo-600" />
          <span>Checking property setup status…</span>
        </div>
      </div>
    )
  }

  // No PGs created yet
  if (pgs.length === 0) {
    return (
      <div className="min-h-screen bg-[#eef2f6] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#0f172a] px-6 py-5 text-white">
            <h1 className="text-lg font-semibold">No Property Added Yet</h1>
            <p className="text-xs text-slate-300 mt-1">
              Create your first PG and complete onboarding before using management tools.
            </p>
          </div>
          <div className="p-6 flex items-center justify-between gap-3">
            <Link
              to="/my-pgs"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              Go to My PGs <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Determine which PG this route operates on
  let targetId = ''
  if (scope === 'detail') {
    targetId = params.id || params.pgId || activePgDetailId || activePgId
  } else {
    targetId = activePgId
  }

  let info = getPgReadiness(targetId)
  if (!info) {
    // If selected/target ID is missing or stale, prefer a ready PG; otherwise show the first PG's checklist.
    info = readyPgs[0] || getPgReadiness(pgs[0].id)
  }

  // All mandatory gates satisfied — mount the operational page normally.
  if (info && info.ready) {
    return children
  }

  const steps = [
    {
      key: 'approval',
      title: 'Admin Approval',
      done: info.isApproved,
      icon: Building2,
      detail: info.isApproved
        ? 'Your property has been verified and approved.'
        : 'Waiting for administrator review and approval before setup can continue.',
      action: null,
    },
    {
      key: 'subscription',
      title: 'Subscription Payment',
      done: info.subActive,
      locked: !info.isApproved,
      icon: CreditCard,
      detail: info.subActive
        ? info.subAssigned
          ? 'Your subscription is active.'
          : 'No subscription payment required for this property.'
        : `Status: ${(info.subStatus || 'PENDING_PAYMENT').replace('_', ' ')}${
            info.subAmount != null ? ` · ${inr(info.subAmount)} incl. GST` : ''
          }.`,
      action: info.isApproved && !info.subActive ? { label: 'Pay Now', to: '/subscriptions' } : null,
    },
    {
      key: 'rates',
      title: 'Room Rates Configuration',
      done: info.hasRates,
      locked: !info.isApproved,
      icon: IndianRupee,
      detail: info.hasRates
        ? 'Sharing & room pricing configured.'
        : 'Configure monthly or daily room rates on My PGs.',
      action: info.isApproved && !info.hasRates ? { label: 'Set Rates', to: '/my-pgs' } : null,
    },
    {
      key: 'terms',
      title: 'Terms & Conditions Document',
      done: info.hasTerms,
      locked: !info.isApproved,
      icon: FileText,
      detail: info.hasTerms
        ? 'Property Terms & Conditions PDF uploaded.'
        : 'Upload your property Terms & Conditions PDF on My PGs.',
      action: info.isApproved && !info.hasTerms ? { label: 'Upload T&C', to: '/my-pgs' } : null,
    },
  ]

  const completedCount = steps.filter((s) => s.done).length

  return (
    <div className="min-h-screen bg-[#eef2f6] py-5 sm:py-10 px-3 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-4 sm:space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Solid Navy Header */}
          <div className="bg-[#0f172a] px-4 py-4 sm:px-6 sm:py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 border border-slate-700 text-amber-300 shrink-0">
                <Lock size={18} />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-semibold leading-snug tracking-tight">
                  Complete Setup to Operate {info.pgName}
                </h1>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {completedCount} of 4 mandatory steps completed. Operational pages stay paused until all steps are done.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshReadiness}
              disabled={loading}
              className="w-full sm:w-auto min-h-[38px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50 cursor-pointer shrink-0 transition-colors"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Recheck
            </button>
          </div>

          {/* 4-Step Checklist */}
          <ul className="divide-y divide-slate-200">
            {steps.map((step, idx) => {
              const Icon = step.icon
              return (
                <li
                  key={step.key}
                  className={`px-4 py-4 sm:px-6 flex items-start sm:items-center gap-3 sm:gap-3.5 ${
                    step.done ? 'bg-white' : step.locked ? 'bg-slate-50/70' : 'bg-amber-50/30'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border shrink-0 ${
                      step.done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                        : step.locked
                          ? 'bg-slate-100 border-slate-200 text-slate-400'
                          : 'bg-amber-50 border-amber-200 text-amber-600'
                    }`}
                  >
                    {step.done ? <CheckCircle2 size={17} /> : step.locked ? <Clock size={17} /> : <Icon size={17} />}
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-col items-start sm:flex-row sm:items-center gap-1.5 sm:gap-2">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {idx + 1}. {step.title}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset shrink-0 whitespace-nowrap ${
                            step.done
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                              : step.locked
                                ? 'bg-slate-100 text-slate-500 ring-slate-400/20'
                                : 'bg-amber-50 text-amber-800 ring-amber-600/20'
                          }`}
                        >
                          {step.done ? 'Completed' : step.locked ? 'Waiting' : 'Action Required'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{step.detail}</p>
                    </div>

                    {step.action && (
                      <Link
                        to={step.action.to}
                        className="w-full sm:w-auto min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors shrink-0 whitespace-nowrap"
                      >
                        {step.action.label} <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 sm:px-6 py-3.5">
            <Link
              to="/my-pgs"
              className="text-xs font-medium text-slate-700 hover:text-indigo-700"
            >
              ← Back to My PGs
            </Link>
            <Link
              to="/home"
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>

        {/* Multi-PG quick switcher if owner has other active/ready properties */}
        {readyPgs.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-700 mb-3">
              Switch to an active property instead
            </p>
            <div className="flex flex-wrap gap-2">
              {readyPgs.map((rp) => (
                <button
                  key={rp.pgId}
                  type="button"
                  onClick={() => setActivePgId(rp.pgId)}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  {rp.pgName}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
