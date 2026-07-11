"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "System Overview", icon: "🗂️" },
  { href: "/dashboard/tenants", label: "Tenant Shards", icon: "🏢" },
  { href: "/dashboard/orders", label: "Global Orders", icon: "📦" },
  { href: "/dashboard/parties", label: "Parties & Ledger", icon: "👥" },
];

export default function Sidebar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-full lg:w-72 lg:shrink-0 lg:min-h-screen border-b lg:border-b-0 lg:border-r border-black/[0.06] bg-white/60 lg:sticky lg:top-0 flex flex-col justify-between">
      <div className="p-5">
        <div className="flex items-center justify-center lg:justify-start gap-2 mb-8 py-2">
          <span className="text-2xl">🏠</span>
          <span className="font-display font-bold text-2xl text-saffron-deep tracking-tight">
            LEKHVEDA
          </span>
        </div>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            onClick={handleLogout}
            className="nav-link w-full text-left text-red-500 hover:bg-red-50 hover:text-red-600"
          >
            <span>🔴</span>
            <span>Secure Logout</span>
          </button>
        </nav>
      </div>

      <div className="p-5">
        <div className="app-card px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-saffron-soft flex items-center justify-center text-lg shrink-0">
            👑
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold truncate">{adminName}</div>
            <div className="text-[10px] font-bold tracking-widest uppercase text-slate-muted">
              Super Admin Node
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
