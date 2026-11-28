import { apiServer, apiServerOr } from "@/lib/api/server";
import type {
  Affiliation,
  BlogArticle,
  Category,
  Club,
  Institution,
  ManagedPage,
  Notification,
  Post,
  SessionUser,
  Subscription,
  TeamMember,
} from "@/lib/api/types";

/**
 * Typed functions for every API call the web client makes.
 *
 * Components never build URLs by hand: they call these helpers, so a change in
 * the API contract is a change in exactly one place.
 */

const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }

  const query = search.toString();

  return query ? `?${query}` : "";
};

export const institutionsApi = {
  list: (params: Record<string, string | number | boolean | undefined> = {}) =>
    apiServer<{ institutions: Institution[]; total: number }>(`/institutions${qs(params)}`, {
      anonymous: true,
    }),

  search: (q: string) =>
    apiServer<{ institutions: Pick<Institution, "id" | "name" | "slug" | "logo" | "city" | "country">[] }>(
      `/institutions/search${qs({ q })}`,
    ),

  get: (slug: string) =>
    apiServer<{ institution: Institution }>(`/institutions/${encodeURIComponent(slug)}`, {
      anonymous: true,
    }),

  /** Villes d'un pays ou d'un continent, les plus représentées d'abord. */
  cities: (params: { country?: string; continent?: string; limit?: number } = {}) =>
    apiServerOr<{
      scope: string;
      country: string | null;
      continent: string | null;
      cities: { name: string; count: number }[];
    }>(
      `/institutions/cities${qs({ country: params.country, continent: params.continent, limit: params.limit ?? 300 })}`,
      { scope: "ALL", country: params.country ?? null, continent: params.continent ?? null, cities: [] },
      { anonymous: true }
    ),

  /** Aggregations for the directory filters (server-side, SQL). */
  facets: () =>
    apiServerOr<{
      total: number;
      countries: { code: string; name?: string | null; continent?: string | null; count: number }[];
      continents: { code: string; name?: string | null; count: number }[];
      cities: { name: string; country: string; count: number }[];
      types: { code: string; count: number }[];
      domains: { name: string; count: number }[];
      programs: { code: string; count: number }[];
    }>(
      "/institutions/facets",
      { total: 0, countries: [], continents: [], cities: [], types: [], domains: [], programs: [] },
      { anonymous: true }
    ),

  update: (id: string, body: Record<string, unknown>) =>
    apiServer<{ institution: Institution }>(`/institutions/${id}`, { method: "PATCH", body }),

  /** Clubs asking to be attached to this institution (requires VALIDATE_AFFILIATION). */
  affiliations: (id: string) =>
    apiServerOr<{ pendingAffiliations: Affiliation[] }>(`/institutions/${id}/affiliations`, {
      pendingAffiliations: [],
    }),
};

export const clubsApi = {
  list: (params: Record<string, string | number | boolean | undefined> = {}) =>
    apiServer<{ clubs: Club[]; total: number }>(`/clubs${qs(params)}`, { anonymous: true }),

  get: (slug: string) =>
    apiServer<{ club: Club }>(`/clubs/${encodeURIComponent(slug)}`, { anonymous: true }),

  management: (id: string) => apiServer<{ club: Club }>(`/clubs/${id}/management`),

  create: (body: Record<string, unknown>) => apiServer<{ club: Club }>("/clubs", { method: "POST", body }),

  update: (id: string, body: Record<string, unknown>) =>
    apiServer<{ club: Club }>(`/clubs/${id}`, { method: "PATCH", body }),

  remove: (id: string) => apiServer<{ success: boolean }>(`/clubs/${id}`, { method: "DELETE" }),
};

export const categoriesApi = {
  list: (type?: "INSTITUTION" | "CLUB") =>
    apiServer<{ categories: Category[] }>(`/categories${qs({ type })}`, { anonymous: true }),
};

export const searchApi = {
  query: (q: string) =>
    apiServer<{ query: string; institutions: Institution[]; clubs: Club[]; total: number }>(
      `/search${qs({ q })}`,
      { anonymous: true },
    ),
};

/** Blog éditorial : articles de la plateforme, distincts des publications de pages. */
export const blogApi = {
  list: (params: { q?: string; category?: string; page?: number; per_page?: number } = {}) =>
    apiServerOr<{
      articles: BlogArticle[];
      total: number;
      page: number;
      perPage: number;
      lastPage: number;
    }>(
      `/blog-articles${qs({ ...params, per_page: params.per_page ?? 12 })}`,
      { articles: [], total: 0, page: 1, perPage: 12, lastPage: 1 },
      { anonymous: true }
    ),

  categories: () =>
    apiServerOr<{ categories: { name: string; count: number }[] }>(
      "/blog-articles/categories",
      { categories: [] },
      { anonymous: true }
    ),

  get: (slug: string) =>
    apiServer<{ article: BlogArticle }>(`/blog-articles/${encodeURIComponent(slug)}`, {
      anonymous: true,
    }),

  // ── Rédaction (super-administrateur) ──────────────────────────────────────
  adminList: (params: { q?: string; status?: string; page?: number; per_page?: number } = {}) =>
    apiServer<{
      articles: BlogArticle[];
      total: number;
      page: number;
      perPage: number;
      lastPage: number;
      stats: { drafts: number; published: number; total: number };
    }>(`/admin/blog-articles${qs({ ...params, per_page: params.per_page ?? 20 })}`),

  create: (body: Record<string, unknown>) =>
    apiServer<{ article: BlogArticle }>("/admin/blog-articles", { method: "POST", body }),

  adminGet: (id: string) =>
    apiServer<{ article: BlogArticle }>(`/admin/blog-articles/${id}`),

  update: (id: string, body: Record<string, unknown>) =>
    apiServer<{ article: BlogArticle }>(`/admin/blog-articles/${id}`, { method: "PATCH", body }),

  remove: (id: string) =>
    apiServer<{ success: boolean }>(`/admin/blog-articles/${id}`, { method: "DELETE" }),
};

