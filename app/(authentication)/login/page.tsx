"use client";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { observer } from "mobx-react-lite";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AuthLayout } from "../../../components/auth/AuthLayout";
import { getDefaultAuthenticatedRoute } from "../../config/utils/roleAccess";
import stores from "../../store/stores";

const isAuthRedirectPath = (path: string) => {
  const normalized = path.split("?")[0].replace(/\/+$/, "") || "/";
  return (
    normalized === "/" ||
    normalized === "/login" ||
    normalized === "/register" ||
    normalized === "/forgot-password" ||
    normalized === "/set-password" ||
    normalized.startsWith("/reset-password")
  );
};

const LoginFormContent = observer(() => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, sessionReady } = stores.auth;
  const requestedRedirect = String(searchParams.get("redirect") || "").trim();
  const redirectTarget =
    requestedRedirect.startsWith("/") &&
    !requestedRedirect.startsWith("//") &&
    !isAuthRedirectPath(requestedRedirect)
      ? requestedRedirect
      : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [successText, setSuccessText] = useState("");

  const redirectAfterLogin = (fallbackUser?: any) => {
    const activeUser = stores.auth.user || fallbackUser;
    if (!activeUser) {
      return false;
    }
    router.replace(redirectTarget || getDefaultAuthenticatedRoute(activeUser));
    return true;
  };

  useEffect(() => {
    stores.auth.warmupAuthConnection();
  }, []);

  useEffect(() => {
    if (sessionReady && user) {
      router.replace(redirectTarget || getDefaultAuthenticatedRoute(user));
    }
  }, [redirectTarget, router, sessionReady, user]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setErrorText("Enter your email and password.");
      return;
    }

    setLoading(true);
    setErrorText("");
    setSuccessText("");

    try {
      const response: any = await stores.auth.loginWithPassword({
        username: normalizedEmail,
        password,
      });
      const redirected = redirectAfterLogin(response?.data?.user || response?.data);
      if (redirected) {
        setSuccessText("Signed in successfully.");
      } else {
        setErrorText("Unable to load your workspace profile. Please try again.");
      }
    } catch (error: any) {
      setErrorText(error?.message || error?.error || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  if (sessionReady && user) {
    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#0B1230] px-6 text-white">
        <img
          src="/images/hrms-icon.png"
          alt="HRMS"
          className="h-16 w-16 rounded-2xl shadow-[0_16px_40px_rgba(79,70,229,0.45)]"
        />
        <Loader2 className="mt-4 h-6 w-6 animate-spin text-cyan-300" />
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
          Opening workspace...
        </p>
      </div>
    );
  }

  return (
    <AuthLayout
      title="Sign in to your portal"
      subtitle="Enter your work credentials to continue to your role-scoped HRMS workspace."
      showShowcase
    >
      <div className="w-full">
        {errorText && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/95 px-4 py-3 text-sm font-medium text-red-700 shadow-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span className="leading-snug">{errorText}</span>
          </div>
        )}

        {successText && (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-4 py-3 text-sm font-medium text-emerald-700 shadow-sm"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <span className="leading-snug">{successText}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleLogin} noValidate>
          {/* Email Field */}
          <div>
            <label
              htmlFor="login-email"
              className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Email Address
            </label>
            <div className="flex h-12 items-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 transition-all hover:border-slate-300 focus-within:border-indigo-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/12">
              <div className="flex h-full w-11 shrink-0 items-center justify-center text-slate-400">
                <Mail className="h-[18px] w-[18px]" />
              </div>
              <input
                id="login-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-full w-full min-w-0 border-0 bg-transparent pr-4 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
                placeholder="name@company.com"
                autoComplete="email"
                type="email"
              />
            </div>
          </div>

          {/* Password Field (label separated from Forgot password link for clean accessibility) */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 transition hover:text-indigo-700 hover:underline"
              >
                <KeyRound className="h-3 w-3" />
                <span>Forgot password?</span>
              </Link>
            </div>

            <div className="relative flex h-12 items-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 transition-all hover:border-slate-300 focus-within:border-indigo-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/12">
              <div className="flex h-full w-11 shrink-0 items-center justify-center text-slate-400">
                <Lock className="h-[18px] w-[18px]" />
              </div>
              <input
                id="login-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onKeyUp={(event) => setCapsLockOn(event.getModifierState("CapsLock"))}
                className="h-full w-full min-w-0 border-0 bg-transparent pr-12 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
                placeholder="Enter your password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl border-0 bg-transparent text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-[18px] w-[18px]" />
                ) : (
                  <Eye className="h-[18px] w-[18px]" />
                )}
              </button>
            </div>

            {capsLockOn && (
              <p className="mt-1.5 text-xs font-medium text-amber-600">
                Caps Lock is currently turned on.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group mt-2 flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-5 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(79,70,229,0.55)] transition-all hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 hover:shadow-[0_16px_32px_-8px_rgba(79,70,229,0.65)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 lg:mt-5 lg:space-y-2.5 lg:pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>New to your organization&apos;s HRMS?</span>
            <Link
              href="/register"
              className="font-semibold text-indigo-600 transition hover:text-indigo-700 hover:underline"
            >
              Invite &amp; access guide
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
});

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormContent />
    </Suspense>
  );
}
