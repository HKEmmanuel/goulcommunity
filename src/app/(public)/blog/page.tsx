import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Newspaper, PenLine, Search } from "lucide-react";
import { blogApi } from "@/lib/api/endpoints";
import ArticleCard from "@/components/blog/ArticleCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog — articles et analyses",
  description:
    "Le blog de GOULCOMMUNITY : actualités du réseau, conseils d'orientation, vie des campus et analyses sur l'enseignement supérieur.",
};

const PER_PAGE = 12;

interface PageProps {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}

export default async function BlogPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const q = (params.q ?? "").trim();
  const category = (params.category ?? "").trim();
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const [{ articles, total, lastPage }, { categories }] = await Promise.all([
    blogApi
      .list({ q: q || undefined, category: category || undefined, page, per_page: PER_PAGE })
      .catch(() => ({ articles: [], total: 0, page: 1, perPage: PER_PAGE, lastPage: 1 })),
    blogApi.categories().catch(() => ({ categories: [] })),
  ]);

  const pageHref = (target: number) => {
    const query = new URLSearchParams();

    if (q) query.set("q", q);
    if (category) query.set("category", category);
    if (target > 1) query.set("page", String(target));

    return `/blog${query.toString() ? `?${query}` : ""}`;
  };

  const categoryHref = (value: string) => {
    const query = new URLSearchParams();

    if (q) query.set("q", q);
    if (value) query.set("category", value);

    return `/blog${query.toString() ? `?${query}` : ""}`;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
          <Newspaper size={12} />
          Le blog
        </span>
        <h1 className="text-3xl font-black text-slate-900">Articles &amp; analyses</h1>
        <p className="text-sm text-slate-500 max-w-2xl">
          Actualités du réseau, conseils d&apos;orientation, vie des campus et analyses sur
          l&apos;enseignement supérieur — rédigés par la rédaction.
        </p>
      </header>

      <div className="space-y-3">
        <form action="/blog" method="get" className="flex items-center gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Rechercher un article…"
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            Rechercher
          </button>
        </form>

        {categories.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <Link
              href={categoryHref("")}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                category === ""
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
              }`}
            >
              Toutes
            </Link>
            {categories.map((item) => (
              <Link
                key={item.name}
                href={categoryHref(item.name)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  category === item.name
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                }`}
              >
                {item.name}
                <span className="ml-1 opacity-60">({item.count})</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        <strong className="text-slate-900">{total}</strong> article(s)
        {q ? ` pour « ${q} »` : ""}
      </p>

      {articles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <PenLine size={36} className="mx-auto text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">Aucun article pour le moment</p>
          <p className="text-xs text-slate-500">
            {q || category
              ? "Essayez un autre mot-clé ou retirez les filtres."
              : "Les articles rédigés par la rédaction apparaîtront ici dès leur publication."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}

      {lastPage > 1 && (
        <nav className="flex items-center justify-center gap-2 pt-2" aria-label="Pagination">
          <Link
            href={pageHref(Math.max(1, page - 1))}
            aria-disabled={page === 1}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-xs font-semibold ${
              page === 1
                ? "text-slate-300 border-slate-100 pointer-events-none"
                : "text-slate-700 border-slate-200 hover:border-blue-300"
            }`}
          >
            <ArrowLeft size={13} />
            Précédent
          </Link>

          <span className="text-xs text-slate-500 px-2">
            Page {page} / {lastPage}
          </span>

          <Link
            href={pageHref(Math.min(lastPage, page + 1))}
            aria-disabled={page >= lastPage}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-xs font-semibold ${
              page >= lastPage
                ? "text-slate-300 border-slate-100 pointer-events-none"
                : "text-slate-700 border-slate-200 hover:border-blue-300"
            }`}
          >
            Suivant
            <ArrowRight size={13} />
          </Link>
        </nav>
      )}
    </div>
  );
}
