import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3030;
const buildDir = path.join(__dirname, "build");

app.disable("x-powered-by");

// Security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK", service: "br-bullian-client" });
});

// Long-term immutable caching for Vite-hashed assets
app.use(
  "/assets",
  express.static(path.join(buildDir, "assets"), {
    maxAge: "1y",
    immutable: true,
    fallthrough: false,
  })
);

// Other static files (favicon, manifest, etc.) with short cache; no-cache for manifest.json & index.html
app.use(
  express.static(buildDir, {
    index: false,
    maxAge: "1h",
    setHeaders: (res, filePath) => {
      if (filePath.endsWith("manifest.json")) {
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      }
    },
  })
);

// SPA fallback with no-cache on index.html so deploys take effect immediately
app.get("*", (req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(path.join(buildDir, "index.html"));
});

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`Client server running on port ${PORT}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received. Shutting down client server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));