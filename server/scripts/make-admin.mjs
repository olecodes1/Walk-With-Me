import { getPool } from "../db.js";

const email = process.argv[2];
if (!email) {
  console.error("Usage: npm run db:make-admin -- user@example.com");
  process.exit(1);
}
const pool = getPool();
const res = await pool.query("update profiles set role = 'admin' where email = $1 returning id, email, role", [email.toLowerCase()]);
if (res.rowCount === 0) {
  console.error("No user found with that email. Sign up first, then run this again.");
  process.exit(1);
}
console.log("Promoted to admin:", res.rows[0]);
await pool.end();
