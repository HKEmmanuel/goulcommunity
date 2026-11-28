import Navbar from "@/components/layout/Navbar";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import { requireAuth } from "@/lib/session";

/**
 * Every page below /dashboard is private.
 *
 * The guard runs server-side, so an anonymous visitor is redirected to the
 * login page instead of triggering a server error deep inside a page.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireAuth("/dashboard");

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <Navbar />
      <div className="flex-1 flex pt-16 max-w-7xl w-full mx-auto">
        <div className="hidden md:block">
          <DashboardSidebar />
        </div>
        <main className="flex-1 p-6 md:p-8 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
