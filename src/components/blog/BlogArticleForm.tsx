"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  FileText,
  ImagePlus,
  Loader2,
  Save,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { BlogArticle } from "@/lib/api/types";

/**
 * Éditeur d'article.
 *
 * Les appels passent par `fetch` et non par `lib/api/endpoints` : ce module est un
 * composant client, et `endpoints` dépend de `next/headers` (serveur uniquement).
 */

const CATEGORY_SUGGESTIONS = [
  "Vie du réseau",
  "Orientation",
  "Conseils",
  "Actualités",
  "Événements",
  "International",
  "Bourses",
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface BlogArticleFormProps {
  article?: BlogArticle;
}

export default function BlogArticleForm({ article }: BlogArticleFormProps) {
  const router = useRouter();
  const isEdit = Boolean(article?.id);

  const [title, setTitle] = useState(article?.title ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [category, setCategory] = useState(article?.category ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [coverImage, setCoverImage] = useState(article?.coverImage ?? "");
  const [tags, setTags] = useState((article?.tags ?? []).join(", "));

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const effectiveSlug = useMemo(() => (slugTouched ? slug : slugify(title)), [slug, slugTouched, title]);

  const payload = (status: "DRAFT" | "PUBLISHED") => ({
    title: title.trim(),
    slug: effectiveSlug || undefined,
    category: category.trim() || null,
    excerpt: excerpt.trim() || null,
    content: content.trim(),
    coverImage: coverImage.trim() || null,
    tags: tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    status,
  });

  const save = async (status: "DRAFT" | "PUBLISHED") => {
    if (title.trim().length < 3) {
      toast.error("Le titre doit faire au moins 3 caractères.");
      return;
    }

    if (content.trim().length < 10) {
      toast.error("Le contenu doit faire au moins 10 caractères.");
      return;
    }

    setSaving(true);

    try {
      const editing = isEdit && article;
      const response = await fetch(
        editing ? `/api/admin/blog-articles/${article!.id}` : "/api/admin/blog-articles",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload(status)),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const firstError = data?.errors
          ? Object.values(data.errors as Record<string, string[]>).flat()[0]
          : data?.message;

        toast.error(firstError || "Enregistrement impossible.");
        return;
      }

      if (editing) {
        toast.success(status === "PUBLISHED" ? "Article publié." : "Brouillon enregistré.");
      } else {
        toast.success(status === "PUBLISHED" ? "Article publié." : "Brouillon créé.");
        router.replace(`/admin/blog/${data.article.id}`);
      }

      router.refresh();
    } catch {
      toast.error("Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!article) return;
    if (!window.confirm("Supprimer définitivement cet article ?")) return;

    try {
      const response = await fetch(`/api/admin/blog-articles/${article.id}`, { method: "DELETE" });

      if (!response.ok) {
        toast.error("Suppression impossible.");
        return;
      }

      toast.success("Article supprimé.");
      router.push("/admin/blog");
      router.refresh();
    } catch {
      toast.error("Suppression impossible.");
    }
  };

  const uploadCover = async (file: File) => {
    setUploading(true);

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/uploads", { method: "POST", body: form });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Envoi refusé.");
        return;
      }

      setCoverImage(data.url);
      toast.success("Image envoyée.");
    } catch {
      toast.error("Envoi impossible.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const isPublished = article?.status === "PUBLISHED";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/blog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-700"
          >
            <ArrowLeft size={13} />
            Tous les articles
          </Link>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            {isEdit ? "Modifier l'article" : "Nouvel article"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {isEdit && article && (
            <Link
              href={`/blog/${article.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:border-blue-300"
            >
              <Eye size={13} />
              Aperçu
            </Link>
          )}
          {isEdit && (
            <Button
              variant="outline"
              size="sm"
              onClick={remove}
              className="gap-1.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
            >
              <Trash2 size={13} />
              Supprimer
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => save("DRAFT")}
            disabled={saving}
            className="gap-1.5 text-xs"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {isPublished ? "Repasser en brouillon" : "Enregistrer le brouillon"}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => save("PUBLISHED")}
            disabled={saving}
            className="gap-1.5 text-xs"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {isPublished ? "Mettre à jour" : "Publier"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Rédaction */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Titre *</label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ex : Les bourses d'études 2026-2027"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Adresse de l&apos;article
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-mono">/blog/</span>
                <input
                  value={effectiveSlug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(slugify(event.target.value));
                  }}
                  placeholder="adresse-de-larticle"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                />
                {!slugTouched && (
                  <span className="text-[10px] text-slate-400">généré depuis le titre</span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chapeau / extrait</label>
              <textarea
                value={excerpt}
                onChange={(event) => setExcerpt(event.target.value)}
                rows={2}
                maxLength={400}
                placeholder="Résumé affiché sur la liste (laisser vide pour le générer depuis le contenu)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Contenu *</label>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={18}
                placeholder={"Rédigez l'article. Une ligne vide sépare deux paragraphes."}
                className="w-full px-3 py-3 rounded-xl border border-slate-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                {content.trim().length} caractère(s) · une ligne vide crée un nouveau paragraphe
              </p>
            </div>
          </div>
        </div>

        {/* Réglages */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <FileText size={13} />
              Publication
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Catégorie</label>
              <input
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                list="blog-categories"
                placeholder="Ex : Orientation"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              />
              <datalist id="blog-categories">
                {CATEGORY_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mots-clés (séparés par des virgules)
              </label>
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="bourses, orientation"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              />
            </div>

            <div className="text-[11px] text-slate-500 space-y-1">
              <p>
                Statut :{" "}
                <strong className={isPublished ? "text-emerald-700" : "text-amber-700"}>
                  {isPublished ? "Publié" : "Brouillon"}
                </strong>
              </p>
              {article?.publishedAt && (
                <p>Publié le {new Date(article.publishedAt).toLocaleDateString("fr-FR")}</p>
              )}
              {isPublished && (
                <p className="flex items-center gap-1 text-slate-400">
                  <Undo2 size={11} />
                  « Repasser en brouillon » le retire du blog.
                </p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <ImagePlus size={13} />
              Image de couverture
            </h2>

            {coverImage ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverImage}
                  alt=""
                  className="w-full aspect-[16/9] object-cover rounded-xl border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => setCoverImage("")}
                  className="text-[11px] font-bold text-rose-600 hover:underline"
                >
                  Retirer l&apos;image
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                Aucune image. Sans couverture, la carte affiche uniquement le texte.
              </p>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) uploadCover(file);
              }}
              className="w-full text-[11px] text-slate-700 file:mr-2 file:px-2.5 file:py-1.5 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold file:cursor-pointer"
            />
            {uploading && (
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Loader2 size={11} className="animate-spin" />
                Envoi en cours…
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
