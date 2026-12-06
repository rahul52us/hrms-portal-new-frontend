import React from "react";
import { Building2, Clock3, ShieldCheck } from "lucide-react";

const PILLARS = [
  {
    icon: Building2,
    title: "Multi-Tenant",
    subtitle: "Isolated orgs",
    accent: "text-cyan-300 bg-cyan-400/15 ring-cyan-400/25",
  },
  {
    icon: Clock3,
    title: "Unified Ops",
    subtitle: "Time & payroll",
    accent: "text-indigo-300 bg-indigo-400/15 ring-indigo-400/25",
  },
  {
    icon: ShieldCheck,
    title: "Zero-Trust",
    subtitle: "Scoped access",
    accent: "text-emerald-300 bg-emerald-400/15 ring-emerald-400/25",
  },
];

export function AuthHeroIllustration() {
  return (
    <div className="auth-fade-up auth-delay-2 auth-hero-showcase mt-4 w-full select-none xl:mt-6">
      {/* Single Flat-Layered Showcase Surface */}
      <div className="auth-hero-card relative overflow-hidden rounded-2xl border border-white/15 bg-white/[0.05] p-4 shadow-[0_24px_60px_rgba(2,6,23,0.42)] backdrop-blur-xl xl:p-5">
        <div className="auth-shimmer pointer-events-none absolute inset-0" />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="text-left">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300/90">
              Platform Architecture
            </p>
            <p className="mt-0.5 text-sm font-bold tracking-tight text-white">
              Connected Workforce Lifecycle
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            Live Sync
          </span>
        </div>

        {/* Minimalist Animated Vector Pipeline (No Nested Box) */}
        <div className="auth-hero-pipeline relative z-10 mt-2.5 border-y border-white/10 py-2 xl:mt-3 xl:py-3">
          <svg
            aria-hidden="true"
            viewBox="0 0 540 108"
            fill="none"
            className="auth-hero-svg h-[84px] w-full xl:h-[100px]"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient id="hero-track-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#818CF8" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#34D399" stopOpacity="0.35" />
              </linearGradient>
              <linearGradient id="hero-node-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#0B1120" />
              </linearGradient>
              <linearGradient id="hero-wave-area" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Subtle Ambient Flow Wave */}
            <path
              d="M 10 88 C 110 60, 175 90, 270 56 C 365 24, 445 70, 530 40 L 530 104 L 10 104 Z"
              fill="url(#hero-wave-area)"
            />
            <path
              d="M 10 88 C 110 60, 175 90, 270 56 C 365 24, 445 70, 530 40"
              stroke="rgba(56, 189, 248, 0.24)"
              strokeWidth="1.2"
            />

            {/* Connection Track */}
            <line
              x1="62"
              y1="44"
              x2="478"
              y2="44"
              stroke="rgba(148, 163, 184, 0.2)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="62"
              y1="44"
              x2="478"
              y2="44"
              stroke="url(#hero-track-grad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="auth-flow-line"
            />

            {/* Node 1: Workforce */}
            <g className="auth-float-slow">
              <circle cx="62" cy="44" r="20" fill="url(#hero-node-fill)" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="1.5" />
              <circle cx="62" cy="40" r="4.2" stroke="#38BDF8" strokeWidth="1.6" />
              <path d="M 54 51.5 C 55.5 47.2, 68.5 47.2, 70 51.5" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
              <text x="62" y="84" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontWeight="600">
                Workforce
              </text>
            </g>

            {/* Node 2: Timesheets */}
            <g className="auth-float-alt">
              <circle cx="200" cy="44" r="20" fill="url(#hero-node-fill)" stroke="#818CF8" strokeOpacity="0.65" strokeWidth="1.5" />
              <circle cx="200" cy="44" r="7.5" stroke="#A5B4FC" strokeWidth="1.6" />
              <path d="M 200 39.5 V 44 L 203.2 46" stroke="#A5B4FC" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              <text x="200" y="84" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontWeight="600">
                Timesheets
              </text>
            </g>

            {/* Node 3: Governance (Pulsing Beacon) */}
            <g>
              <circle cx="340" cy="44" r="23" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1" className="auth-beacon-ring" style={{ transformOrigin: "340px 44px" }} />
              <circle cx="340" cy="44" r="21" fill="url(#hero-node-fill)" stroke="#A78BFA" strokeOpacity="0.85" strokeWidth="1.75" />
              <path d="M 340 34.5 L 348.5 38.8 L 340 43 L 331.5 38.8 Z" stroke="#E0E7FF" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M 331.5 44 L 340 48.2 L 348.5 44" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 331.5 49 L 340 53.2 L 348.5 49" stroke="#A78BFA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="340" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="700">
                Governance
              </text>
            </g>

            {/* Node 4: Payroll */}
            <g className="auth-float-slow">
              <circle cx="478" cy="44" r="20" fill="url(#hero-node-fill)" stroke="#34D399" strokeOpacity="0.65" strokeWidth="1.5" />
              <path d="M 478 35 L 485 38.2 V 43.5 C 485 48 482 51.4 478 53 C 474 51.4 471 48 471 43.5 V 38.2 Z" stroke="#34D399" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M 475 44 L 477.1 46.2 L 481.2 41.6" stroke="#34D399" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              <text x="478" y="84" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontWeight="600">
                Payroll
              </text>
            </g>
          </svg>
        </div>

        {/* Clean Horizontal 3-Column Feature Row — Strictly Left-Aligned */}
        <div className="auth-hero-pillars relative z-10 mt-2.5 grid grid-cols-3 gap-3 xl:mt-3.5 xl:gap-3.5">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-2.5 text-left min-w-0">
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ${item.accent}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{item.title}</p>
                  <p className="truncate text-[11px] text-slate-300/75">{item.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
