"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";

export default function RegisterPage() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessName, ownerName, email, password }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      return;
    }

    router.push("/portal/dashboard");
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-canvas">
      <div className="app-card w-full max-w-md p-10">
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="mb-3">
            <Logo />
          </div>
          <p className="text-slate-muted text-sm mt-1">Register your business</p>
        </div>

        {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">
              Business name
            </label>
            <input
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="app-input w-full"
              placeholder="Acme Traders"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">
              Your name
            </label>
            <input
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="app-input w-full"
              placeholder="Jane Doe"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="app-input w-full"
              placeholder="you@business.com"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">
              Password (min 8 characters)
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="app-input w-full"
              placeholder="Choose a strong password"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? "Creating your account…" : "Register business"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-muted mt-6">
          Already have an account?{" "}
          <Link href="/portal/login" className="text-saffron-deep font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
