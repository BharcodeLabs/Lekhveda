import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen">
      <Sidebar adminName={session!.name} />
      <main className="flex-1 p-5 lg:p-10">{children}</main>
    </div>
  );
}
