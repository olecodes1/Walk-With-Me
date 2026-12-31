import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPool } from "../db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(path.resolve(__dirname, "..", "schema.sql"), "utf8");
const pool = getPool();
await pool.query(sql);
console.log("Schema applied.");
await pool.end();
