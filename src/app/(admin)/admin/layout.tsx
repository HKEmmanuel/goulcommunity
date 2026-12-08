import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import Navbar from "@/components/layout/Navbar";
import {
  ShieldAlert,
  GraduationCap,
  Users,
  Settings,
  Activity,
  FileCheck2,
  ArrowLeft,
  LayoutDashboard,
  FileText,
  ShieldCheck,
} from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const isSuperAdmin = (session?.user as any)?.systemRole === "SUPER_ADMIN";

  if (!isSuperAdmin) {
    redirect("/dashboard");
  }

  const links = [
    { label: "Vue globale", href: "/admin", icon: <LayoutDashboard size={18} /> },
    {
      label: "Paramétrage Établissements & Annuaire",
      href: "/admin/etablissements",
      icon: <GraduationCap size={18} />,
    },
    { label: "Utilisateurs & Accès", href: "/admin/utilisateurs", icon: <Users size={18} /> },
    { label: "Demandes de page", href: "/admin/demandes", icon: <ShieldCheck size={18} /> },
    { label: "Blog", href: "/admin/blog", icon: <FileText size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <aside className="w-64 bg-white border-r border-[#E2E8F0] p-4 hidden md:flex flex-col justify-between shrink-0">
          <div>
            <div className="mb-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-[#202A8D] mb-3"
              >
                <ArrowLeft size={14} /> Retour à mon espace
              </Link>
              <div className="p-3 bg-[#FFF7ED] rounded-xl border border-[#FED7AA]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
                  <ShieldAlert size={16} />
                  <span>SUPER ADMIN</span>
                </div>
                <p className="text-[0.65rem] text-[#78350F] mt-1">
                  Contrôle global de la plateforme GOULCOMMUNITY
                </p>
              </div>
            </div>

            <nav className="space-y-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-[#F8FAFC] hover:text-slate-900 dark:text-slate-100"
                >
                  {link.icon}
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </aside>

        <main className="flex-1 p-6 md:p-8 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
