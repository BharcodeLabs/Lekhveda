"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import Logo from "@/components/Logo";

type Role = "owner" | "field_employee" | "store_employee";

const ALL_ITEMS = [
  { href: "/portal/dashboard", label: "Overview", icon: "🗂️", roles: ["owner", "field_employee", "store_employee"] },
  { href: "/portal/pos", label: "POS", icon: "🧾", roles: ["store_employee", "owner"] },
  { href: "/portal/orders", label: "Orders", icon: "📦", roles: ["owner", "field_employee"] },
  { href: "/portal/parties", label: "Parties", icon: "👥", roles: ["owner", "field_employee", "store_employee"] },
  { href: "/portal/products", label: "Products", icon: "🏷️", roles: ["owner"] },
  { href: "/portal/employees", label: "Team", icon: "🧑‍💼", roles: ["owner"] },
  { href: "/portal/billing", label: "Billing", icon: "💳", roles: ["owner"] },
] as const;

export function usePortalNavItems(role: Role) {
  return ALL_ITEMS.filter((i) => (i.roles as readonly string[]).includes(role));
}

export function PortalTopBar({ name, role }: { name: string; role: Role }) {
  const pathname = usePathname();
  const router = useRouter();
  const items = usePortalNavItems(role);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleLogout() {
    await fetch("/api/portal/auth/logout", { method: "POST" });
    router.push("/portal/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-black/[0.06]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/portal/dashboard">
          <Logo compact />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {items.map((item) => {
            const active = pathname.startsWith(item.href);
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
              🙂
            </div>
            <span className="hidden sm:block text-sm font-semibold">{name}</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 app-card p-3 z-40">
              <div className="px-2 py-1.5 mb-1">
                <div className="text-sm font-bold truncate">{name}</div>
                <div className="text-[10px] font-bold tracking-widest uppercase text-slate-muted capitalize">
                  {role.replace("_", " ")}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-left px-2 py-2 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 transition"
              >
                🔴 Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function PortalBottomNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const items = usePortalNavItems(role);

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-black/[0.06] pb-[env(safe-area-inset-bottom)]">
      <div className="flex overflow-x-auto no-scrollbar">
        {items.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-2.5 px-4 text-[11px] font-semibold transition shrink-0 min-w-[72px] ${
                active ? "text-saffron-deep" : "text-slate-muted"
              }`}
            >
              <span className={`text-lg ${active ? "scale-110" : ""} transition-transform`}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
