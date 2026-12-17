import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Github from "next-auth/providers/github";
import { LOGIN_ERRORS } from "@/lib/login-errors.js";
import { getContainer } from "@/server/container.js";

const isPassword = (account) => account.type === "credentials";

/**
 * Το Auth.js κάνει τη ροή OAuth και κρατά τη συνεδρία. Ποιος είναι ο χρήστης το
 * αποφασίζουν οι δικές μας υπηρεσίες.
 */
const authConfig = {
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
    Github({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize({ email, password }) {
        try {
          const user = await getContainer().auth.login({
            email: String(email ?? ""),
            password: String(password ?? ""),
          });
          return { id: user.id, name: user.name, email: user.email }; // ποτέ το hash
        } catch (error) {
          if (error.code === "unauthenticated") return null; // λάθος email ή κωδικός
          throw error;
        }
      },
    }),
  ],
  callbacks: {
    /** Επιτρέπεται η είσοδος; Αν όχι, γυρνά στη σελίδα σύνδεσης με τον λόγο. */
    async signIn({ account, profile }) {
      if (isPassword(account)) return true;
      try {
        await getContainer().externalAuth.signIn(account.provider, profile);
        return true;
      } catch (error) {
        if (error.code in LOGIN_ERRORS) return `/login?error=${error.code}`;
        throw error;
      }
    },
    /** Στη σύνδεση (μόνο τότε υπάρχει account) γράφουμε στο token το δικό μας id χρήστη. */
    async jwt({ token, user, account, profile }) {
      if (account) {
        const ours = isPassword(account)
          ? user
          : await getContainer().externalAuth.signIn(account.provider, profile);
        token.userId = ours.id;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.userId;
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  trustHost: true,
};

export const {
  auth,
  signIn,
  signOut,
  handlers: { GET, POST },
} = NextAuth(authConfig);
