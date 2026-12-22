"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldCheck, User, Zap } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshAuth, notify } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoLogin(demoRole: "buyer" | "admin") {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Demo login failed.");
        return;
      }
      await refreshAuth();
      notify(`Signed in as Demo ${demoRole.toUpperCase()}`, "volt");
      router.push(demoRole === "admin" ? "/admin" : "/catalog");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      await refreshAuth();
      notify("Welcome to KINETIC // 09", "volt");
      router.push(data.user?.role === "admin" ? "/admin" : "/catalog");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      {/* 1-Click Recruiter Demo Box */}
      <div className="mb-8 border border-[#c8ff00]/40 bg-[#101014] p-5">
        <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#c8ff00]">
          <Zap className="h-4 w-4" />
          1-CLICK PORTFOLIO DEMO ACCESS
        </p>
        <p className="mt-1.5 text-xs text-zinc-400">
          Testing the live app? Sign in instantly without creating an account:
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleDemoLogin("buyer")}
            className="flex items-center justify-center gap-2 border border-white/20 bg-[#16161d] py-2.5 font-mono text-xs font-bold uppercase text-white transition-colors hover:border-[#c8ff00] hover:text-[#c8ff00]"
          >
            <User className="h-3.5 w-3.5" />
            DEMO BUYER
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleDemoLogin("admin")}
            className="flex items-center justify-center gap-2 bg-[#c8ff00] py-2.5 font-mono text-xs font-bold uppercase text-[#08080a] transition-colors hover:bg-[#d8ff4d]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            DEMO ADMIN
          </button>
        </div>
      </div>

      {/* Email / Password Form */}
      <div className="border border-white/15 bg-[#101014] p-6 sm:p-8">
        <div className="mb-6 flex border-b border-white/10">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 pb-3 font-mono text-xs font-bold uppercase tracking-widest ${
              mode === "login"
                ? "border-b-2 border-[#c8ff00] text-[#c8ff00]"
                : "text-zinc-500"
            }`}
          >
            SIGN IN
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 pb-3 font-mono text-xs font-bold uppercase tracking-widest ${
              mode === "register"
                ? "border-b-2 border-[#c8ff00] text-[#c8ff00]"
                : "text-zinc-500"
            }`}
          >
            CREATE ACCOUNT
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase text-zinc-400">
                FULL NAME
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
              />
            </div>
          )}
          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase text-zinc-400">
              EMAIL
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase text-zinc-400">
              PASSWORD
            </label>
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
            />
          </div>

          {error && (
            <p className="border border-[#ff2e4c]/50 bg-[#ff2e4c]/10 p-2.5 font-mono text-xs text-[#ff2e4c]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white py-3.5 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#08080a] hover:bg-[#c8ff00] disabled:opacity-50"
          >
            {loading
              ? "AUTHENTICATING..."
              : mode === "login"
                ? "SIGN IN"
                : "CREATE ACCOUNT"}
          </button>
        </form>
      </div>
    </div>
  );
}
