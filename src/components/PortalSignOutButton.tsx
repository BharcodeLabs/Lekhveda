"use client";

import { useRouter } from "next/navigation";

export default function PortalSignOutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/portal/auth/logout", { method: "POST" });
    router.push("/portal/login");
    router.refresh();
  }

  return (
    <button onClick={handleLogout} className="btn-ghost">
      Sign out
    </button>
  );
}
