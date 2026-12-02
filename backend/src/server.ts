import { app } from "./app.js";
import { env } from "./config.js";
import { pool } from "./db.js";
const server = app.listen(env.PORT, () => console.log(`TutorConnect API listening on port ${env.PORT}`));
async function shutdown(signal: string) { console.log(`${signal} received; shutting down.`); server.close(async () => { await pool.end(); process.exit(0); }); setTimeout(() => process.exit(1), 10_000).unref(); }
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
