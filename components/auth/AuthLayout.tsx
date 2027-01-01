import React from "react";
import { Building2, ShieldCheck, Sparkles } from "lucide-react";
import { AuthHeroIllustration } from "./AuthHeroIllustration";
import "./auth.css";

export function AuthLayout({
  children,
  eyebrow = "HRMS Portal",
  title = "Welcome Back",
  subtitle = "Sign in to manage companies, employees, attendance, leave, and payroll operations.",
  showShowcase = true,
}: {
  children: React.ReactNode;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  hideBrand?: boolean;
  showShowcase?: boolean;
}) {
  return (
    <main className="h-[100dvh] max-h-[100dvh] w-full overflow-hidden bg-white text-slate-900">
      <div className="grid min-h-[100dvh] w-full grid-cols-1 lg:h-full lg:grid-cols-12">
        {/* Left Architectural Command Stage (Desktop & Laptop) */}
        <section className="auth-stage-panel relative hidden overflow-hidden bg-[#060A1B] px-10 py-5 text-white lg:col-span-6 lg:flex lg:h-full lg:flex-col lg:justify-between lg:gap-4 xl:col-span-7 xl:px-16 xl:py-8 xl:gap-6">
          {/* Deep cosmic aurora & subtle architectural grid */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 12% 16%, rgba(56, 189, 248, 0.24), transparent 44%), radial-gradient(circle at 82% 78%, rgba(139, 92, 246, 0.34), transparent 50%), radial-gradient(circle at 48% 45%, rgba(37, 99, 235, 0.16), transparent 52%), linear-gradient(145deg, #050816 0%, #0D1436 48%, #1E1759 100%)",
            }}
          />
          <div
            className="auth-grid-bg pointer-events-none absolute inset-0 opacity-60"
            style={{
              maskImage: "radial-gradient(circle at 42% 45%, black 35%, transparent 82%)",
              WebkitMaskImage: "radial-gradient(circle at 42% 45%, black 35%, transparent 82%)",
            }}
          />

          {/* Floating aurora spheres */}
          <div className="auth-aurora-a pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-cyan-400/20 blur-[100px]" />
          <div className="auth-aurora-b pointer-events-none absolute bottom-10 right-16 h-96 w-96 rounded-full bg-violet-500/25 blur-[110px]" />

          {/* Architectural orbital SVG artwork */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-24 h-[520px] w-[520px] text-indigo-300/15 xl:h-[600px] xl:w-[600px]"
            viewBox="0 0 600 600"
            fill="none"
          >
            <g className="auth-orbit-slow">
              <circle cx="300" cy="300" r="240" stroke="currentColor" strokeWidth="1" strokeDasharray="6 10" />
              <circle cx="300" cy="300" r="180" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
              <circle cx="300" cy="60" r="5" fill="#38BDF8" fillOpacity="0.85" />
              <circle cx="480" cy="300" r="4" fill="#A78BFA" fillOpacity="0.85" />
            </g>
            <g className="auth-orbit-reverse">
              <circle cx="300" cy="300" r="135" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 8" strokeOpacity="0.55" />
              <circle cx="300" cy="165" r="3.5" fill="#34D399" fillOpacity="0.85" />
            </g>
            <circle cx="300" cy="300" r="90" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.35" />
          </svg>

          {/* Silk wave divider blending seamlessly into right light surface */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 h-full w-14 text-white xl:w-20"
            viewBox="0 0 100 900"
            preserveAspectRatio="none"
            fill="currentColor"
          >
            <path d="M100,0 L100,900 L38,900 C88,680 12,480 50,260 C68,145 78,60 46,0 Z" />
          </svg>

          {/* Top Brand Header */}
          <div className="relative z-10 flex w-full max-w-[540px] items-center justify-between gap-4 pr-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-[0_0_28px_rgba(99,102,241,0.45)]">
                <img
                  src="/images/hrms-icon.png"
                  alt="HRMS logo"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="leading-none">
                <span className="block text-base font-extrabold tracking-tight text-white">
                  {eyebrow}
                </span>
                <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-200/80">
                  Enterprise Suite
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-xs font-semibold text-blue-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]" />
              <span>Unified Control Plane</span>
            </div>
          </div>

          {/* Center Hero + Clean Left-Aligned Showcase */}
          <div className="relative z-10 my-auto w-full max-w-[540px] pr-4 text-left">
            <p className="auth-fade-up mb-2.5 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-200 xl:mb-3">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>Workforce &amp; Tenant Operations</span>
            </p>

            <h1 className="auth-fade-up auth-delay-1 auth-hero-title text-[1.68rem] font-black leading-[1.14] tracking-tight text-white xl:text-[2.15rem]">
              Orchestrate HR, companies &amp; governance{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
                with total clarity.
              </span>
            </h1>

            <p className="auth-fade-up auth-delay-1 auth-hero-subtitle mt-2 max-w-[510px] text-[13px] leading-relaxed text-slate-300/90 xl:mt-3 xl:text-[15px]">
              One intelligent portal for multi-company workspaces, granular role permissions, employee directories, and targeted communications.
            </p>

            {showShowcase ? (
              <AuthHeroIllustration />
            ) : (
              <div className="mt-8 grid grid-cols-3 gap-5 border-t border-white/15 pt-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-cyan-300">
                    <Building2 className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      Multi-Tenant
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300/80">
                    Isolated company workspaces and admins.
                  </p>
                </div>

                <div className="space-y-1.5 border-l border-white/10 pl-5">
                  <div className="inline-flex items-center gap-2 text-violet-300">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      Role Access
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300/80">
                    Granular defaults and user overrides.
                  </p>
                </div>

                <div className="space-y-1.5 border-l border-white/10 pl-5">
                  <div className="inline-flex items-center gap-2 text-emerald-300">
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      Live Insights
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300/80">
                    Real-time adoption and tenant health.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Strip */}
          <div className="relative z-10 flex w-full max-w-[620px] flex-wrap items-center gap-3 pr-4 text-[11px] font-medium text-slate-300/75 lg:flex-nowrap">
            <span className="whitespace-nowrap">Role-based access control</span>
            <span className="h-1 w-1 shrink-0 rounded-full bg-slate-400/50" />
            <span className="whitespace-nowrap">Multi-company isolation</span>
            <span className="h-1 w-1 shrink-0 rounded-full bg-slate-400/50" />
            <span className="whitespace-nowrap">Encrypted workspace sessions</span>
          </div>
        </section>

        {/* Right Form Canvas — Pure White, Zero-Scroll Professional Mobile UI */}
        <section
          className="relative flex h-[100dvh] max-h-[100dvh] flex-col justify-between overflow-hidden bg-white px-5 sm:px-8 lg:col-span-6 lg:h-full lg:max-h-none lg:justify-center lg:overflow-y-auto lg:px-0 xl:col-span-5"
          style={{
            paddingTop: "max(env(safe-area-inset-top, 0px), 16px)",
            paddingBottom: "max(env(safe-area-inset-bottom, 0px), 14px)",
          }}
        >
          {/* Crisp top brand accent hairline on mobile/tablet */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-20 h-[3px] bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 lg:hidden" />

          {/* Subtle light ambient mesh (Desktop only) */}
          <div className="pointer-events-none absolute right-0 top-0 hidden h-80 w-80 rounded-full bg-indigo-100/55 blur-[100px] lg:block" />
          <div className="pointer-events-none absolute bottom-0 left-6 hidden h-64 w-64 rounded-full bg-sky-100/50 blur-[90px] lg:block" />

          {/* Mobile & Tablet Minimal Brand Header */}
          <div className="relative z-10 mx-auto flex w-full max-w-[400px] shrink-0 items-center justify-between gap-3 pt-1 lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
                <img
                  src="/images/hrms-icon.png"
                  alt="HRMS logo"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[15px] font-extrabold tracking-tight text-slate-900">
                  {eyebrow}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Enterprise Suite
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Secure
            </span>
          </div>

          {/* Mobile & Tablet Seamless Hero Illustration */}
          <div className="relative z-10 mx-auto mt-1 flex w-full max-w-[360px] shrink-0 items-center justify-center sm:max-w-[400px] lg:hidden">
            <img
              src="/images/mobile-login-hero.jpg"
              alt="HRMS connected workforce illustration"
              className="h-[138px] w-auto max-w-full object-contain mix-blend-multiply sm:h-[172px]"
            />
          </div>

          {/* Center Form Block */}
          <div className="relative z-10 mx-auto my-auto w-full max-w-[400px] shrink-0 lg:max-w-[420px] lg:py-8">
            <div className="mb-3.5 lg:mb-6">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700 lg:mb-3 lg:px-3 lg:py-1 lg:text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                <span>Workspace Access</span>
              </div>

              <h2 className="text-[22px] font-black leading-[1.15] tracking-tight text-slate-900 sm:text-[26px] lg:text-[2rem]">
                {title}
              </h2>

              {subtitle && (
                <p className="mt-1 text-[12.5px] leading-snug text-slate-500 lg:mt-2 lg:text-sm lg:leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {children}
          </div>

          {/* Mobile & Tablet Clean Minimal Footer */}
          <div className="relative z-10 mx-auto w-full max-w-[400px] shrink-0 border-t border-slate-100 pt-3 lg:hidden">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="text-[11px] font-semibold text-slate-500">Encrypted</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 border-x border-slate-100">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span className="text-[11px] font-semibold text-slate-500">Role-Based</span>
              </div>
              <div className="flex items-center justify-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                <span className="text-[11px] font-semibold text-slate-500">All Roles</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
