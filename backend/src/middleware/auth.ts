import type { Request, Response, NextFunction } from "express";
import { jwtVerify } from "jose";
import { env } from "../config.js";
import { AppError } from "../errors.js";
export type UserRole = "student" | "tutor" | "receptionist";
export interface AuthUser { id: string; email: string; role: UserRole }
declare global { namespace Express { interface Request { user?: AuthUser } } }
const secret = new TextEncoder().encode(env.JWT_SECRET);
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.header("authorization");
    if (!header?.startsWith("Bearer ")) throw new AppError(401, "Please log in to continue.");
    const { payload } = await jwtVerify(header.slice(7), secret, { algorithms: ["HS256"], issuer: "tutorconnect-api", audience: "tutorconnect-app" });
    if (typeof payload.sub !== "string" || typeof payload.email !== "string" || !["student", "tutor", "receptionist"].includes(String(payload.role))) throw new AppError(401, "Invalid login token.");
    req.user = { id: payload.sub, email: payload.email, role: payload.role as UserRole };
    next();
  } catch (error) { next(error instanceof AppError ? error : new AppError(401, "Your login token is invalid or expired.")); }
}
export function allowRoles(...roles: UserRole[]) { return (req: Request, _res: Response, next: NextFunction) => { if (!req.user) return next(new AppError(401, "Please log in to continue.")); if (!roles.includes(req.user.role)) return next(new AppError(403, "You do not have permission to do this.")); next(); }; }
