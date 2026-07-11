"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/Logo";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: "🗂️" },
  { href: "/dashboard/tenants", label: "Tenant Shards", icon: "🏢" },
  { href: "/dashboard/orders", label: "Global Orders", icon: "📦" },
  { href: "/dashboard/parties", label: "Parties & Ledger", icon: "👥" },
];

export default function TopBar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-black/[0.06]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/dashboard">
          <Logo compact />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link !py-2 ${active ? "nav-link-active" : ""}`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 hover:bg-black/[0.03] transition"
          >
            <div className="w-8 h-8 rounded-full bg-saffron-soft flex items-center justify-center text-base">
              👑
            </div>
            <span className="hidden sm:block text-sm font-semibold">{adminName}</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 app-card p-3 z-40">
              <div className="px-2 py-1.5 mb-1">
                <div className="text-sm font-bold truncate">{adminName}</div>
                <div className="text-[10px] font-bold tracking-widest uppercase text-slate-muted">
                  Super Admin Node
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-left px-2 py-2 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 transition"
              >
                🔴 Secure Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
