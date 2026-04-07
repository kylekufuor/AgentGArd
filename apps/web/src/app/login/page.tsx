"use client";

import { useState } from "react";
import Link from "next/link";
import { showToast, ToastContainer } from "@/components/Toast";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Stub: set session cookie for dashboard access
    document.cookie = `ag_session=${encodeURIComponent(email)}; path=/; max-age=86400`;
    document.cookie = `ag_user_id=stub_user; path=/; max-age=86400`;
    showToast("Auth coming in next step", "success");
    setTimeout(() => {
      window.location.href = "/dashboard";
    }, 1000);
  };

  return (
    <main className="min-h-screen bg-[#fafaf8] flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/" className="text-xl font-bold text-[#111]">
            AgentGard
          </Link>
          <p className="mt-2 text-sm text-[#6b7280]">Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#e5e5e3] p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e5e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#F6821F]/20 focus:border-[#F6821F]"
              placeholder="you@company.com"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e5e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#F6821F]/20 focus:border-[#F6821F]"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#111] text-white text-sm font-medium hover:bg-[#333] transition-colors"
          >
            Sign in
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-[#6b7280]">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="text-[#F6821F] hover:underline">
            Sign up
          </Link>
        </p>
      </div>
      <ToastContainer />
    </main>
  );
}
