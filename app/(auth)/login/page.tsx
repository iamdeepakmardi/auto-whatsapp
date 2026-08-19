// app/(auth)/login/page.tsx
"use client";

import React, { useState, Suspense, useEffect } from "react";
import { signIn, useSession, getSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const { data: session, status } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    searchParams.get("error") || null,
  );
  const [loading, setLoading] = useState(false);

  // Auto-redirect if already authenticated
  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      if (callbackUrl && callbackUrl !== "/") {
        window.location.replace(callbackUrl);
      } else if (session.user.role === "SUPER_ADMIN") {
        window.location.replace("/admin");
      } else if (session.user.clientSlug) {
        window.location.replace(`/dashboard/${session.user.clientSlug}`);
      }
    }
  }, [status, session, callbackUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError(res.error);
        setLoading(false);
      } else {
        const currentSession = await getSession();
        if (callbackUrl && callbackUrl !== "/") {
          window.location.replace(callbackUrl);
        } else if (currentSession?.user) {
          if (currentSession.user.role === "SUPER_ADMIN") {
            window.location.replace("/admin");
          } else if (currentSession.user.clientSlug) {
            window.location.replace(
              `/dashboard/${currentSession.user.clientSlug}`,
            );
          } else {
            window.location.replace("/");
          }
        } else {
          window.location.replace("/");
        }
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 py-8 px-6 shadow-xl sm:rounded-xl sm:px-10">
      {error && (
        <div className="mb-4 bg-red-950/20 border border-red-900/30 text-red-400 p-2.5 rounded-lg text-xs text-center font-medium">
          {error === "CredentialsSignin" ? "Invalid email or password" : error}
        </div>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
          >
            Email address
          </label>
          <div className="mt-1.5">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="appearance-none block w-full px-3 py-2 border border-zinc-800 rounded-lg bg-zinc-950 placeholder-zinc-600 text-white text-xs focus:outline-none focus:border-zinc-500 transition-colors"
              placeholder="broker@acmerealty.com"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
          >
            Password
          </label>
          <div className="mt-1.5">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="appearance-none block w-full px-3 py-2 border border-zinc-800 rounded-lg bg-zinc-950 placeholder-zinc-600 text-white text-xs focus:outline-none focus:border-zinc-500 transition-colors"
              placeholder="••••••••"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg text-xs font-semibold text-zinc-950 bg-zinc-100 hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </div>
      </form>

      <div className="mt-6 text-center text-[10px] text-zinc-500 font-medium">
        Secure multi-tenant workspace login
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex-1 flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-zinc-950 relative min-h-screen">
      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10 text-center">
        <div className="h-8 w-8 bg-zinc-100 rounded-lg flex items-center justify-center font-bold text-sm text-zinc-950 mx-auto mb-4">
          AW
        </div>
        <h2 className="text-xl font-bold text-white tracking-tight">
          Sign in to your account
        </h2>
        <p className="mt-1 text-xs text-zinc-500">
          WhatsApp Multi-Tenant Lead SaaS Console
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <Suspense
          fallback={
            <div className="bg-zinc-900 border border-zinc-800 py-20 px-4 shadow-xl sm:rounded-xl sm:px-10 flex justify-center items-center">
              <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-zinc-500" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
