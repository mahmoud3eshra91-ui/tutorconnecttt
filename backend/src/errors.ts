import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(public status: number, message: string) { super(message); this.name = "AppError"; }
}
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) return void res.status(400).json({ error: "Invalid input", details: error.issues.map(i => ({ field: i.path.join("."), message: i.message })) });
  if (error instanceof AppError) return void res.status(error.status).json({ error: error.message });
  if (error?.code === "23505") return void res.status(409).json({ error: "A record with that email or value already exists." });
  if (error?.code === "23503") return void res.status(400).json({ error: "A referenced record does not exist or cannot be changed." });
  if (error?.code === "23514" || error?.code === "22P02") return void res.status(400).json({ error: "The supplied value is not valid for this record." });
  console.error("Unhandled API error:", error);
  return void res.status(500).json({ error: "An unexpected server error occurred." });
};
