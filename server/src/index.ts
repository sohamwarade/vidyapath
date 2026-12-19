import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import collegeRoutes from './routes/colleges.js';
import courseRoutes from './routes/courses.js';
import examRoutes from './routes/exams.js';
import admissionRoutes from './routes/admissions.js';
import studentRoutes from './routes/student.js';
import adminRoutes from './routes/admin.js';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

const allowedOrigins = env.CLIENT_URL.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || env.NODE_ENV === 'development') {
        cb(null, true);
      } else {
        cb(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use('/api', generalLimiter);

// Uploaded media static files (when Cloudinary is not configured)
const uploadsDir = path.resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'disconnected', message: (err as Error).message });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/colleges', collegeRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/admin', adminRoutes);

// Also alias sitemap at root for crawlers
app.get('/sitemap.xml', (_req, res) => res.redirect(302, '/api/public/sitemap.xml'));

// 404 handler for API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Centralized error handler
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`VidyaPath API server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
