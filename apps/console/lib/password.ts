import bcrypt from "bcryptjs";

// Moved out of the NextAuth route: a route file may only export HTTP handlers
// and route config, and `next build` fails on anything else.

export const saltRounds = 10;

export async function hashPassword(
    password: string,
    salt: number,
): Promise<string | null> {
    try {
        return await bcrypt.hash(password, salt);
    } catch (error) {
        console.error(error);
        return null;
    }
}
