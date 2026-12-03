"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Edit2,
  Trash2,
  Globe,
  Clock,
  Sparkles,
  Layers,
  FileText,
  Video,
  Image as ImageIcon,
  CheckCircle2,
  X,
  Eye,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatDate, POST_TYPE_LABELS, POST_STATUS_LABELS } from "@/lib/utils";
import PostForm from "./PostForm";

interface PostItem {
  id: string;
  title: string;
  content: string;
  image?: string | null;
  type: string;
  status: "DRAFT" | "PUBLISHED" | "WITHDRAWN";
  publishedAt?: string | Date | null;
  createdAt: string | Date;
  author: {
    firstName: string;
    lastName: string;
  };
}

interface Props {
  initialPosts: PostItem[];
  pageType: "INSTITUTION" | "CLUB";
  pageId: string;
  pageName: string;
  pageLogo?: string | null;
  pageSlug: string;
}

export default function ManagerPublicationsList({
  initialPosts,
  pageType,
  pageId,
  pageName,
  pageLogo,
  pageSlug,
}: Props) {
  const [posts, setPosts] = useState<PostItem[]>(initialPosts);
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [filter, setFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredPosts = posts.filter((p) => {
    if (filter === "ALL") return true;
    return p.status === filter;
  });

  const handleDelete = async (postId: string, postTitle: string) => {
    if (!confirm(`Supprimer définitivement la publication "${postTitle}" ?`)) return;

    setDeletingId(postId);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de suppression");

      toast.success("Publication supprimée avec succès !");
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err: any) {
      toast.error(err.message || "Impossible de supprimer la publication");
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateSuccess = (updatedPost: any) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === updatedPost.id ? { ...p, ...updatedPost } : p))
    );
    setEditingPost(null);
  };

  // Helper to extract media count
  const getMediaInfo = (rawImage: string | null | undefined) => {
    if (!rawImage) return null;
    const trimmed = rawImage.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const imgs = parsed.filter((m) => m.type === "image").length;
          const vids = parsed.filter((m) => m.type === "video").length;
          const files = parsed.filter((m) => m.type === "file").length;
          return { total: parsed.length, imgs, vids, files };
        }
      } catch {}
    }
    return { total: 1, imgs: 1, vids: 0, files: 0 };
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-5">
      {/* List Header + Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Historique des publications ({posts.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Gérez, modifiez ou supprimez vos publications comme sur les réseaux sociaux.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              filter === "ALL"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Toutes ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("PUBLISHED")}
            className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              filter === "PUBLISHED"
                ? "bg-white text-emerald-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Publiées ({posts.filter((p) => p.status === "PUBLISHED").length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("DRAFT")}
            className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              filter === "DRAFT"
                ? "bg-white text-amber-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Brouillons ({posts.filter((p) => p.status === "DRAFT").length})
          </button>
        </div>
      </div>

      {/* Publications Cards List */}
      {filteredPosts.length === 0 ? (
        <div className="text-center py-10 space-y-2">
          <p className="text-sm font-semibold text-slate-700">Aucune publication trouvée</p>
          <p className="text-xs text-slate-400">
            {filter === "ALL"
              ? "Créez votre première publication ci-dessus pour la partager avec vos abonnés."
              : `Aucune publication dans l'onglet "${filter}".`}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredPosts.map((post) => {
            const mediaInfo = getMediaInfo(post.image);
            return (
              <div
                key={post.id}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-all shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {POST_TYPE_LABELS[post.type] || post.type}
                    </span>

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        post.status === "PUBLISHED"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {POST_STATUS_LABELS[post.status] || post.status}
                    </span>

                    <span className="text-xs text-slate-400">
                      {formatDate(post.createdAt)} par {post.author.firstName} {post.author.lastName}
                    </span>

                    {/* Media Indicator Pills */}
                    {mediaInfo && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                        {mediaInfo.imgs > 0 && (
                          <span className="flex items-center gap-0.5">
                            <ImageIcon size={11} className="text-emerald-600" /> {mediaInfo.imgs}
                          </span>
                        )}
                        {mediaInfo.vids > 0 && (
                          <span className="flex items-center gap-0.5">
                            <Video size={11} className="text-blue-600" /> {mediaInfo.vids}
                          </span>
                        )}
                        {mediaInfo.files > 0 && (
                          <span className="flex items-center gap-0.5">
                            <FileText size={11} className="text-orange-600" /> {mediaInfo.files}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-bold text-slate-900">{post.title}</p>
                  <div>
                    <p
                      className={`text-xs text-slate-600 leading-relaxed font-normal whitespace-pre-line ${
                        !expandedIds[post.id] ? "line-clamp-2" : ""
                      }`}
                    >
                      {post.content}
                    </p>
                    {post.content.length > 160 && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(post.id)}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 transition-colors pt-1 cursor-pointer block"
                      >
                        {expandedIds[post.id] ? "Voir moins" : "Lire toute la publication"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Edit & Delete Actions (Social Network style) */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingPost(post)}
                    className="text-xs gap-1.5 text-blue-700 border-blue-200 hover:bg-blue-50"
                  >
                    <Edit2 size={13} />
                    Modifier
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={deletingId === post.id}
                    onClick={() => handleDelete(post.id, post.title)}
                    className="text-xs gap-1.5 text-rose-600 border-rose-200 hover:bg-rose-50"
                  >
                    <Trash2 size={13} />
                    Supprimer
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal Dialog */}
      {editingPost && (
        <div
          onClick={() => setEditingPost(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full p-2 my-8 shadow-2xl relative animate-in fade-in-50 zoom-in-95 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit2 size={16} className="text-blue-600" />
                Modifier la publication
              </h3>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-2">
              <PostForm
                mode="edit"
                post={editingPost}
                pageType={pageType}
                pageId={pageId}
                pageName={pageName}
                pageLogo={pageLogo}
                onSuccess={handleUpdateSuccess}
                onCancel={() => setEditingPost(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
