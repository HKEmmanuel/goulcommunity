import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { meApi } from "@/lib/api/endpoints";
import type { ManagedPage, SessionUser } from "@/lib/api/types";

/**
 * Session helpers for server components.
 *
 * The NextAuth session only proves *who* the visitor is; every authorisation
 * decision is taken by the Laravel API. These helpers therefore never encode
 * business rules — they only redirect when the API has nothing to show.
 */

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    const { user } = await meApi.profile();
    return user;
  } catch (error) {
    // Invalid/expired Sanctum token: behave as an anonymous visitor.
    console.error("[SESSION] unable to load profile:", error instanceof Error ? error.message : error);
    return null;
  }
}

export async function requireAuth(callbackUrl = "/dashboard"): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/auth/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  return user;
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireAuth("/admin");

  if (user.systemRole !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  return user;
}

/** Pages the current user administers, as decided by the API. */
export async function getManagedPages(): Promise<ManagedPage[]> {
  const { pages } = await meApi.pages();
  return pages;
}

/** The user's role on a specific page, or null when they have none. */
export async function getRoleOnPage(
  pageType: "INSTITUTION" | "CLUB",
  pageIdOrSlug: string,
): Promise<ManagedPage | null> {
  const pages = await getManagedPages();

  return (
    pages.find(
      (page) =>
        page.pageType === pageType && (page.pageId === pageIdOrSlug || page.slug === pageIdOrSlug),
    ) ?? null
  );
}
