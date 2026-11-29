"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import ThemeToggle from "@/components/shared/ThemeToggle";
import {
  Bell,
  ChevronDown,
  GraduationCap,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  X,
  LayoutDashboard,
  Shield,
  Rss,
  Bookmark,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
}

const publicNavItems: NavItem[] = [
  { label: "Annuaire", href: "/etablissements" },
  { label: "Clubs", href: "/clubs" },
  { label: "Actualités", href: "/blog" },
  { label: "Recherche", href: "/recherche" },
];

export default function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);

  const user = session?.user as any;
  const isAdmin = user?.systemRole === "SUPER_ADMIN";

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (session?.user?.id) {
      fetch("/api/notifications/count")
        .then((r) => r.json())
        .then((d) => setNotifCount(d.count || 0))
        .catch(() => {});
    }
  }, [session, pathname]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className={cn(
        "sticky top-0 left-0 right-0 z-50 transition-all duration-200",
        scrolled
          ? "bg-white/95 backdrop-blur-md shadow-xs border-b border-slate-200/90"
          : "bg-white border-b border-slate-200/70"
      )}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-16">
          {/* Brand Logo */}
          <Link href="/" className="group flex items-center gap-2.5 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo-goul.png"
              alt="GOUL COMMUNITY"
              width={36}
              height={36}
              className="rounded-full object-cover bg-white ring-1 ring-slate-200/80 dark:ring-white/15 shadow-xs group-hover:opacity-95 transition-opacity"
            />
            <div className="hidden sm:flex items-center gap-1.5 min-w-0">
              <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white truncate">
                GOULCOMMUNITY
              </span>
              <span className="hidden md:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/25 uppercase tracking-wide">
                TG
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-6">
            {publicNavItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-xs font-semibold tracking-wide transition-colors",
                    active
                      ? "text-blue-600 font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}

            {session && (
              <>
                <Link
                  href="/dashboard/fil-actualite"
                  className={cn(
                    "text-xs font-semibold tracking-wide transition-colors flex items-center gap-1.5",
                    isActive("/dashboard/fil-actualite")
                      ? "text-blue-600 font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Rss size={13} />
                  Fil d&apos;actualité
                </Link>
                <Link
                  href="/dashboard"
                  className={cn(
                    "text-xs font-semibold tracking-wide transition-colors flex items-center gap-1.5",
                    isActive("/dashboard") && !isActive("/dashboard/fil-actualite")
                      ? "text-blue-600 font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <LayoutDashboard size={13} />
                  Tableau de bord
                </Link>
              </>
            )}
          </div>

          {/* Right Action Icons & User Account */}
          <div className="flex items-center gap-2 md:gap-3">
            {/* Search link */}
            <Link
              href="/recherche"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 bg-slate-50 hover:bg-slate-100 hover:text-slate-800 transition-colors border border-slate-200"
              title="Rechercher"
            >
              <Search size={14} />
              <span>Rechercher...</span>
            </Link>

            {session ? (
              <>
                {/* Notifications Bell */}
                <Link
                  href="/dashboard/notifications"
                  className="relative flex items-center justify-center w-9 h-9 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors border border-transparent hover:border-slate-200"
                  title="Notifications"
                >
                  <Bell size={18} />
                  {notifCount > 0 && (
                    <span className="absolute -top-1 -right-1 badge-unread-counter">
                      {notifCount > 99 ? "99+" : notifCount}
                    </span>
                  )}
                </Link>

                {/* User Dropdown Trigger */}
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 p-1.5 pr-2.5 rounded-xl hover:bg-slate-50 transition-colors border border-slate-200 bg-white cursor-pointer"
                  >
                    <Avatar
                      src={user?.avatar}
                      firstName={user?.firstName || user?.name || "U"}
                      lastName={user?.lastName || ""}
                      size="sm"
                    />
                    <div className="hidden sm:flex flex-col text-left leading-none">
                      <span className="text-xs font-bold text-slate-800 max-w-[110px] truncate">
                        {user?.firstName || user?.name}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 truncate">
                        @{user?.username || "etudiant"}
                      </span>
                    </div>
                    <ChevronDown
                      size={14}
                      className={cn(
                        "text-slate-400 transition-transform duration-200 hidden sm:block",
                        userMenuOpen && "rotate-180"
                      )}
                    />
                  </button>

                  {userMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setUserMenuOpen(false)}
                      />
                      <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 z-40 py-2 animate-fade-in overflow-hidden">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {user?.firstName} {user?.lastName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {user?.email}
                          </p>
                        </div>

                        <div className="py-1">
                          <Link
                            href="/dashboard"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <LayoutDashboard size={14} className="text-slate-400" />
                            Tableau de bord
                          </Link>
                          <Link
                            href="/dashboard/fil-actualite"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Rss size={14} className="text-slate-400" />
                            Fil d&apos;actualité
                          </Link>
                          <Link
                            href="/dashboard/abonnements"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Bookmark size={14} className="text-slate-400" />
                            Mes abonnements
                          </Link>
                          <Link
                            href="/dashboard/parametres"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Settings size={14} className="text-slate-400" />
                            Paramètres du compte
                          </Link>

                          {isAdmin && (
                            <Link
                              href="/admin"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-blue-600 hover:bg-blue-50"
                            >
                              <Shield size={14} />
                              Administration GOULCOMMUNITY
                            </Link>
                          )}
                        </div>

                        <div className="pt-1 border-t border-slate-100">
                          <button
                            onClick={() => {
                              setUserMenuOpen(false);
                              signOut({ callbackUrl: "/" });
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <LogOut size={14} />
                            Se déconnecter
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/auth/connexion">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs font-semibold text-slate-700 hover:text-slate-900"
                  >
                    Connexion
                  </Button>
                </Link>
                <Link href="/auth/inscription">
                  <Button
                    variant="default"
                    size="sm"
                    className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs"
                  >
                    Rejoindre
                  </Button>
                </Link>
              </div>
            )}

            {/* Bascule clair / nuit */}
            <ThemeToggle className="shrink-0" />

            {/* Mobile menu hamburger */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              aria-label="Menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="md:hidden py-4 border-t border-slate-100 space-y-2 animate-fade-in">
            {publicNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {item.label}
              </Link>
            ))}

            {session ? (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LayoutDashboard size={14} />
                  Tableau de bord
                </Link>
                <Link
                  href="/dashboard/fil-actualite"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Rss size={14} />
                  Fil d&apos;actualité
                </Link>
                <Link
                  href="/dashboard/abonnements"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Bookmark size={14} />
                  Mes abonnements
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    signOut({ callbackUrl: "/" });
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut size={14} />
                  Se déconnecter
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <Link
                  href="/auth/connexion"
                  onClick={() => setMobileOpen(false)}
                  className="w-full"
                >
                  <Button variant="outline" size="sm" className="w-full text-xs">
                    Connexion
                  </Button>
                </Link>
                <Link
                  href="/auth/inscription"
                  onClick={() => setMobileOpen(false)}
                  className="w-full"
                >
                  <Button size="sm" className="w-full text-xs bg-blue-600 hover:bg-blue-700 text-white">
                    Rejoindre la communauté
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
