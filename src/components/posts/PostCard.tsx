"use client";

import Link from "next/link";
import { formatRelativeDate, truncate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import {
  ArrowUpRight,
  CheckCheck,
  Clock,
  FileText,
  Download,
  Play,
  Maximize2,
  X,
  MoreVertical,
  Edit2,
  Trash2,
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import PostForm, { MediaItem } from "./PostForm";

interface PostCardProps {
  post: {
    id: string;
    title: string;
    content: string;
    image?: string | null;
    type: string;
    status?: string;
    publishedAt?: string | Date | null;
    createdAt: string | Date;
    pageType: string;
    institutionId?: string | null;
    clubId?: string | null;
    authorId?: string;
    author?: { firstName?: string; lastName?: string; avatar?: string };
  };
  sourceName: string;
  sourceLogo?: string | null;
  sourceSlug?: string;
  isRead: boolean;
  canManage?: boolean;
  onDelete?: (id: string) => void;
}

const typeConfig: Record<string, { label: string; badgeVariant: any }> = {
  NEWS: { label: "Actualité", badgeVariant: "secondary" },
  ANNOUNCEMENT: { label: "Annonce", badgeVariant: "default" },
  EVENT: { label: "Événement", badgeVariant: "success" },
  PRACTICAL: { label: "Info Pratique", badgeVariant: "muted" },
  OFFICIAL: { label: "Officiel", badgeVariant: "primary" },
};

export default function PostCard({
  post: initialPost,
  sourceName,
  sourceLogo,
  sourceSlug,
  isRead: initialIsRead,
  canManage = false,
  onDelete,
}: PostCardProps) {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const isSuperAdmin = (session?.user as any)?.systemRole === "SUPER_ADMIN";

  const [post, setPost] = useState(initialPost);
  const [isRead, setIsRead] = useState(initialIsRead);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Read full post modal & in-place expand state
  const [isExpanded, setIsExpanded] = useState(false);
  const [isReaderModalOpen, setIsReaderModalOpen] = useState(false);

  // Menu and Modals state
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  const canEditOrDelete =
    canManage ||
    isSuperAdmin ||
    (currentUserId && post.authorId && currentUserId === post.authorId);

  const sourceHref =
    post.pageType === "INSTITUTION"
      ? `/etablissements/${sourceSlug || ""}`
      : `/clubs/${sourceSlug || ""}`;

  const markAsRead = async () => {
    if (isRead) return;
    try {
      await fetch(`/api/posts/${post.id}`, { method: "GET" });
      setIsRead(true);
    } catch {
      // silent
    }
  };

  // Check if content is long enough to show "Lire toute la publication"
  const isLongContent = useMemo(() => {
    if (!post.content) return false;
    return post.content.length > 250 || post.content.split("\n").length > 3;
  }, [post.content]);

  // Parse media (supports both single string URL and JSON array of media items)
  const mediaList: MediaItem[] = useMemo(() => {
    if (!post.image) return [];
    const trimmed = post.image.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // Fallback to single string
      }
    }
    return [{ url: post.image, type: "image" }];
  }, [post.image]);

  const images = mediaList.filter((m) => m.type === "image");
  const videos = mediaList.filter((m) => m.type === "video");
  const files = mediaList.filter((m) => m.type === "file");

  const tConf = typeConfig[post.type] || typeConfig.NEWS;

  const handleDeletePost = async () => {
    if (!confirm("Voulez-vous vraiment supprimer cette publication ? Cette action est irréversible.")) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors de la suppression");

      toast.success("Publication supprimée avec succès !");
      setIsDeleted(true);
      onDelete?.(post.id);
    } catch (err: any) {
      toast.error(err.message || "Impossible de supprimer la publication");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isDeleted) return null;

  return (
    <>
      <div
        onClick={markAsRead}
        className={`clean-card p-5 relative transition-all duration-200 bg-white rounded-2xl border ${
          !isRead
            ? "border-blue-300 shadow-xs ring-1 ring-blue-100"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        {/* Post Header: Source + Meta + Options Menu */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <Link href={sourceHref} className="flex items-center gap-3 group">
            <Avatar
              src={sourceLogo}
              firstName={sourceName}
              size="md"
              className="ring-1 ring-slate-200 group-hover:ring-blue-400 transition-all shadow-2xs"
            />
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {sourceName}
                </span>
                <span className="text-[11px] text-slate-400">
                  • {post.pageType === "INSTITUTION" ? "Établissement" : "Club"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                <Clock size={11} />
                {formatRelativeDate(post.publishedAt || post.createdAt)}
                {post.status === "DRAFT" && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-amber-100 text-amber-800 ml-1">
                    Brouillon
                  </span>
                )}
              </p>
            </div>
          </Link>

          {/* Right Header Area: Badge, Unread Dot & Actions Menu */}
          <div className="flex items-center gap-2">
            <Badge variant={tConf.badgeVariant} className="text-[10px] py-0.5 px-2 font-bold">
              {tConf.label}
            </Badge>

            {!isRead && (
              <span
                className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"
                title="Non lu"
              />
            )}

            {/* Social Network 3-dots Menu for Edit / Delete */}
            {canEditOrDelete && (
              <div className="relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title="Options de la publication"
                >
                  <MoreVertical size={16} />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-30 animate-in fade-in-50 zoom-in-95">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setIsEditing(true);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 flex items-center gap-2 transition-colors"
                    >
                      <Edit2 size={13} className="text-blue-600" />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        handleDeletePost();
                      }}
                      disabled={isDeleting}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors border-t border-slate-100"
                    >
                      <Trash2 size={13} className="text-rose-600" />
                      Supprimer
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Post Content with "Lire toute la publication" expander */}
        <div className="space-y-2">
          <h4
            onClick={(e) => {
              if (isLongContent) {
                e.stopPropagation();
                setIsReaderModalOpen(true);
              }
            }}
            className="text-sm sm:text-base font-bold text-slate-900 leading-snug hover:text-blue-600 transition-colors cursor-pointer"
          >
            {post.title}
          </h4>

          {/* Collapsed / Expanded Content View */}
          {!isExpanded && isLongContent ? (
            <div className="space-y-1.5">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal whitespace-pre-line">
                {truncate(post.content, 260)}
              </p>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                >
                  <BookOpen size={13} />
                  <span>Lire toute la publication</span>
                  <ChevronDown size={13} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsReaderModalOpen(true);
                  }}
                  className="text-[11px] text-slate-400 hover:text-slate-700 hover:underline cursor-pointer"
                >
                  Mode lecture
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-normal whitespace-pre-line">
                {post.content}
              </p>
              {isLongContent && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors cursor-pointer pt-1"
                >
                  <span>Réduire</span>
                  <ChevronUp size={13} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Social Media Multi-Media Section */}
        {mediaList.length > 0 && (
          <div className="mt-3.5 space-y-3">
            {/* Images Gallery Layout */}
            {images.length > 0 && (
              <div
                className={`grid gap-1.5 rounded-2xl overflow-hidden border border-slate-200 ${
                  images.length === 1
                    ? "grid-cols-1 max-h-96"
                    : images.length === 2
                    ? "grid-cols-2 max-h-72"
                    : images.length === 3
                    ? "grid-cols-3 max-h-64"
                    : "grid-cols-2 max-h-80"
                }`}
              >
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImage(img.url);
                    }}
                    className={`relative group bg-slate-100 overflow-hidden cursor-zoom-in ${
                      images.length === 3 && idx === 0 ? "col-span-2 row-span-2" : ""
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.name || post.title}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-200"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="p-2 bg-black/60 rounded-full text-white">
                        <Maximize2 size={16} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Videos Player */}
            {videos.length > 0 && (
              <div className="space-y-2">
                {videos.map((vid, idx) => (
                  <div
                    key={idx}
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-2xl overflow-hidden border border-slate-200 bg-black aspect-video flex items-center justify-center"
                  >
                    <video
                      src={vid.url}
                      controls
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Downloadable Documents / Files */}
            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((file, idx) => (
                  <a
                    key={idx}
                    href={file.url}
                    download={file.name || "ressource"}
                    onClick={(e) => e.stopPropagation()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs text-slate-800 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="truncate">
                        <p className="font-bold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                          {file.name || "Document joint"}
                        </p>
                        {file.size && (
                          <p className="text-[10px] text-slate-400">
                            {(file.size / 1024 / 1024).toFixed(2)} Mo • Télécharger
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="p-2 text-slate-400 group-hover:text-blue-600 transition-colors">
                      <Download size={16} />
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Card Footer Actions */}
        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-medium text-[11px]">
              {isRead ? (
                <span className="flex items-center gap-1 text-slate-400">
                  <CheckCheck size={13} className="text-emerald-500" /> Lu
                </span>
              ) : (
                <span className="text-blue-600 font-bold">Nouveau message</span>
              )}
            </span>

            {isLongContent && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsReaderModalOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <BookOpen size={12} />
                <span>Lecture complète</span>
              </button>
            )}
          </div>

          <Link
            href={sourceHref}
            className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-blue-600 transition-colors text-xs"
          >
            <span>Voir la page officielle</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* Full Reader Modal for Deep Reading */}
      {isReaderModalOpen && (
        <div
          onClick={() => setIsReaderModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 my-8 shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-6"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <Avatar src={sourceLogo} firstName={sourceName} size="lg" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{sourceName}</h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                    <Clock size={12} /> {formatRelativeDate(post.publishedAt || post.createdAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReaderModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Title and Category */}
            <div className="space-y-2">
              <Badge variant={tConf.badgeVariant} className="text-xs py-0.5 px-2.5 font-bold">
                {tConf.label}
              </Badge>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                {post.title}
              </h2>
            </div>

            {/* Complete Body Content */}
            <div className="text-sm sm:text-base text-slate-800 whitespace-pre-line leading-relaxed font-normal">
              {post.content}
            </div>

            {/* Media Gallery in Reader View */}
            {images.length > 0 && (
              <div className="space-y-3 pt-2">
                {images.map((img, idx) => (
                  <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img src={img.url} alt={img.name || post.title} className="w-full object-cover max-h-[500px]" />
                  </div>
                ))}
              </div>
            )}

            {videos.length > 0 && (
              <div className="space-y-3 pt-2">
                {videos.map((vid, idx) => (
                  <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200 bg-black aspect-video flex items-center justify-center">
                    <video src={vid.url} controls className="w-full h-full object-contain" />
                  </div>
                ))}
              </div>
            )}

            {files.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Documents téléchargeables
                </p>
                {files.map((file, idx) => (
                  <a
                    key={idx}
                    href={file.url}
                    download={file.name || "ressource"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                        <FileText size={16} />
                      </div>
                      <span>{file.name || "Télécharger la pièce jointe"}</span>
                    </div>
                    <Download size={16} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                  </a>
                ))}
              </div>
            )}

            {/* Modal Footer */}
            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <Link href={sourceHref} className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1">
                Visiter la page de {sourceName} <ArrowUpRight size={13} />
              </Link>
              <button
                type="button"
                onClick={() => setIsReaderModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Post Modal (Dialog) */}
      {isEditing && (
        <div
          onClick={() => setIsEditing(false)}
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
                onClick={() => setIsEditing(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-2">
              <PostForm
                mode="edit"
                post={post}
                pageType={post.pageType as any}
                pageId={post.institutionId || post.clubId || ""}
                pageName={sourceName}
                pageLogo={sourceLogo}
                onSuccess={(updated) => {
                  if (updated) {
                    setPost((prev) => ({ ...prev, ...updated }));
                  }
                  setIsEditing(false);
                }}
                onCancel={() => setIsEditing(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Fullscreen Image View */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X size={24} />
          </button>
          <img
            src={selectedImage}
            alt="Image agrandie"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
          />
        </div>
      )}
    </>
  );
}
