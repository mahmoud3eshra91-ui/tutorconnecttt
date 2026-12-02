import { SignJWT } from "jose";
import { env } from "./config.js";
export async function createToken(user: { id: string; email: string; role: string }) {
  return new SignJWT({ email: user.email, role: user.role }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuer("tutorconnect-api").setAudience("tutorconnect-app").setIssuedAt().setExpirationTime("1h").sign(new TextEncoder().encode(env.JWT_SECRET));
}
