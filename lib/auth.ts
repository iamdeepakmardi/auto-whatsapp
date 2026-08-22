import { AuthOptions, getServerSession, User } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./db";
import * as bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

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

export async function verifySession(
  request: Request,
  allowedClientSlug?: string,
) {
  void request;
  const session = await getServerSession(authOptions);
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      ),
      session: null,
    };
  }
  if (allowedClientSlug) {
    if (
      session.user.role !== "SUPER_ADMIN" &&
      session.user.clientSlug !== allowedClientSlug
    ) {
      return {
        errorResponse: NextResponse.json(
          { error: "Forbidden" },
          { status: 403 },
        ),
        session: null,
      };
    }
  }
  return { errorResponse: null, session };
}

export async function verifySuperAdminSession(request: Request) {
  void request;
  const session = await getServerSession(authOptions);
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      ),
      session: null,
    };
  }
  if (session.user.role !== "SUPER_ADMIN") {
    return {
      errorResponse: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      session: null,
    };
  }
  return { errorResponse: null, session };
}
