import React from 'react'
import LogoImg from '../assets/managemypg.png'

export default function PageLoader({
  show = false,
  message = 'Loading workspace',
  fullScreen = true
}) {
  if (!show) return null

  const cleanMessage = (message || 'Loading').replace(/[….]+$/, '')

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={
        fullScreen
          ? 'mmp-loader-overlay fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#f4f7fb]/82 backdrop-blur-md'
          : 'mmp-loader-overlay w-full min-h-[280px] flex flex-col items-center justify-center py-12'
      }
    >
      {/* Top sleek indeterminate route progress bar */}
      {fullScreen && (
        <div className="fixed top-0 left-0 right-0 h-[3px] bg-[#eaf3ff] overflow-hidden z-[121]">
          <div className="mmp-loader-shimmer h-full w-2/5 rounded-full bg-gradient-to-r from-[#1d7af2] via-[#38bdf8] to-[#1d7af2] shadow-[0_0_10px_rgba(29,122,242,0.55)]" />
        </div>
      )}

      {/* Ambient radial glow */}
      <div className="relative flex flex-col items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 h-44 w-44 rounded-full bg-[#1d7af2]/12 blur-3xl"
        />

        {/* Orbital Brand Emblem */}
        <div className="relative flex h-24 w-24 items-center justify-center">
          {/* Expanding pulse halo */}
          <span
            aria-hidden="true"
            className="mmp-loader-ripple absolute inset-1 rounded-full border border-[#1d7af2]/35"
          />

          {/* Outer fast gradient arc */}
          <svg
            aria-hidden="true"
            className="mmp-loader-orbit absolute inset-0 h-24 w-24"
            viewBox="0 0 96 96"
            fill="none"
          >
            <defs>
              <linearGradient id="mmpLoaderArc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1d7af2" />
                <stop offset="55%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#1d7af2" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle
              cx="48"
              cy="48"
              r="43"
              stroke="#dbeafe"
              strokeWidth="2.5"
              opacity="0.55"
            />
            <path
              d="M48 5 A43 43 0 0 1 91 48"
              stroke="url(#mmpLoaderArc)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Inner slow reverse dashed orbit */}
          <svg
            aria-hidden="true"
            className="mmp-loader-orbit-rev absolute inset-2 h-20 w-20"
            viewBox="0 0 80 80"
            fill="none"
          >
            <circle
              cx="40"
              cy="40"
              r="36"
              stroke="#93c5fd"
              strokeWidth="1.5"
              strokeDasharray="6 8"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>

          {/* Floating Logo Medallion */}
          <div className="mmp-loader-float relative flex h-14 w-14 items-center justify-center rounded-full bg-white p-1.5 shadow-[0_10px_28px_rgba(19,37,68,0.14)] ring-1 ring-[#e7edf5]">
            <img
              src={LogoImg}
              alt="ManageMyPG"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
        </div>

        {/* Brand Wordmark */}
        <div className="mt-5 flex items-baseline gap-0.5 select-none">
          <span className="text-lg font-black tracking-tight text-[#0b1220]">Manage</span>
          <span className="text-lg font-black tracking-tight text-[#1d7af2]">MyPG</span>
        </div>

        {/* Slim Shimmer Bar */}
        <div className="mt-3 h-1 w-36 overflow-hidden rounded-full bg-[#e2ecf9]">
          <div className="mmp-loader-shimmer h-full w-2/5 rounded-full bg-gradient-to-r from-[#0b1220] via-[#1d7af2] to-[#38bdf8]" />
        </div>

        {/* Subtle Status Label + Breathing Dots */}
        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748b]">
            {cleanMessage}
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="mmp-loader-dot-1 h-1 w-1 rounded-full bg-[#1d7af2]" />
            <span className="mmp-loader-dot-2 h-1 w-1 rounded-full bg-[#1d7af2]" />
            <span className="mmp-loader-dot-3 h-1 w-1 rounded-full bg-[#1d7af2]" />
          </span>
        </div>
      </div>
    </div>
  )
}
