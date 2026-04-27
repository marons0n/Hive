import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import authRoutes from './routes/authRoutes';
import categoryRoutes from './routes/categoryRoutes';
import listingRoutes from './routes/listingRoutes';
import homeRoutes from './routes/homeRoutes';
import userRoutes from './routes/userRoutes';
import messageRoutes from './routes/messageRoutes';
import conversationRoutes from './routes/conversationRoutes';
import favoriteRoutes from './routes/favoriteRoutes';
import offerRoutes from './routes/offerRoutes';
import { ensureDefaultCategories } from './utils/ensureCategories';

export const app = express();
const PORT = process.env.PORT || 8080;

const webBuildDir = path.join(process.cwd(), 'web');
const webIndexPath = path.join(webBuildDir, 'index.html');
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// PostgreSQL Connection Pool for Session Store
const pgPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const PgSession = connectPgSimple(session);

// Middleware
app.use(express.json());
const explicitAllowedOrigins = (process.env.FRONTEND_URL ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const isDev = process.env.NODE_ENV !== 'production';
const isAllowedDevOrigin = (origin: string): boolean => {
  // Allow Expo web dev server on localhost/127.0.0.1 (any port)
  // and common private LAN hosts when using --host lan.
  return /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(
    origin
  );
};

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (explicitAllowedOrigins.includes(origin)) return cb(null, true);
      if (isDev && isAllowedDevOrigin(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  })
);

// Session Configuration
app.use(session({
  store: new PgSession({
    pool: pgPool,
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET || 'secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // true in production
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // 'none' for cross-site cookie in production
  },
}));

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/listings', listingRoutes);
app.use('/api/v1/home', homeRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/conversations', conversationRoutes);
app.use('/api/v1/favorites', favoriteRoutes);
app.use('/api/v1/offers', offerRoutes);

// Error handler (must come after routes)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  // Multer errors (file upload)
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'Uploaded file is too large. Please use a smaller image.',
        code: err.code,
      });
    }
    return res.status(400).json({ error: err.message, code: err.code });
  }

  // Body parser "entity too large" errors (JSON/form)
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }

  return next(err);
});

// Health Check
app.get('/health', async (req, res) => {
  try {
    // quick DB ping
    const r = await pgPool.query('SELECT 1 as ok');
    res.status(200).json({ status: 'ok', db: 'connected', result: r.rows[0] });
  } catch (e: any) {
    // still return 200 so nginx healthchecks won't freak out
    res.status(200).json({ status: 'ok', db: 'not connected', error: e?.message ?? String(e) });
  }
});

// Serve Expo Web build (if present) at the root domain.
if (fs.existsSync(webIndexPath)) {
  app.use(express.static(webBuildDir));

  // SPA fallback: send index.html for non-API routes.
  app.get(/^(?!\/api\/|\/uploads|\/health).*/, (req, res) => {
    return res.sendFile(webIndexPath);
  });
} else {
  app.get('/', (req, res) => {
    res.status(200).send('Hive backend is running');
  });
}

// Start Server (skip when imported by tests)
if (process.env.NODE_ENV !== 'test') {
  (async () => {
    try {
      await ensureDefaultCategories();
    } catch (e) {
      console.error('[CATEGORIES] Startup seed failed:', e);
    }

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })();
}
