import React from "react";
import {
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  Layers,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";

export function AuthHeroIllustration() {
  return (
    <div className="auth-fade-up auth-delay-2 relative mt-6 w-full select-none xl:mt-8">
      {/* Main Layered Architectural Stage */}
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-white/[0.04] to-indigo-500/[0.06] p-4 shadow-[0_24px_64px_rgba(2,6,23,0.55)] backdrop-blur-2xl xl:p-5">
        {/* Subtle Glass Shimmer Sweep */}
        <div className="auth-shimmer pointer-events-none absolute inset-0" />

        {/* Animated SVG Vector Ecosystem Backdrop & Data Conduits */}
        <svg
          aria-hidden="true"
          viewBox="0 0 640 310"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="auth-conduit-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#818CF8" stopOpacity="0.35" />
            </linearGradient>
            <linearGradient id="auth-conduit-violet" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#34D399" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.25" />
            </linearGradient>
            <radialGradient id="auth-hub-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
              <stop offset="60%" stopColor="#6366F1" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#060A1B" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle Isometric Dot Matrix */}
          <circle cx="320" cy="155" r="135" fill="url(#auth-hub-glow)" />

          {/* Base Conduit Tracks */}
          <path
            d="M 152 88 C 225 88, 255 152, 320 155"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="1.5"
          />
          <path
            d="M 164 226 C 235 226, 260 164, 320 155"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="1.5"
          />
          <path
            d="M 320 155 C 392 155, 420 96, 488 96"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="1.5"
          />
          <path
            d="M 320 155 C 392 155, 420 222, 488 222"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="1.5"
          />

          {/* Animated Traveling Data Packets */}
          <path
            d="M 152 88 C 225 88, 255 152, 320 155"
            stroke="url(#auth-conduit-cyan)"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="auth-flow-line"
          />
          <path
            d="M 164 226 C 235 226, 260 164, 320 155"
            stroke="url(#auth-conduit-violet)"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="auth-flow-line-reverse"
          />
          <path
            d="M 320 155 C 392 155, 420 96, 488 96"
            stroke="url(#auth-conduit-cyan)"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="auth-flow-line"
          />
          <path
            d="M 320 155 C 392 155, 420 222, 488 222"
            stroke="url(#auth-conduit-violet)"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="auth-flow-line-reverse"
          />

          {/* Central Hub Concentric Rings */}
          <g className="auth-orbit-slow" style={{ transformOrigin: "320px 155px" }}>
            <circle
              cx="320"
              cy="155"
              r="52"
              stroke="rgba(56, 189, 248, 0.35)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <circle cx="320" cy="103" r="3.5" fill="#38BDF8" />
            <circle cx="320" cy="207" r="3" fill="#A78BFA" />
          </g>
          <g className="auth-orbit-reverse" style={{ transformOrigin: "320px 155px" }}>
            <circle
              cx="320"
              cy="155"
              r="72"
              stroke="rgba(167, 139, 250, 0.22)"
              strokeWidth="1"
              strokeDasharray="8 10"
            />
            <circle cx="392" cy="155" r="3" fill="#34D399" />
          </g>

          {/* Subtle Decorative Stars */}
          <circle cx="56" cy="36" r="1.5" fill="#38BDF8" fillOpacity="0.65" className="auth-twinkle" />
          <circle cx="585" cy="48" r="2" fill="#A78BFA" fillOpacity="0.7" className="auth-twinkle-delay" />
          <circle cx="554" cy="272" r="1.5" fill="#34D399" fillOpacity="0.65" className="auth-twinkle" />
          <circle cx="88" cy="278" r="1.8" fill="#60A5FA" fillOpacity="0.6" className="auth-twinkle-delay" />
        </svg>

        {/* Interactive Foreground Illustration Grid */}
        <div className="relative z-10 grid grid-cols-12 items-center gap-3">
          {/* Left Column: People & Org + Live Attendance Pulse */}
          <div className="col-span-5 flex flex-col gap-3">
            {/* Illustrated People & Hierarchy Card */}
            <div className="auth-float-slow rounded-2xl border border-white/15 bg-[#0B122E]/85 p-3 shadow-lg backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/30">
                    <Users className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[11px] font-bold text-white">Workforce Graph</span>
                </div>
                <span className="rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                  Live
                </span>
              </div>

              {/* Stylized SVG Avatar Cluster & Org Connection */}
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="flex -space-x-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0B122E] bg-gradient-to-br from-cyan-400 to-blue-600 text-[10px] font-extrabold text-white">
                    HR
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0B122E] bg-gradient-to-br from-violet-400 to-indigo-600 text-[10px] font-extrabold text-white">
                    TL
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0B122E] bg-gradient-to-br from-emerald-400 to-teal-600 text-[10px] font-extrabold text-white">
                    EM
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-cyan-200">Multi-Tenant</p>
                  <p className="text-[9px] text-slate-400">Role-scoped sync</p>
                </div>
              </div>
            </div>

            {/* Illustrated Timesheets & Activity Chart Card */}
            <div className="auth-float-alt rounded-2xl border border-white/15 bg-[#0B122E]/85 p-3 shadow-lg backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-400/20 text-indigo-300 ring-1 ring-indigo-400/30">
                    <Clock3 className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[11px] font-bold text-white">Timesheets &amp; Shift</span>
                </div>
                <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />
              </div>

              {/* Animated Equalizer Bars */}
              <div className="mt-2.5 flex items-end justify-between gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                <div className="flex h-8 items-end gap-1.5">
                  <span className="auth-bar-1 w-2 rounded-full bg-gradient-to-t from-blue-500 to-cyan-300" />
                  <span className="auth-bar-2 w-2 rounded-full bg-gradient-to-t from-indigo-500 to-blue-300" />
                  <span className="auth-bar-3 w-2 rounded-full bg-gradient-to-t from-violet-500 to-cyan-300" />
                  <span className="auth-bar-4 w-2 rounded-full bg-gradient-to-t from-emerald-500 to-teal-300" />
                  <span className="auth-bar-2 w-2 rounded-full bg-gradient-to-t from-cyan-500 to-sky-300" />
                </div>
                <div className="text-right">
                  <p className="text-xs font-extrabold text-white">98.4%</p>
                  <p className="text-[9px] font-medium text-emerald-300">On-time logs</p>
                </div>
              </div>
            </div>
          </div>

          {/* Center Core Emblem: Glowing HRMS Control Hub */}
          <div className="col-span-2 flex flex-col items-center justify-center py-4">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <span className="auth-beacon-ring absolute inset-0 rounded-2xl border border-cyan-300/60" />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/30 bg-gradient-to-br from-cyan-400/30 via-indigo-500/40 to-violet-600/40 shadow-[0_0_32px_rgba(56,189,248,0.45)] backdrop-blur-xl">
                <Layers className="h-6 w-6 text-white" />
              </div>
            </div>
            <span className="mt-2 rounded-full border border-white/15 bg-white/[0.08] px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-cyan-200 backdrop-blur-md">
              Core
            </span>
          </div>

          {/* Right Column: Governance & Security Illustrations */}
          <div className="col-span-5 flex flex-col gap-3">
            {/* Tenant Hub Card */}
            <div className="auth-float-alt rounded-2xl border border-white/15 bg-[#0B122E]/85 p-3 shadow-lg backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-400/20 text-violet-200 ring-1 ring-violet-400/30">
                    <Building2 className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[11px] font-bold text-white">Tenant Control</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200 ring-1 ring-cyan-400/30">
                  Isolated
                </span>
              </div>

              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center justify-between rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[10px]">
                  <span className="text-slate-200">Permission Matrix</span>
                  <span className="font-bold text-violet-300">Synced</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[10px]">
                  <span className="flex items-center gap-1 text-slate-200">
                    <CalendarCheck2 className="h-3 w-3 text-emerald-300" />
                    Payroll Cycles
                  </span>
                  <span className="font-bold text-emerald-300">Ready</span>
                </div>
              </div>
            </div>

            {/* Security & Compliance Shield Card */}
            <div className="auth-float-slow rounded-2xl border border-white/15 bg-gradient-to-br from-[#0E173A]/90 to-[#1A1446]/90 p-3 shadow-lg backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/30">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-white">Zero-Trust Access</p>
                  <p className="truncate text-[10px] text-slate-300/75">Role &amp; tenant verified</p>
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[10px]">
                <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  Encrypted JWT
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-cyan-200">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  Audit Trail
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
