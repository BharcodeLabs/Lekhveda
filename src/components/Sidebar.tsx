"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", emoji: "📉" },
  { href: "/dashboard/businesses", label: "Businesses", emoji: "💼" },
  { href: "/dashboard/customers", label: "Customers", emoji: "👥" },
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
    <aside className="w-64 shrink-0 border-r border-white/5 p-5 flex flex-col justify-between min-h-screen">
      <div>
        <div className="px-3 mb-8">
          <div className="text-xl font-extrabold tracking-tight">💠 LEKHVEDA</div>
          <div className="text-xs text-slate-muted mt-1">Master Control Panel</div>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${active ? "sidebar-link-active" : ""}`}
              >
                <span>{item.emoji}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="px-3">
        <div className="glass-card px-4 py-3 mb-3">
          <div className="text-xs text-slate-muted">Signed in as</div>
          <div className="text-sm font-semibold truncate">{adminName}</div>
        </div>
        <button
          onClick={handleLogout}
          className="sidebar-link w-full justify-start hover:text-red-300"
        >
          <span>🔐</span>
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
