import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import connectDB from './config/db.js';
import Course from './models/Course.js';
import { applyStarterPriceRollout, applyRegularPriceRollout, applyMinimumPriceRollout, applyMernPrice, applyTwoRegularPrices } from './scripts/applyStarterPriceRollout.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import enrollmentRoutes from './routes/enrollmentRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import instructorRoutes from './routes/instructorRoutes.js';
import lessonRoutes from './routes/lessonRoutes.js';
import progressRoutes from './routes/progressRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import dsaRoutes from './routes/dsaRoutes.js';

dotenv.config();

const app = express();

// Needed when deployed behind a reverse proxy (e.g. Render, Railway, Heroku)
// so express-rate-limit reads the real client IP instead of the proxy's IP
app.set('trust proxy', 1);

// Security + logging middleware
app.use(helmet());
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (curl, mobile apps, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use(express.json());

// Root route — lets keep-alive pings (e.g. cron-job.org) hitting the bare
// domain get a 200 instead of falling through to notFound
app.get('/', (req, res) => {
  res.status(200).send('SkillForge API is running');
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'SkillForge API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/instructor', instructorRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/dsa', dsaRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  if (process.env.SKILLFORGE_PRICE_ROLLOUT === '2026-12-starter') {
    try {
      const updated = await applyStarterPriceRollout(Course);
      console.log(`Starter pricing verified; updated ${updated} courses`);
    } catch (error) {
      console.error('Starter pricing rollout not verified', error.code || error.name);
    }
  }
  if (process.env.SKILLFORGE_PRICE_ROLLOUT === '2026-12-regular') {
    try {
      const updated = await applyRegularPriceRollout(Course);
      console.log(`Regular prices verified; updated ${updated} courses`);
    } catch (error) {
      console.error('Regular pricing rollout not verified', error.code || error.name);
    }
  }
  if (process.env.SKILLFORGE_PRICE_ROLLOUT === '2026-12-minimum') {
    try {
      const updated = await applyMinimumPriceRollout(Course);
      console.log(`Minimum prices verified; updated ${updated} courses`);
    } catch (error) {
      console.error('Minimum pricing rollout not verified', error.code || error.name);
    }
  }
  if (process.env.SKILLFORGE_PRICE_ROLLOUT === '2026-12-mern') {
    try {
      await applyMernPrice(Course);
      console.log('MERN Stack price verified');
    } catch (error) {
      console.error('MERN Stack price not verified', error.code || error.name);
    }
  }
  if (process.env.SKILLFORGE_PRICE_ROLLOUT === '2026-12-two-regular') {
    try {
      await applyTwoRegularPrices(Course);
      console.log('Data Analytics and MERN Stack regular prices verified');
    } catch (error) {
      console.error('Two-course regular pricing not verified', error.code || error.name);
    }
  }
  app.listen(PORT, () => {
    console.log(`SkillForge API listening on port ${PORT}`);
  });
};

start();