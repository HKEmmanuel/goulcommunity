"use client";

import { useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  Image as ImageIcon,
  Video,
  FileText,
  Paperclip,
  X,
  Send,
  BellRing,
  Loader2,
  Sparkles,
  Link as LinkIcon,
  Plus,
  Save,
  CheckCircle2,
  FileIcon,
  HelpCircle,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { toast } from "sonner";

export interface MediaItem {
  url: string;
  type: "image" | "video" | "file";
  name?: string;
  size?: number;
}

export interface PostData {
  id?: string;
  title: string;
  content: string;
  image?: string | null;
  type: string;
  status: "PUBLISHED" | "DRAFT";
  notifySubscribers?: boolean;
}

interface PostFormProps {
  pageType?: "INSTITUTION" | "CLUB";
  pageId?: string;
  pageName?: string;
  pageLogo?: string | null;
  post?: any; // If provided, enters edit mode
  mode?: "create" | "edit";
  onSuccess?: (post?: any) => void;
  onCancel?: () => void;
}

const POST_TYPES = [
  { value: "NEWS", label: "Actualité générale", desc: "Informations quotidiennes et nouveautés" },
  { value: "ANNOUNCEMENT", label: "Annonce officielle", desc: "Communiqués d'importance majeure" },
  { value: "EVENT", label: "Événement / Conférence", desc: "Activités, rencontres, webinaires" },
  { value: "PRACTICAL", label: "Information pratique", desc: "Rappels, démarches administratives" },
  { value: "OFFICIAL", label: "Communication de la Direction", desc: "Directoire, Bureau exécutif" },
];

export default function PostForm({
  pageType = "CLUB",
  pageId = "",
  pageName,
  pageLogo,
  post,
  mode = "create",
  onSuccess,
  onCancel,
}: PostFormProps) {
  const { data: session } = useSession();
  const user = session?.user as any;

  const isEditing = mode === "edit" || !!post?.id;

  const [title, setTitle] = useState(post?.title || "");
  const [content, setContent] = useState(post?.content || "");
  const [type, setType] = useState<string>(post?.type || "NEWS");
  const [status, setStatus] = useState<"PUBLISHED" | "DRAFT">(post?.status || "PUBLISHED");
  const [notifySubscribers, setNotifySubscribers] = useState(true);

  // Multi-media state
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [urlType, setUrlType] = useState<"image" | "video">("image");

  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Refs for hidden inputs
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize media from existing post if editing
  useEffect(() => {
    if (post) {
      setTitle(post.title || "");
      setContent(post.content || "");
      setType(post.type || "NEWS");
      setStatus(post.status === "DRAFT" ? "DRAFT" : "PUBLISHED");

      if (post.image) {
        const trimmed = post.image.trim();
        if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
          try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) {
              setMediaItems(parsed);
              return;
            }
          } catch {}
        }
        setMediaItems([{ url: post.image, type: "image", name: "Image jointe" }]);
      } else {
        setMediaItems([]);
      }
    }
  }, [post]);

  // File upload handler
  //
  // Deux chemins :
  //  - petit fichier → proxy BFF (`/api/uploads`), le jeton reste côté serveur ;
  //  - fichier volumineux → téléversement direct vers l'API avec un jeton court,
  //    car le proxy serverless de Vercel refuse les corps > ~4,5 Mo (vidéos).
  const MAX_UPLOAD_MB = 20;
  const MAX_PROXY_MB = 3.5;
  const ACCEPTED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/svg+xml",
    "application/pdf",
    "video/mp4",
    "video/webm",
  ];

  const uploadOne = async (
    file: File,
    preferredType?: "image" | "video" | "file",
  ): Promise<MediaItem> => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      throw new Error(
        `« ${file.name} » : format non pris en charge (images, PDF, MP4 ou WebM attendus).`,
      );
    }

    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      throw new Error(`« ${file.name} » dépasse ${MAX_UPLOAD_MB} Mo.`);
    }

    const formData = new FormData();
    formData.append("file", file);

    const direct = async () => {
      const tokenResponse = await fetch("/api/uploads/token", { method: "POST" });

      if (!tokenResponse.ok) {
        throw new Error("Téléversement indisponible : reconnectez-vous et réessayez.");
      }

      const { token } = await tokenResponse.json();
      const config = await fetch("/api/config").then((response) => response.json());

      const response = await fetch(`${config.apiBaseUrl}/uploads`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const first = payload?.errors ? (Object.values(payload.errors).flat()[0] as string) : null;
        throw new Error(first || payload?.message || "Téléversement refusé.");
      }

      return payload;
    };

    let payload: any;

    if (file.size > MAX_PROXY_MB * 1024 * 1024) {
      payload = await direct();
    } else {
      const response = await fetch("/api/uploads", { method: "POST", body: formData });

      // 413 = limite de taille du proxy : on bascule sur l'envoi direct.
      if (response.status === 413) {
        payload = await direct();
      } else {
        payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          const first = payload?.errors ? (Object.values(payload.errors).flat()[0] as string) : null;
          throw new Error(first || payload?.message || "Téléversement refusé.");
        }
      }
    }

    return {
      url: payload.url,
      type: preferredType || payload.type,
      name: payload.name ?? file.name,
      size: payload.size ?? file.size,
    };
  };

  const handleFileUpload = async (files: FileList | null, preferredType?: "image" | "video" | "file") => {
    if (!files || files.length === 0) return;

    setIsUploading(true);

    try {
      const uploaded: MediaItem[] = [];

      for (const file of Array.from(files)) {
        uploaded.push(await uploadOne(file, preferredType));
      }

      setMediaItems((prev) => [...prev, ...uploaded]);
      toast.success(`${uploaded.length} ressource(s) ajoutée(s) !`);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors du téléversement");
    } finally {
      setIsUploading(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
      if (videoInputRef.current) videoInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Add media by external URL
  const handleAddCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;

    setMediaItems((prev) => [
      ...prev,
      {
        url: customUrl.trim(),
        type: urlType,
        name: urlType === "image" ? "Image externe" : "Vidéo externe",
      },
    ]);
    setCustomUrl("");
    setShowUrlInput(false);
    toast.success("Média ajouté par URL !");
  };

  const removeMedia = (index: number) => {
    setMediaItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Veuillez saisir un titre pour votre publication");
      return;
    }
    if (!content.trim()) {
      toast.error("Veuillez rédiger le corps du message");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        type,
        status,
        notifySubscribers: !isEditing ? notifySubscribers : false,
        media: mediaItems,
        image: mediaItems.find((m) => m.type === "image")?.url || null,
        pageType,
        pageId,
      };

      let res: Response;
      if (isEditing) {
        res = await fetch(`/api/posts/${post.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Une erreur est survenue");

      toast.success(
        isEditing
          ? "Publication modifiée avec succès !"
          : status === "PUBLISHED"
          ? "Publication partagée avec succès !"
          : "Brouillon sauvegardé avec succès"
      );

      if (!isEditing) {
        setTitle("");
        setContent("");
        setMediaItems([]);
        setStatus("PUBLISHED");
      }

      onSuccess?.(data.post);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'enregistrement");
    } finally {
      setIsSubmitting(false);
    }
  };

  const images = mediaItems.filter((m) => m.type === "image");
  const videos = mediaItems.filter((m) => m.type === "video");
  const documents = mediaItems.filter((m) => m.type === "file");

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden transition-all duration-200">
      {/* Hidden file pickers */}
      <input
        ref={imageInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileUpload(e.target.files, "image")}
      />
      <input
        ref={videoInputRef}
        type="file"
        multiple
        accept="video/*"
        className="hidden"
        onChange={(e) => handleFileUpload(e.target.files, "video")}
      />
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
        className="hidden"
        onChange={(e) => handleFileUpload(e.target.files, "file")}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-5">
        {/* Author Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <Avatar
              src={pageLogo || user?.avatar}
              firstName={pageName || user?.firstName || "U"}
              size="md"
              className="ring-2 ring-blue-500/20"
            />
            <div>
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span>{pageName || `${user?.firstName || ""} ${user?.lastName || ""}`}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {pageType === "INSTITUTION" ? "Établissement" : "Club"}
                </span>
              </p>
              <p className="text-[11px] text-slate-400">
                {isEditing ? "Modification de la publication" : `Rédigé par ${user?.firstName || "Vous"}`}
              </p>
            </div>
          </div>

          {/* Status selector */}
          <div className="flex items-center gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="PUBLISHED">Publier immédiatement</option>
              <option value="DRAFT">Enregistrer comme brouillon</option>
            </select>
          </div>
        </div>

        {/* Form Fields : Combination of Old Structure + New Social Ease */}
        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Titre de la publication <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Ouverture des inscriptions, Tournoi annuel, Annonce importante..."
              className="w-full text-sm font-semibold text-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-400"
            />
          </div>

          {/* Type of Content */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Type de contenu
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {POST_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center">
              <p className="text-[11px] text-slate-400 italic pt-4">
                {POST_TYPES.find((t) => t.value === type)?.desc}
              </p>
            </div>
          </div>

          {/* Content / Message */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Corps du message / Détails <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              placeholder="Détaillez votre annonce, l'ordre du jour, les horaires, le lieu ou les consignes à suivre..."
              className="w-full text-sm text-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-400 resize-y leading-relaxed"
            />
          </div>
        </div>

        {/* Optional Add by External URL (From Old Logic) */}
        {showUrlInput && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <LinkIcon size={14} className="text-blue-600" /> Ajouter un média par URL web
              </span>
              <button
                type="button"
                onClick={() => setShowUrlInput(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={urlType}
                onChange={(e) => setUrlType(e.target.value as any)}
                className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700"
              >
                <option value="image">Image</option>
                <option value="video">Vidéo</option>
              </select>
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleAddCustomUrl}
                className="text-xs h-9"
              >
                Ajouter
              </Button>
            </div>
          </div>
        )}

        {/* Media Preview Area (Modern Social Media Style) */}
        {mediaItems.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#FF5A1F]" />
                Ressources et médias attachés ({mediaItems.length})
              </span>
              <button
                type="button"
                onClick={() => setMediaItems([])}
                className="text-[11px] text-rose-500 hover:underline cursor-pointer"
              >
                Tout retirer
              </button>
            </div>

            {/* Images Grid */}
            {images.length > 0 && (
              <div
                className={`grid gap-2 rounded-2xl overflow-hidden border border-slate-200 ${
                  images.length === 1
                    ? "grid-cols-1"
                    : images.length === 2
                    ? "grid-cols-2"
                    : images.length === 3
                    ? "grid-cols-3"
                    : "grid-cols-2 sm:grid-cols-4"
                }`}
              >
                {images.map((img, idx) => (
                  <div key={idx} className="relative group bg-slate-100 aspect-video overflow-hidden">
                    <img
                      src={img.url}
                      alt={img.name || `Image ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={() => removeMedia(mediaItems.indexOf(img))}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm"
                      title="Retirer cette image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Videos List */}
            {videos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {videos.map((vid, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 bg-black aspect-video flex items-center justify-center group">
                    <video
                      src={vid.url}
                      controls
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => removeMedia(mediaItems.indexOf(vid))}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm z-10"
                      title="Retirer cette vidéo"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Documents List */}
            {documents.length > 0 && (
              <div className="space-y-2">
                {documents.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                        <FileIcon size={16} />
                      </div>
                      <div className="truncate">
                        <p className="font-semibold truncate">{doc.name || "Document"}</p>
                        {doc.size && (
                          <p className="text-[10px] text-slate-400">
                            {(doc.size / 1024 / 1024).toFixed(2)} Mo
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMedia(mediaItems.indexOf(doc))}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Retirer ce document"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Upload Loader Indicator */}
        {isUploading && (
          <div className="flex items-center justify-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700 font-semibold animate-pulse">
            <Loader2 size={16} className="animate-spin" />
            <span>Téléversement de vos ressources en cours...</span>
          </div>
        )}

        {/* Notification Banner (Old Logic Feature) */}
        {!isEditing && (
          <div className="flex items-center gap-2.5 p-3.5 bg-[#FFF7ED] rounded-xl border border-[#FED7AA]">
            <input
              type="checkbox"
              id="notify-subscribers"
              checked={notifySubscribers}
              onChange={(e) => setNotifySubscribers(e.target.checked)}
              className="accent-[#FF5A1F] w-4 h-4 cursor-pointer rounded"
            />
            <label
              htmlFor="notify-subscribers"
              className="text-xs text-[#92400E] font-medium cursor-pointer flex items-center gap-1.5 select-none"
            >
              <BellRing size={15} className="text-[#FF5A1F]" />
              Envoyer une notification immédiate à tous les abonnés de cette page
            </label>
          </div>
        )}

        {/* Toolbar & Final Actions */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Media Attach Tools */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer border border-slate-200/60"
            >
              <ImageIcon size={15} className="text-emerald-500" />
              <span>Photo</span>
            </button>

            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer border border-slate-200/60"
            >
              <Video size={15} className="text-blue-500" />
              <span>Vidéo</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer border border-slate-200/60"
            >
              <Paperclip size={15} className="text-orange-500" />
              <span>Document</span>
            </button>

            <button
              type="button"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <LinkIcon size={14} />
              <span>Lien URL</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 justify-end">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCancel}
                className="text-xs"
              >
                Annuler
              </Button>
            )}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={isSubmitting || isUploading}
              className="gap-2 px-5 shadow-sm"
            >
              {isEditing ? (
                <>
                  <Save size={14} />
                  <span>Enregistrer les modifications</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>{status === "PUBLISHED" ? "Publier l'annonce" : "Sauvegarder le brouillon"}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
