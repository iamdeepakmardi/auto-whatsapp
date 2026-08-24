import { AuthOptions, User } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { getToken } from "next-auth/jwt";
import { prisma } from "./db";
import * as bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { edgeCache } from "./cache";

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
          include: { client: true },
        });

        if (!user || !user.isActive) {
          throw new Error("Invalid email or password");
        }

        // If client is disabled or expired, block login (except for super admins)
        if (user.clientId && user.client) {
          if (!user.client.isActive) {
            throw new Error("Client account is disabled");
          }
          if (user.client.expiresAt && user.client.expiresAt < new Date()) {
            throw new Error("Client account has expired");
          }
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash,
        );

        if (!isPasswordValid) {
          throw new Error("Invalid email or password");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          clientId: user.clientId || null,
          clientSlug: user.client?.slug || null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as User;
        token.id = u.id;
        token.role = u.role;
        token.clientId = u.clientId;
        token.clientSlug = u.clientSlug;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user = {
          ...session.user,
          id: token.id,
          role: token.role,
          clientId: token.clientId,
          clientSlug: token.clientSlug,
        };
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

/**
 * Read the JWT token directly from the request cookie.
 *
 * IMPORTANT: Do NOT use getServerSession() in Cloudflare Workers route handlers.
 * getServerSession() makes an internal HTTP fetch to /api/auth/session, but a
 * Cloudflare Worker cannot call itself — the request hangs until the runtime
 * kills it with a CPU timeout error.
 *
 * getToken() reads the JWT from the cookie directly with no network call.
 */
async function getSessionToken(request: Request) {
  return getToken({
    req: request as NextRequest,
    secret: process.env.NEXTAUTH_SECRET,
  });
}

export async function verifySession(
  request: Request,
  allowedClientSlug?: string,
) {
  const token = await getSessionToken(request);
  if (!token) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      ),
      session: null,
    };
  }

  // Super Admin has global bypass across clients
  if (token.role === "SUPER_ADMIN") {
    return {
      errorResponse: null,
      session: {
        user: {
          id: token.id as string,
          name: token.name as string,
          email: token.email as string,
          role: token.role as string,
          clientId: token.clientId as string | null,
          clientSlug: token.clientSlug as string | null,
        },
      },
    };
  }

  // For regular client users, verify user and client active status in DB (cached 45s)
  const userId = token.id as string;
  const user = await edgeCache.getOrSet(
    `auth:user:${userId}`,
    () =>
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          isActive: true,
          role: true,
          clientId: true,
          client: {
            select: {
              id: true,
              slug: true,
              isActive: true,
              expiresAt: true,
            },
          },
        },
      }),
    { ttl: 45, tags: ["auth", `user:${userId}`] },
  );

  if (!user || !user.isActive) {
    return {
      errorResponse: NextResponse.json(
        { error: "User account is deactivated", code: "USER_DISABLED" },
        { status: 403 },
      ),
      session: null,
    };
  }

  if (user.client) {
    if (!user.client.isActive) {
      return {
        errorResponse: NextResponse.json(
          { error: "Client workspace is deactivated", code: "CLIENT_DISABLED" },
          { status: 403 },
        ),
        session: null,
      };
    }
    if (user.client.expiresAt && user.client.expiresAt < new Date()) {
      return {
        errorResponse: NextResponse.json(
          { error: "Client subscription has expired", code: "CLIENT_EXPIRED" },
          { status: 403 },
        ),
        session: null,
      };
    }
  }

  if (allowedClientSlug) {
    if (user.client?.slug !== allowedClientSlug) {
      return {
        errorResponse: NextResponse.json(
          { error: "Forbidden" },
          { status: 403 },
        ),
        session: null,
      };
    }
  }

  return {
    errorResponse: null,
    session: {
      user: {
        id: user.id,
        name: token.name as string,
        email: token.email as string,
        role: user.role,
        clientId: user.clientId,
        clientSlug: user.client?.slug || null,
      },
    },
  };
}

export async function verifySuperAdminSession(request: Request) {
  const token = await getSessionToken(request);
  if (!token) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      ),
      session: null,
    };
  }
  if (token.role !== "SUPER_ADMIN") {
    return {
      errorResponse: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      session: null,
    };
  }
  return {
    errorResponse: null,
    session: {
      user: {
        id: token.id as string,
        name: token.name as string,
        email: token.email as string,
        role: token.role as string,
        clientId: token.clientId as string | null,
        clientSlug: token.clientSlug as string | null,
      },
    },
  };
}



