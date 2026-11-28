"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Send,
  Trash2,
  Search,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { BlogArticle } from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

/** Liste de rédaction : appels `fetch` car `lib/api/endpoints` dépend de `next/headers`. */

export default function AdminBlogPage() {
  const router = useRouter();

  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [stats, setStats] = useState({ drafts: 0, published: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const params = new URLSearchParams();

      if (search.trim()) params.set("q", search.trim());
      if (status) params.set("status", status);

      const response = await fetch(`/api/admin/blog-articles?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Chargement impossible.");
        return;
      }

      setArticles(data.articles ?? []);
      setStats(data.stats ?? { drafts: 0, published: 0, total: 0 });
    } catch {
      toast.error("Chargement impossible.");
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);

    return () => clearTimeout(timer);
  }, [load, search]);

  const toggleStatus = async (article: BlogArticle) => {
    setBusyId(article.id);

    try {
      const response = await fetch(`/api/admin/blog-articles/${article.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: article.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
        }),
      });

      if (!response.ok) {
        toast.error("Mise à jour impossible.");
        return;
      }

      toast.success(article.status === "PUBLISHED" ? "Article dépublié." : "Article publié.");
      load();
      router.refresh();
    } catch {
      toast.error("Mise à jour impossible.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (article: BlogArticle) => {
    if (!window.confirm(`Supprimer « ${article.title} » ?`)) return;

    setBusyId(article.id);

    try {
      const response = await fetch(`/api/admin/blog-articles/${article.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        toast.error("Suppression impossible.");
        return;
      }

      toast.success("Article supprimé.");
      load();
      router.refresh();
    } catch {
      toast.error("Suppression impossible.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <FileText size={22} className="text-[#1E3A5F]" />
            Blog
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Rédigez et publiez les articles du blog. Ils sont indépendants des publications
            des établissements et des clubs.
          </p>
        </div>

        <Link href="/admin/blog/nouveau">
          <Button variant="primary" size="sm" className="gap-1.5 text-xs">
            <Plus size={14} />
            Nouvel article
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Articles", value: stats.total, tone: "text-slate-900" },
          { label: "Publiés", value: stats.published, tone: "text-emerald-700" },
          { label: "Brouillons", value: stats.drafts, tone: "text-amber-700" },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-slate-200 px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
              {card.label}
            </p>
            <p className={`text-2xl font-black ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un article…"
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
          />
        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
        >
          <option value="">Tous les statuts</option>
          <option value="PUBLISHED">Publiés</option>
          <option value="DRAFT">Brouillons</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 size={14} className="animate-spin" />
            Chargement…
          </div>
        ) : articles.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileText size={34} className="mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">Aucun article</p>
            <p className="text-xs text-slate-500">
              Rédigez le premier article du blog.
            </p>
            <Link href="/admin/blog/nouveau">
              <Button variant="primary" size="sm" className="gap-1.5 text-xs mt-2">
                <Plus size={13} />
                Nouvel article
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {articles.map((article) => (
              <div
                key={article.id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/70"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        article.status === "PUBLISHED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {article.status === "PUBLISHED" ? "Publié" : "Brouillon"}
                    </span>
                    {article.category && (
                      <span className="text-[10px] font-semibold text-slate-500">
                        {article.category}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/admin/blog/${article.id}`}
                    className="block font-bold text-sm text-slate-900 hover:text-blue-700 truncate mt-0.5"
                  >
                    {article.title}
                  </Link>

                  <p className="text-[11px] text-slate-500">
                    {article.publishedAt ? `Publié le ${formatDate(article.publishedAt)}` : "Non publié"}
                    {" · "}
                    {article.author
                      ? `${article.author.firstName} ${article.author.lastName}`
                      : "—"}
                    {" · "}
                    {article.viewCount} lecture(s)
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {article.status === "PUBLISHED" && (
                    <Link
                      href={`/blog/${article.slug}`}
                      target="_blank"
                      title="Voir sur le blog"
                      className="p-2 rounded-lg text-slate-400 hover:text-blue-700 hover:bg-blue-50"
                    >
                      <Eye size={14} />
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleStatus(article)}
                    disabled={busyId === article.id}
                    title={article.status === "PUBLISHED" ? "Dépublier" : "Publier"}
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
                  >
                    {article.status === "PUBLISHED" ? <Undo2 size={14} /> : <Send size={14} />}
                  </button>

                  <Link
                    href={`/admin/blog/${article.id}`}
                    title="Modifier"
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                  >
                    <Pencil size={14} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => remove(article)}
                    disabled={busyId === article.id}
                    title="Supprimer"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
