import type { RequestHandler } from "express";
export const asyncHandler = (fn: (req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2]) => Promise<unknown>): RequestHandler => (req, res, next) => { void fn(req, res, next).catch(next); };
