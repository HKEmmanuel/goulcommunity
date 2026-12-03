"use client";

import { useEffect, useState } from "react";
import PostCard from "@/components/posts/PostCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, CheckCheck, Filter } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function FilActualitePage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const loadFeed = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/feed?filter=${filter}`);
      const data = await res.json();
      setPosts(data.posts || []);
    } catch {
      toast.error("Impossible de charger le fil d'actualité");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, [filter]);

  const markAllRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        toast.success("Toutes les publications ont été marquées comme lues");
        loadFeed();
      }
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen size={24} className="text-[#202A8D]" />
            Fil d&apos;actualité personnalisé
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Publications exclusives issues de vos abonnements aux établissements et clubs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-white rounded-lg p-1 border border-[#E2E8F0]">
            <button
              onClick={() => setFilter("all")}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                filter === "all"
                  ? "bg-[#202A8D] text-white"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100"
              }`}
            >
              Tous
            </button>
            <button
              onClick={() => setFilter("unread")}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                filter === "unread"
                  ? "bg-[#F97316] text-white"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100"
              }`}
            >
              Non lus
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5 text-xs">
            <CheckCheck size={14} />
            Tout marquer comme lu
          </Button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white p-5 rounded-xl border border-[#E2E8F0] space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="w-32 h-4" />
                  <Skeleton className="w-20 h-3" />
                </div>
              </div>
              <Skeleton className="w-3/4 h-5" />
              <Skeleton className="w-full h-12" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-[#E2E8F0] p-8">
          <BookOpen size={48} className="mx-auto text-[#CBD5E1] mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
            {filter === "unread" ? "Aucune publication non lue !" : "Votre fil est vide"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-6">
            {filter === "unread"
              ? "Bravo ! Vous êtes à jour avec toutes les annonces de vos établissements et clubs."
              : "Abonnez-vous à des universités ou des associations pour enrichir votre fil quotidien."}
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/etablissements">
              <Button size="sm" variant="primary">Parcourir les écoles</Button>
            </Link>
            <Link href="/clubs">
              <Button size="sm" variant="outline">Parcourir les clubs</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              sourceName={post.sourceName}
              sourceLogo={post.sourceLogo}
              sourceSlug={post.sourceSlug}
              isRead={post.isRead}
            />
          ))}
        </div>
      )}
    </div>
  );
}
