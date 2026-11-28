"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import BlogArticleForm from "@/components/blog/BlogArticleForm";
import type { BlogArticle } from "@/lib/api/types";

export default function EditBlogArticlePage() {
  const params = useParams<{ id: string }>();
  const [article, setArticle] = useState<BlogArticle | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/admin/blog-articles/${params.id}`)
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Article introuvable.");
        }

        if (!cancelled) setArticle(data.article);
      })
      .catch((exception: Error) => {
        if (!cancelled) setError(exception.message);
      });

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (error) {
    return (
      <div className="p-10 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700">{error}</p>
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
        >
          <ArrowLeft size={13} />
          Retour à la liste
        </Link>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
        <Loader2 size={14} className="animate-spin" />
        Chargement de l&apos;article…
      </div>
    );
  }

  return <BlogArticleForm article={article} />;
}
