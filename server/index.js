import app from "./app.js";

const PORT = process.env.API_PORT || 8787;
const server = app.listen(PORT, "127.0.0.1", () => {
  console.log(`Walk With Me API listening on http://127.0.0.1:${PORT}`);
});
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the other server or set API_PORT in .env.local.`);
    process.exit(1);
  }
  console.error("Server error:", err);
});
