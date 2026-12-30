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
    <main className="min-h-[100dvh] w-full overflow-x-hidden bg-slate-50 text-slate-900 lg:h-[100dvh] lg:overflow-hidden">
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

        {/* Right Form Canvas */}
        <section className="relative flex min-h-[100dvh] flex-col bg-white lg:col-span-6 lg:h-full lg:min-h-0 lg:overflow-y-auto xl:col-span-5">
          {/* Subtle light ambient mesh */}
          <div className="pointer-events-none absolute right-0 top-0 hidden h-80 w-80 rounded-full bg-indigo-100/55 blur-[100px] lg:block" />
          <div className="pointer-events-none absolute bottom-0 left-6 hidden h-64 w-64 rounded-full bg-sky-100/50 blur-[90px] lg:block" />

          {/* Mobile & Tablet Seamless Wave Header Banner */}
          <div
            className="relative overflow-hidden px-5 pb-10 text-white lg:hidden"
            style={{
              paddingTop: "max(env(safe-area-inset-top, 0px), 20px)",
              background:
                "linear-gradient(135deg, #060918 0%, #11183C 58%, #2A216D 100%)",
            }}
          >
            <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-400/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 left-4 h-36 w-36 rounded-full bg-violet-500/25 blur-2xl" />
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-[0_8px_24px_rgba(79,70,229,0.5)] ring-1 ring-white/20">
                  <img
                    src="/images/hrms-icon.png"
                    alt="HRMS logo"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold tracking-tight text-white">
                    {eyebrow}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-200/85">
                    Enterprise Suite
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-blue-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Portal
              </span>
            </div>

            <div className="relative z-10 mt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200/90">
                Human Resource Management
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-200/85">
                Attendance, leave, payroll, and team workflows in one secure workspace.
              </p>
            </div>

            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-6 w-full text-white"
              viewBox="0 0 1440 100"
              preserveAspectRatio="none"
              fill="currentColor"
            >
              <path d="M0,45 C320,105 1100,-15 1440,55 L1440,100 L0,100 Z" />
            </svg>
          </div>

          {/* Centered Form Container */}
          <div
            className="relative z-10 flex flex-1 flex-col justify-center px-5 py-6 sm:px-10 sm:py-8 lg:px-12 xl:px-14"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 24px)" }}
          >
            <div className="mx-auto w-full max-w-[420px]">
              <div className="mb-5 xl:mb-6">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                  <span>Workspace Access</span>
                </div>

                <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-[2rem] sm:leading-tight">
                  {title}
                </h2>

                {subtitle && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {subtitle}
                  </p>
                )}
              </div>

              {children}

              <p className="mt-8 text-center text-[11px] font-medium text-slate-400 lg:hidden">
                HRMS Portal &middot; Secure Enterprise Workspace
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
