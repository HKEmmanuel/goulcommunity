import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api/config";
import { clubsApi, institutionsApi, postsApi } from "@/lib/api/endpoints";
import type { Club, Institution } from "@/lib/api/types";
import PostForm from "@/components/posts/PostForm";
import ManagerPublicationsList from "@/components/posts/ManagerPublicationsList";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Newspaper, PlusCircle } from "lucide-react";

interface PageProps {
  params: Promise<{ pageType: string; slug: string }>;
}

export default async function ManagerPublicationsPage({ params }: PageProps) {
  const { pageType, slug } = await params;
  const upperType = pageType.toUpperCase() as "INSTITUTION" | "CLUB";

  // Fetch the page entity (the API accepts either a slug or an id).
  let page: Institution | Club;
  try {
    page = upperType === "INSTITUTION"
      ? (await institutionsApi.get(slug)).institution
      : (await clubsApi.get(slug)).club;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  // `scope=manage` returns every status (drafts included). The API checks
  // PUBLISH_POST on this exact page before returning them.
  const perPage = 100;
  const { posts } = await postsApi.byPage(upperType, page.id, {
    per_page: perPage,
    scope: "manage",
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Newspaper size={24} className="text-[#F97316]" />
          Gestion des publications &amp; annonces
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Publiez des actualités ou envoyez des annonces directes aux abonnés de {page.name}.
        </p>
      </div>

      {/* Create form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <PlusCircle size={18} className="text-[#202A8D]" />
            Créer une nouvelle publication
          </CardTitle>
          <CardDescription>
            Votre publication apparaîtra instantanément dans le fil personnalisé de vos abonnés.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PostForm pageType={upperType} pageId={page.id} pageName={page.name} pageLogo={page.logo} />
        </CardContent>
      </Card>

      {/* Interactive Publications List with Edit & Delete */}
      <ManagerPublicationsList
        initialPosts={posts as any}
        pageType={upperType}
        pageId={page.id}
        pageName={page.name}
        pageLogo={page.logo}
        pageSlug={slug}
      />
    </div>
  );
}
