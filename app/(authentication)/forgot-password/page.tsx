"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { AuthLayout } from "../../../components/auth/AuthLayout";
import stores from "../../store/stores";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [successText, setSuccessText] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setErrorText("Enter your email address.");
      return;
    }

    setLoading(true);
    setErrorText("");
    setSuccessText("");

    try {
      await stores.auth.forgotPasswordStore({ username: normalizedEmail });
      setSuccessText("If this email exists, a reset link has been sent.");
    } catch (error: any) {
      setErrorText(error?.message || error?.error || "Unable to send reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter your account email. We will send a secure reset link if the account exists."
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

        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <div>
            <label
              htmlFor="forgot-email"
              className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Email Address
            </label>
            <div className="flex h-12 items-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 transition-all hover:border-slate-300 focus-within:border-indigo-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/12">
              <div className="flex h-full w-11 shrink-0 items-center justify-center text-slate-400">
                <Mail className="h-[18px] w-[18px]" />
              </div>
              <input
                id="forgot-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-full w-full min-w-0 border-0 bg-transparent pr-4 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
                placeholder="name@company.com"
                autoComplete="email"
                type="email"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group mt-2 flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-5 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(79,70,229,0.55)] transition-all hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 hover:shadow-[0_16px_32px_-8px_rgba(79,70,229,0.65)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                <span>Sending reset link...</span>
              </>
            ) : (
              <>
                <span>Send Reset Link</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-7 space-y-3 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Remembered your password?</span>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 transition hover:text-indigo-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to login</span>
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
