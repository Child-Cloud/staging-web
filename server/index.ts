console.log("ENV CHECK:", {
  NODE_ENV: process.env.NODE_ENV,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  DB: process.env.PGDATABASE || (process.env.DATABASE_URL ?? '').split('/').pop()
});

import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import path from 'path';

// Import Firebase Admin and start presence cleanup service
import './firebase-admin';
import { startPresenceCleanupService } from './presence-cleanup';

// Import and start job scheduler for photo upload cleanup and other maintenance tasks
import { jobScheduler } from './scheduler';

// Log email service status at startup
if (process.env.SMTP_DISABLED === "true") {
  console.log("Email sending is disabled (staging)");
}

const app = express();

// Session configuration
const PgSession = ConnectPgSimple(session);

// Define store outside session config to avoid re-declaration if needed elsewhere
const store = new PgSession({
  pool: pool,
  tableName: 'session',
  createTableIfMissing: true,
});

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  store: store,
  name: 'childcloud.sid', // Explicit session name
  cookie: {
    secure: false, // Always false in development
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    sameSite: 'lax',
    domain: undefined, // Let browser determine domain
    path: '/',
  },
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Health check route
app.get('/api/health', (_req, res) => res.status(200).json({ ok: true, env: process.env.NODE_ENV }));

// --- PUBLIC API (no auth) ---
const publicApi = express.Router();

publicApi.get("/health/db", async (_req, res) => {
  try {
    await pool.query("select 1");
    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e) });
  }
});

publicApi.get("/health/info", async (_req, res) => {
  try {
    const [{ rows: [dbn] }, { rows: [dbu] }] = await Promise.all([
      pool.query('select current_database() as name'),
      pool.query('select current_user as user'),
    ]);
    return res.json({
      ok: true,
      env: process.env.APP_ENV || "staging",
      db: { name: dbn?.name, user: dbu?.user },
      time: new Date().toISOString(),
    });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e) });
  }
});

// Mount BEFORE any auth-protected routes
app.use("/api", publicApi);

(async () => {
  // Now register the rest (may include auth guards)
  const server = await registerRoutes(app);

  // Start presence cleanup service for Firebase
  startPresenceCleanupService();

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // Serve locale files from public/locales in both development and production
  const localesPath = path.resolve(import.meta.dirname, "public", "locales");
  console.log('Serving locales from:', localesPath);
  app.use("/locales", express.static(localesPath, {
    setHeaders: (res, path) => {
      if (path.endsWith('.json')) {
        res.set('Content-Type', 'application/json');
      }
    }
  }));

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    // Serve static files from public folder (compiled server is in dist/, so public is adjacent)
    const staticPath = path.resolve(import.meta.dirname, "public");
    app.use(express.static(staticPath));

    // SPA fallback - serve index.html for non-API routes
    app.get("*", (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next(); // Let API routes fall through to 404
      }

      const indexPath = path.join(staticPath, "index.html");
      res.sendFile(indexPath, (err) => {
        if (err) {
          console.error('Error serving index.html:', err);
          res.status(500).send('Internal Server Error');
        }
      });
    });
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
    
    // Start background job scheduler for maintenance tasks
    jobScheduler.start();
    console.log('Photo upload system initialized with cleanup jobs running');
  });
})();