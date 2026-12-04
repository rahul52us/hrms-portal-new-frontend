"use client";

import { ArrowLeft, CheckCircle2, KeyRound, MailCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthLayout } from "../../../components/auth/AuthLayout";

export default function RegisterPage() {
  const router = useRouter();

  return (
    <AuthLayout
      title="Invite required"
      subtitle="HRMS accounts are provisioned by your platform superadmin or company administrator."
      showShowcase
    >
      <div className="w-full">
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-5 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <MailCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Account Access
              </p>
              <h3 className="mt-1 text-base font-extrabold tracking-tight text-slate-900">
                Registration is managed by your admin
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Use the invite link sent to your work email or sign in directly if your workspace credentials are ready.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-200/80 pt-4 text-xs font-medium text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Role-scoped access assigned per organization</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Contact your company HR admin if you need an invite</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.push("/login")}
          className="group mt-5 flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-5 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(79,70,229,0.55)] transition-all hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 hover:shadow-[0_16px_32px_-8px_rgba(79,70,229,0.65)] active:scale-[0.99]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
          <span>Go to Login</span>
        </button>

        <div className="mt-7 space-y-3 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Already have an account?</span>
            <Link
              href="/forgot-password"
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 transition hover:text-indigo-700 hover:underline"
            >
              <KeyRound className="h-3 w-3" />
              <span>Reset your password</span>
            </Link>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
            <span>Protected by role-based workspace authentication</span>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
