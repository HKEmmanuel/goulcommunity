"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Eye, GraduationCap, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeDate } from "@/lib/utils";
import { toast } from "sonner";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      setNotifications(data.notifications || []);
    } catch {
      toast.error("Impossible de charger les notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (postId: string) => {
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.postId === postId ? { ...n, isRead: true } : n))
      );
    } catch {
      toast.error("Erreur de mise à jour");
    }
  };

  const markAllAsRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        toast.success("Toutes les notifications sont marquées comme lues");
      }
    } catch {
      toast.error("Erreur");
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Bell size={24} className="text-[#EF4444]" />
            Centre de notifications
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {unreadCount > 0
              ? `Vous avez ${unreadCount} notification(s) non lue(s).`
              : "Vous êtes à jour, aucune notification en attente."}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllAsRead} className="gap-1.5 text-xs">
            <CheckCheck size={14} />
            Tout marquer comme lu
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-[#E2E8F0] p-8">
          <Bell size={48} className="mx-auto text-[#CBD5E1] mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">Aucune notification</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Lorsque les établissements ou clubs que vous suivez publient une actualité, elle apparaîtra ici.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const sender = n.post?.institution || n.post?.club;
            const senderType = n.post?.pageType === "INSTITUTION" ? "Établissement" : "Club";
            return (
              <div
                key={n.id}
                className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                  !n.isRead
                    ? "bg-[#FFF7ED]/50 border-[#F97316]/30 shadow-sm"
                    : "bg-white border-[#E2E8F0]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {n.post?.pageType === "INSTITUTION" ? (
                      <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#202A8D] flex items-center justify-center">
                        <GraduationCap size={16} />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] text-[#F97316] flex items-center justify-center">
                        <Users size={16} />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {sender?.name || "Page officielle"}
                      </span>
                      <span className="text-[0.65rem] text-slate-500 dark:text-slate-400">
                        • {formatRelativeDate(n.createdAt)}
                      </span>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#F97316]" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      {n.post?.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {n.post?.content}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markAsRead(n.postId)}
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100"
                    >
                      Marquer lu
                    </Button>
                  )}
                  {sender?.slug && (
                    <Link
                      href={
                        n.post?.pageType === "INSTITUTION"
                          ? `/etablissements/${sender.slug}`
                          : `/clubs/${sender.slug}`
                      }
                      onClick={() => markAsRead(n.postId)}
                    >
                      <Button variant="outline" size="sm" className="text-xs">
                        Consulter
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