export const postsApi = {
  byPage: (pageType: "INSTITUTION" | "CLUB", pageId: string, params: Record<string, string | number> = {}) =>
    apiServer<{ posts: Post[]; total: number }>(`/posts${qs({ pageType, pageId, ...params })}`),

  page: (params: Record<string, string | number>) =>
    apiServer<{ posts: Post[]; total: number }>(`/posts${qs(params)}`),

  get: (id: string) => apiServer<{ post: Post }>(`/posts/${id}`),

  create: (body: Record<string, unknown>) => apiServer<{ post: Post }>("/posts", { method: "POST", body }),

  update: (id: string, body: Record<string, unknown>) =>
    apiServer<{ post: Post }>(`/posts/${id}`, { method: "PATCH", body }),

  remove: (id: string) => apiServer<{ success: boolean }>(`/posts/${id}`, { method: "DELETE" }),
};

export const subscriptionsApi = {
  list: () => apiServer<{ subscriptions: Subscription[] }>("/subscriptions"),

  create: (pageType: "INSTITUTION" | "CLUB", pageId: string) =>
    apiServer<{ subscription: Subscription; message: string }>("/subscriptions", {
      method: "POST",
      body: { pageType, pageId },
    }),

  remove: (pageType: "INSTITUTION" | "CLUB", pageId: string) =>
    apiServer<{ success: boolean }>(`/subscriptions${qs({ pageType, pageId })}`, { method: "DELETE" }),

  /** Whether the current user follows this page. */
  isFollowing: async (pageType: "INSTITUTION" | "CLUB", pageId: string): Promise<boolean> => {
    const { subscriptions } = await apiServerOr<{ subscriptions: Subscription[] }>(
      "/subscriptions",
      { subscriptions: [] },
    );

    return subscriptions.some(
      (subscription) =>
        subscription.pageType === pageType &&
        (pageType === "INSTITUTION" ? subscription.institutionId === pageId : subscription.clubId === pageId),
    );
  },
};

export const feedApi = {
  list: (filter?: "unread" | "all") =>
    apiServer<{ posts: Post[]; total: number }>(`/feed${qs({ filter })}`),
};

export const notificationsApi = {
  list: () => apiServer<{ notifications: Notification[] }>("/notifications"),

  count: () => apiServerOr<{ count: number }>("/notifications/count", { count: 0 }),

  markRead: (postId: string) =>
    apiServer<{ success: boolean }>("/notifications/read", { method: "POST", body: { postId } }),

  markAllRead: () =>
    apiServer<{ success: boolean; count: number }>("/notifications/read", {
      method: "POST",
      body: { markAll: true },
    }),
};

export const teamApi = {
  list: (pageType: "INSTITUTION" | "CLUB", pageId: string) =>
    apiServer<{ team: TeamMember[]; assignableRoles: { id: string; key: string; name: string }[] }>(
      `/pages/${pageType}/${encodeURIComponent(pageId)}/roles`,
    ),

  assign: (pageType: "INSTITUTION" | "CLUB", pageId: string, email: string, roleKey: string) =>
    apiServer<{ assignment: TeamMember; message: string }>(
      `/pages/${pageType}/${encodeURIComponent(pageId)}/roles`,
      { method: "POST", body: { email, roleKey } },
    ),

  revoke: (pageType: "INSTITUTION" | "CLUB", pageId: string, userId: string) =>
    apiServer<{ success: boolean }>(
      `/pages/${pageType}/${encodeURIComponent(pageId)}/roles${qs({ userId })}`,
      { method: "DELETE" },
    ),
};

export const meApi = {
  profile: () => apiServer<{ user: SessionUser }>("/auth/me"),

  update: (body: Record<string, unknown>) =>
    apiServer<{ user: SessionUser; message: string }>("/auth/me", { method: "PATCH", body }),

  pages: () =>
    apiServerOr<{ pages: ManagedPage[]; isSuperAdmin: boolean; systemRole: string }>("/me/pages", {
      pages: [],
      isSuperAdmin: false,
      systemRole: "USER",
    }),
};

export const adminApi = {
  stats: () =>
    apiServer<{
      stats: {
        users: number;
        institutions: number;
        clubs: number;
        posts: number;
        pendingVerifications: number;
      };
      auditLogs: {
        id: string;
        action: string;
        targetType: string | null;
        targetId: string | null;
        meta?: Record<string, unknown> | null;
        createdAt: string | null;
        actor: { firstName: string; lastName: string; email: string } | null;
      }[];
    }>("/admin/stats"),

  users: (params: Record<string, string | number | undefined> = {}) =>
    apiServer<{ users: (SessionUser & { pageRoles?: unknown[] })[]; total: number }>(
      `/admin/users${qs(params)}`,
    ),

  institutions: (params: Record<string, string | number | undefined> = {}) =>
    apiServer<{
      institutions: Institution[];
      total: number;
      page: number;
      perPage: number;
      lastPage: number;
      stats: { total: number; countries: number; cities: number; verified: number };
      categories: Category[];
    }>(`/admin/institutions${qs(params)}`),

  updateInstitution: (id: string, body: Record<string, unknown>) =>
    apiServer<{ institution: Institution }>(`/admin/institutions/${id}`, { method: "PATCH", body }),
};
