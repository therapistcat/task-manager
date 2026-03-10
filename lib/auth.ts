import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { Account } from "@prisma/client";
import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

import { prisma } from "@/lib/prisma";

const googleScope = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.events",
].join(" ");

interface GoogleRefreshResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
}

async function refreshGoogleAccessToken(account: Account): Promise<string> {
  if (!account.refresh_token) {
    throw new Error(
      "Google access token expired and no refresh token is available. Please sign in again.",
    );
  }

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    grant_type: "refresh_token",
    refresh_token: account.refresh_token,
  });

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
    cache: "no-store",
  });

  const payload = (await response.json()) as GoogleRefreshResponse;
  if (!response.ok || !payload.access_token) {
    throw new Error(
      "Could not refresh Google access token. Please sign in again.",
    );
  }

  await prisma.account.update({
    where: {
      provider_providerAccountId: {
        provider: account.provider,
        providerAccountId: account.providerAccountId,
      },
    },
    data: {
      access_token: payload.access_token,
      expires_at: payload.expires_in
        ? Math.floor(Date.now() / 1000 + payload.expires_in)
        : account.expires_at,
      refresh_token: payload.refresh_token ?? account.refresh_token,
    },
  });

  return payload.access_token;
}

export async function getGoogleAccessToken(userId: string): Promise<string> {
  const account = await prisma.account.findFirst({
    where: {
      userId,
      provider: "google",
    },
  });

  if (!account) {
    throw new Error("Google account is not linked for this user.");
  }

  const nowInSeconds = Math.floor(Date.now() / 1000);
  if (account.expires_at && account.expires_at <= nowInSeconds + 60) {
    return refreshGoogleAccessToken(account);
  }

  if (!account.access_token) {
    throw new Error("Google access token is missing. Please sign in again.");
  }

  return account.access_token;
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "database",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      authorization: {
        params: {
          scope: googleScope,
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }

      return session;
    },
  },
};
