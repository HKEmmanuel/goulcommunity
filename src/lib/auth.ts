import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { API_BASE_URL } from "@/lib/api/config";

/**
 * Authentication is delegated to Laravel Sanctum.
 *
 * `authorize()` exchanges the credentials for a Sanctum token on the Laravel
 * API. The token is stored inside the encrypted NextAuth JWT (httpOnly cookie)
 * and never exposed to the browser: server components and route handlers read
 * it back through `getApiToken()`.
 */

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

interface ApiLoginUser {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  avatar?: string | null;
  systemRole: string;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: {
    signIn: "/auth/connexion",
    error: "/auth/connexion",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const apiUser = user as unknown as ApiLoginUser & { apiToken?: string };
        token.id = apiUser.id;
        token.apiToken = apiUser.apiToken;
        token.systemRole = apiUser.systemRole;
        token.username = apiUser.username;
        token.firstName = apiUser.firstName;
        token.lastName = apiUser.lastName;
        token.avatar = apiUser.avatar ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.systemRole = token.systemRole as string;
        session.user.username = token.username as string;
        session.user.firstName = token.firstName as string;
        session.user.lastName = token.lastName as string;
        session.user.avatar = (token.avatar as string | null) ?? null;
      }
      return session;
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        try {
          const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              email: parsed.data.email,
              password: parsed.data.password,
              device: "web",
            }),
            cache: "no-store",
          });

          if (!response.ok) {
            // 403 => account disabled; anything else => invalid credentials.
            return null;
          }

          const payload = (await response.json()) as { token?: string; user?: ApiLoginUser };

          if (!payload.token || !payload.user) return null;

          return {
            id: payload.user.id,
            email: payload.user.email,
            name: `${payload.user.firstName} ${payload.user.lastName}`,
            apiToken: payload.token,
            systemRole: payload.user.systemRole,
            username: payload.user.username,
            firstName: payload.user.firstName,
            lastName: payload.user.lastName,
            avatar: payload.user.avatar ?? null,
          } as never;
        } catch (error) {
          console.error("[AUTH] Laravel API unreachable:", error);
          return null;
        }
      },
    }),
  ],
});
