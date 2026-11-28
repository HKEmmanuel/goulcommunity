import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Eye, FolderOpen } from "lucide-react";
import { blogApi } from "@/lib/api/endpoints";
import { formatDate } from "@/lib/utils";
import type { BlogArticle } from "@/lib/api/types";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function loadArticle(slug: string): Promise<BlogArticle | null> {
  try {
    const { article } = await blogApi.get(slug);

    return article;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await loadArticle(slug);

  if (!article) {
    return { title: "Article introuvable" };
  }

  return {
    title: article.title,
    description: article.excerpt ?? article.content?.slice(0, 160),
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = await loadArticle(slug);

  if (!article) {
    notFound();
  }

  const paragraphs = (article.content ?? "")
    .split(/\n{2,}|\r\n\r\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-700"
      >
        <ArrowLeft size={13} />
        Tous les articles
      </Link>

      <header className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          {article.category && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
              <FolderOpen size={11} />
              {article.category}
            </span>
          )}
          {article.publishedAt && (
            <span className="text-xs text-slate-400 inline-flex items-center gap-1">
              <CalendarDays size={12} />
              {formatDate(article.publishedAt)}
            </span>
          )}
          <span className="text-xs text-slate-400 inline-flex items-center gap-1">
            <Eye size={12} />
            {article.viewCount} lecture(s)
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
          {article.title}
        </h1>

        {article.author && (
          <div className="flex items-center gap-2.5 pt-1">
            {article.author.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={article.author.avatar}
                alt=""
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[11px] font-bold text-slate-500">
                {article.author.firstName?.[0]}
                {article.author.lastName?.[0]}
              </div>
            )}
            <p className="text-xs text-slate-600">
              Par{" "}
              <span className="font-bold text-slate-800">
                {article.author.firstName} {article.author.lastName}
              </span>
            </p>
          </div>
        )}
      </header>

      {article.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.coverImage}
          alt=""
          className="w-full rounded-2xl border border-slate-200 object-cover"
        />
      )}

      <div className="space-y-4 text-[15px] leading-relaxed text-slate-700">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
      </div>

      {article.tags && article.tags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-2">
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft size={13} />
          Retour au blog
        </Link>
        <Link
          href="/etablissements"
          className="text-xs font-bold text-blue-700 hover:underline"
        >
          Explorer l&apos;annuaire
        </Link>
      </div>
    </article>
  );
}
