"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Rss,
  Bookmark,
  Bell,
  Settings,
  Shield,
  ChevronRight,
  Info,
  Users,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn, SYSTEM_ROLE_LABELS } from "@/lib/utils";

export default function DashboardSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as any;
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/notifications/count")
      .then((res) => res.json())
      .then((d) => setUnreadCount(d.count || 0))
      .catch(() => {});
  }, [pathname]);

  const navLinks = [
    { label: "Vue d'ensemble", href: "/dashboard", icon: <LayoutDashboard size={16} /> },
    { label: "Fil d'actualité", href: "/dashboard/fil-actualite", icon: <Rss size={16} /> },
    { label: "Mes abonnements", href: "/dashboard/abonnements", icon: <Bookmark size={16} /> },
    { label: "Mes demandes", href: "/dashboard/mes-demandes", icon: <ShieldCheck size={16} /> },
    {
      label: "Notifications",
      href: "/dashboard/notifications",
      icon: <Bell size={16} />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { label: "Paramètres", href: "/dashboard/parametres", icon: <Settings size={16} /> },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between shrink-0">
      <div className="space-y-6">
        {/* User Card Profile Header */}
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center gap-3">
          <Avatar
            src={user?.avatar}
            firstName={user?.firstName || user?.name || "U"}
            lastName={user?.lastName || ""}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              @{user?.username || "etudiant"}
            </p>
            {user?.systemRole && (
              <span
                className={cn(
                  "inline-block mt-1 text-[10px] font-bold px-2 py-0.2 rounded-full border",
                  SYSTEM_ROLE_LABELS[user.systemRole]?.badge || "bg-slate-100 text-slate-600"
                )}
              >
                {SYSTEM_ROLE_LABELS[user.systemRole]?.short || user.systemRole}
              </span>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Espace Membre
          </p>
          <nav className="space-y-1">
            {navLinks.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150",
                    isActive
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={isActive ? "text-white" : "text-slate-400"}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-bold",
                      isActive ? "bg-white text-blue-600" : "bg-blue-100 text-blue-700"
                    )}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Club Section */}
        <div className="space-y-1 pt-4 border-t border-slate-100">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Espace Club
          </p>
          <nav className="space-y-1">
            {[
              { label: "Mes clubs", href: "/dashboard/mes-clubs", icon: <Users size={16} /> },
              { label: "Créer un club", href: "/dashboard/mes-clubs/creer", icon: <Plus size={16} /> },
            ].map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150",
                    isActive
                      ? "bg-orange-500 text-white shadow-xs"
                      : "text-slate-600 hover:bg-orange-50 hover:text-orange-700"
                  )}
                >
                  <span className={isActive ? "text-white" : "text-orange-400"}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Admin Shortcuts if Super Admin */}
      <div className="space-y-3 pt-4 border-t border-slate-100">
        {user?.systemRole === "SUPER_ADMIN" && (
          <Link
            href="/admin"
            className="flex items-center justify-between p-3 rounded-xl bg-blue-50 border border-blue-200/80 text-xs font-bold text-blue-800 hover:bg-blue-100 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-blue-600" />
              <span>Back-office Admin</span>
            </div>
            <ChevronRight size={14} className="text-blue-400" />
          </Link>
        )}

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500">
          <p className="font-semibold text-slate-700 flex items-center gap-1">
            <Info size={12} className="text-blue-600" /> Règle GOULCOMMUNITY
          </p>
          <p className="mt-0.5 leading-relaxed">
            Vos abonnements aux universités et aux clubs sont strictement indépendants.
          </p>
        </div>
      </div>
    </aside>
  );
}
