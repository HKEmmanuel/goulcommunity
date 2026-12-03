import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { ApiError } from "@/lib/api/config";
import { clubsApi, institutionsApi, teamApi } from "@/lib/api/endpoints";
import type { Club, Institution } from "@/lib/api/types";
import Navbar from "@/components/layout/Navbar";
import { LayoutDashboard, Newspaper, Users, BarChart3, Settings, ArrowLeft } from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ pageType: string; slug: string }>;
}

export default async function ManagerLayout({ children, params }: LayoutProps) {
  const { pageType, slug } = await params;
  const upperType = pageType.toUpperCase() as "INSTITUTION" | "CLUB";
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/auth/connexion?callbackUrl=/gestion/${pageType}/${slug}`);
  }

  // Fetch the page entity (the API accepts either a slug or an id).
  let page: Institution | Club;
  try {
    page = upperType === "INSTITUTION"
      ? (await institutionsApi.get(slug)).institution
      : (await clubsApi.get(slug)).club;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  // The API is the only authority on page access: reading the team requires
  // MANAGE_ACCESS on this exact page. Without it the API answers 403 (or 404
  // when the page is gone), so the management area must not be reachable.
  try {
    await teamApi.list(upperType, page.id);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      notFound();
    }
    throw error;
  }

  const basePath = `/gestion/${pageType}/${slug}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <aside className="w-64 bg-white border-r border-[#E2E8F0] p-4 hidden md:flex flex-col justify-between shrink-0">
          <div>
            <div className="mb-4">
              <Link
                href={upperType === "INSTITUTION" ? `/etablissements/${slug}` : `/clubs/${slug}`}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-[#202A8D] mb-3"
              >
                <ArrowLeft size={14} /> Voir la page publique
              </Link>
              <div className="p-3 bg-[#EFF6FF] rounded-xl border border-[#BFDBFE]">
                <p className="text-[0.65rem] font-bold text-[#202A8D] uppercase tracking-wider">
                  Espace de gestion {upperType === "INSTITUTION" ? "Établissement" : "Club"}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                  {page.name}
                </p>
              </div>
            </div>

            <nav className="space-y-1">
              <Link
                href={basePath}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-[#F8FAFC] hover:text-slate-900 dark:text-slate-100"
              >
                <LayoutDashboard size={18} />
                Vue d&apos;ensemble
              </Link>
              <Link
                href={`${basePath}/publications`}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-[#F8FAFC] hover:text-slate-900 dark:text-slate-100"
              >
                <Newspaper size={18} />
                Publications &amp; Annonces
              </Link>
              <Link
                href={`${basePath}/equipe`}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-[#F8FAFC] hover:text-slate-900 dark:text-slate-100"
              >
                <Users size={18} />
                Équipe &amp; Rôles
              </Link>
              {upperType === "CLUB" && (
                <Link
                  href={`/dashboard/mes-clubs/${page.id}/parametres`}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-[#F8FAFC] hover:text-slate-900 dark:text-slate-100"
                >
                  <Settings size={18} />
                  Paramètres &amp; Logo
                </Link>
              )}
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
