import Link from "next/link";
import { ArrowUpRight, CalendarDays, Eye, FolderOpen } from "lucide-react";
import type { BlogArticle } from "@/lib/api/types";
import { formatRelativeDate } from "@/lib/utils";

/**
 * Carte d'article du blog éditorial (composant serveur, aucune action de gestion).
 */
export default function ArticleCard({ article }: { article: BlogArticle }) {
  const date = article.publishedAt ?? article.createdAt ?? null;

  return (
    <article className="h-full">
      <Link
        href={`/blog/${article.slug}`}
        className="group flex h-full flex-col bg-white rounded-2xl border border-slate-200 shadow-2xs hover:border-blue-300 hover:shadow-md transition-all overflow-hidden"
      >
        {article.coverImage && (
          <div className="aspect-[16/9] overflow-hidden bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.coverImage}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
          </div>
        )}

        <div className="flex flex-col gap-2.5 p-5 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            {article.category && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                <FolderOpen size={10} />
                {article.category}
              </span>
            )}
            {date && (
              <span className="text-[11px] text-slate-400 font-medium inline-flex items-center gap-1">
                <CalendarDays size={11} />
                {formatRelativeDate(date)}
              </span>
            )}
          </div>

          <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-blue-700 transition-colors line-clamp-2">
            {article.title}
          </h3>

          <p className="text-xs text-slate-500 leading-relaxed line-clamp-3 flex-1">
            {article.excerpt ?? ""}
          </p>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-[11px] font-semibold text-slate-600 truncate">
              {article.author ? `${article.author.firstName} ${article.author.lastName}` : "La rédaction"}
            </span>

            <span className="flex items-center gap-3 text-[11px] text-slate-400 shrink-0">
              <span className="inline-flex items-center gap-0.5">
                <Eye size={11} />
                {article.viewCount}
              </span>
              <span className="font-bold text-blue-600 inline-flex items-center gap-0.5">
                Lire
                <ArrowUpRight size={12} />
              </span>
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
