import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      systemRole: string;
      username: string;
      firstName: string;
      lastName: string;
      avatar: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    systemRole?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    avatar?: string | null;
    apiToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    apiToken?: string;
    systemRole?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    avatar?: string | null;
  }
}
