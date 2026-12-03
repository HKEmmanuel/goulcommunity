"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GraduationCap, Users, Bookmark, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function AbonnementsPage() {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSubscriptions = async () => {
    try {
      const res = await fetch("/api/subscriptions");
      const data = await res.json();
      setSubscriptions(data.subscriptions || []);
    } catch {
      toast.error("Erreur lors du chargement des abonnements");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const handleUnsubscribe = async (pageType: "INSTITUTION" | "CLUB", pageId: string) => {
    try {
      const res = await fetch(`/api/subscriptions?pageType=${pageType}&pageId=${pageId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Erreur");
      toast.success("Désabonnement pris en compte");
      fetchSubscriptions();
    } catch {
      toast.error("Impossible de se désabonner");
    }
  };

  const instSubs = subscriptions.filter((s) => s.pageType === "INSTITUTION" && s.institution);
  const clubSubs = subscriptions.filter((s) => s.pageType === "CLUB" && s.club);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Bookmark size={24} className="text-[#F97316]" />
          Gestion de vos abonnements
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Vos abonnements aux écoles et aux clubs sont indépendants : suivez une école sans nécessairement recevoir les actualités de tous ses clubs, et vice versa.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Section Établissements */}
          <section className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <GraduationCap size={20} className="text-[#202A8D]" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Établissements suivis ({instSubs.length})
                </h2>
              </div>
              <Link href="/etablissements">
                <Button size="sm" variant="ghost" className="text-xs text-[#F97316]">
                  Explorer d&apos;autres écoles +
                </Button>
              </Link>
            </div>

            {instSubs.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-4">
                Vous ne suivez aucun établissement pour le moment.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {instSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
                  >
                    <Link
                      href={`/etablissements/${sub.institution.slug}`}
                      className="flex items-center gap-3 min-w-0"
                    >
                      {sub.institution.logo ? (
                        <img
                          src={sub.institution.logo}
                          alt={sub.institution.name}
                          className="w-10 h-10 rounded-lg object-cover bg-white border border-[#E2E8F0]"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-[#202A8D] text-white flex items-center justify-center font-bold">
                          {sub.institution.name.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate hover:text-[#202A8D]">
                          {sub.institution.name}
                        </p>
                        <p className="text-[0.7rem] text-slate-500 dark:text-slate-400">{sub.institution.city || "Togo"}</p>
                      </div>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleUnsubscribe("INSTITUTION", sub.institution.id)}
                      className="text-[#EF4444] hover:bg-[#FEF2F2]"
                      title="Se désabonner"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section Clubs */}
          <section className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <Users size={20} className="text-[#F97316]" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Clubs &amp; Associations suivis ({clubSubs.length})
                </h2>
              </div>
              <Link href="/clubs">
                <Button size="sm" variant="ghost" className="text-xs text-[#F97316]">
                  Explorer d&apos;autres clubs +
                </Button>
              </Link>
            </div>

            {clubSubs.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-4">
                Vous ne suivez aucun club pour le moment.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clubSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
                  >
                    <Link
                      href={`/clubs/${sub.club.slug}`}
                      className="flex items-center gap-3 min-w-0"
                    >
                      {sub.club.logo ? (
                        <img
                          src={sub.club.logo}
                          alt={sub.club.name}
                          className="w-10 h-10 rounded-full object-cover bg-white border border-[#E2E8F0]"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#F97316] text-white flex items-center justify-center font-bold">
                          {sub.club.name.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate hover:text-[#F97316]">
                          {sub.club.name}
                        </p>
                        {sub.club.institution && (
                          <p className="text-[0.7rem] text-slate-500 dark:text-slate-400 truncate">
                            {sub.club.institution.name}
                          </p>
                        )}
                      </div>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleUnsubscribe("CLUB", sub.club.id)}
                      className="text-[#EF4444] hover:bg-[#FEF2F2]"
                      title="Se désabonner"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
