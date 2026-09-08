import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma) as never,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      id: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        // Staff login fields
        loginType: { label: "Login Type", type: "text" },
        username: { label: "Username", type: "text" },
        storeSubdomain: { label: "Store Subdomain", type: "text" },
      },
      async authorize(credentials) {
        const loginType = credentials?.loginType as string;

        // ===== Staff Login =====
        if (loginType === "staff") {
          const username = credentials?.username as string;
          const password = credentials?.password as string;
          const storeSubdomain = credentials?.storeSubdomain as string;

          if (!username || !password || !storeSubdomain) return null;

          // Clean up subdomain for searching
          const stripped = storeSubdomain.replace(/^www\./, "");
          const withWww = "www." + stripped;

          // Find store by subdomain or custom domain
          const store = await prisma.store.findFirst({
            where: {
              OR: [
                { subdomain: stripped },
                { subdomain: withWww },
                { domains: { some: { name: stripped } } },
                { domains: { some: { name: withWww } } }
              ]
            },
            select: { id: true },
          });

          if (!store) return null;

          // Find staff account
          const staffAccount = await prisma.staffAccount.findUnique({
            where: {
              storeId_username: { storeId: store.id, username },
            },
            include: {
              role: true,
            },
          });

          if (!staffAccount || !staffAccount.isActive) return null;

          // Verify password
          const isValid = await bcrypt.compare(password, staffAccount.password);
          if (!isValid) return null;

          // Update last login
          await prisma.staffAccount.update({
            where: { id: staffAccount.id },
            data: { lastLoginAt: new Date() },
          });

          return {
            id: staffAccount.id,
            name: staffAccount.name,
            email: `${staffAccount.username}@staff.internal`,
            role: "STAFF",
            storeId: store.id,
            staffId: staffAccount.id,
            staffPermissions: staffAccount.role?.permissions || {},
          };
        }

        // ===== Owner/Admin Login =====
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
          include: { store: true },
        });

        if (!user || !user.password) return null;
        if (!user.isVerified) throw new Error("UNVERIFIED");

        let isValid = false;
        try {
          isValid = await bcrypt.compare(
            credentials.password as string,
            user.password
          );
        } catch (e) {
          console.error("Bcrypt compare error:", e);
          return null;
        }

        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          storeId: user.store?.id || null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role: string }).role;
        token.id = user.id as string;
        token.storeId = (user as { storeId: string | null }).storeId;
        token.staffId = (user as any).staffId || null;
        token.staffPermissions = (user as any).staffPermissions || null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.id = token.id as string;
        session.user.storeId = token.storeId as string | null;
        session.user.staffId = token.staffId as string | null;
        session.user.staffPermissions = token.staffPermissions || null;

        // --- Store Impersonation Logic for ADMIN ---
        if (session.user.role === "ADMIN") {
          try {
            const cookieStore = await cookies();
            const managedStoreId = cookieStore.get("admin_managed_store_id")?.value;
            if (managedStoreId) {
              session.user.storeId = managedStoreId;
            }
          } catch (e) {
            // Ignore errors (e.g., if cookies() is called in a context where it's not allowed)
          }
        }
      }
      return session;
    },
  },
});
