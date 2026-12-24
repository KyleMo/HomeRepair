import { authOptions } from "../../../../lib/auth";
import "../../../../env.config";
import NextAuth from "next-auth";

// Password helpers live in lib/password.ts: a route file may only export
// HTTP handlers and route config.

export type SessionUserData = {
    email: string;
    name: string;
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
