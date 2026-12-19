import { Router } from 'express';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import {
  generateSecureToken,
  hashPassword,
  logAudit,
  signToken,
  verifyPassword,
} from '../utils/security.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';

const router = Router();
const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  preferredStream: z.string().trim().max(80).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

const verifyEmailSchema = z.object({
  token: z.string().min(16),
});

const googleAuthSchema = z.object({
  idToken: z.string().min(10, 'Google ID token is required'),
});

const sanitizeUser = (user: {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: 'STUDENT' | 'ADMIN';
  status: string;
  emailVerified: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  adminRole?: { name: string; permissions: { permission: { code: string } }[] } | null;
  studentProfile?: unknown;
}) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  phone: user.phone,
  avatarUrl: user.avatarUrl,
  role: user.role,
  status: user.status,
  emailVerified: user.emailVerified,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
  adminRoleName: user.adminRole?.name ?? null,
  permissions: user.adminRole?.permissions.map((p) => p.permission.code) ?? [],
  studentProfile: user.studentProfile ?? null,
});

// POST /api/auth/register
router.post('/register', authLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { fullName, email, password, phone, preferredStream } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await hashPassword(password);
    const emailVerifyToken = generateSecureToken(24);

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
        phone: phone || null,
        role: 'STUDENT',
        status: 'ACTIVE',
        emailVerified: false,
        emailVerifyToken,
        lastLoginAt: new Date(),
        studentProfile: {
          create: {
            preferredStream: preferredStream || null,
          },
        },
      },
      include: { studentProfile: true },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to VidyaPath!',
        message: 'Complete your student profile to get personalized college recommendations.',
        type: 'SYSTEM',
        linkUrl: '/student/profile',
      },
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'REGISTER',
      entityType: 'USER',
      entityId: user.id,
      summary: `New student registered: ${user.email}`,
      ipAddress: req.ip,
    });

    res.status(201).json({
      token,
      user: sanitizeUser(user),
      // Development preview only — in production send via transactional email service
      verificationLinkPreview:
        env.NODE_ENV === 'development'
          ? `${env.CLIENT_URL}/verify-email?token=${emailVerifyToken}`
          : undefined,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        studentProfile: true,
        adminRole: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Account suspended. Please contact administrator.' });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'LOGIN',
      entityType: 'USER',
      entityId: user.id,
      summary: `${user.role} signed in: ${user.email}`,
      ipAddress: req.ip,
    });

    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/google
router.post('/google', authLimiter, validateBody(googleAuthSchema), async (req, res, next) => {
  try {
    if (!googleClient || !env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        error:
          'Google Sign-In is not configured on this server yet. Please set GOOGLE_CLIENT_ID or sign in with email and password.',
      });
    }
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(400).json({ error: 'Unable to verify Google account email.' });
    }

    const email = payload.email.toLowerCase();
    let user = await prisma.user.findUnique({
      where: { email },
      include: {
        studentProfile: true,
        adminRole: { include: { permissions: { include: { permission: true } } } },
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          googleId: payload.sub,
          fullName: payload.name || email.split('@')[0],
          avatarUrl: payload.picture || null,
          role: 'STUDENT',
          status: 'ACTIVE',
          emailVerified: Boolean(payload.email_verified),
          lastLoginAt: new Date(),
          studentProfile: { create: {} },
        },
        include: {
          studentProfile: true,
          adminRole: { include: { permissions: { include: { permission: true } } } },
        },
      });
    } else if (user.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Your account has been suspended.' });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? payload.sub,
          emailVerified: true,
          lastLoginAt: new Date(),
        },
        include: {
          studentProfile: true,
          adminRole: { include: { permissions: { include: { permission: true } } } },
        },
      });
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        studentProfile: true,
        adminRole: { include: { permissions: { include: { permission: true } } } },
      },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user: sanitizeUser(user), googleEnabled: Boolean(env.GOOGLE_CLIENT_ID) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    let resetLinkPreview: string | undefined;

    if (user) {
      const token = generateSecureToken(24);
      const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: token,
          resetPasswordExpiry: expiry,
        },
      });
      if (env.NODE_ENV === 'development') {
        resetLinkPreview = `${env.CLIENT_URL}/reset-password?token=${token}`;
      }
    }

    // Always return generic success message to avoid account enumeration
    return res.json({
      message: 'If an account exists with that email, a password reset link has been prepared.',
      resetLinkPreview,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpiry: { gt: new Date() },
      },
    });
    if (!user) {
      return res.status(400).json({ error: 'Reset token is invalid or has expired.' });
    }
    const passwordHash = await hashPassword(password);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpiry: null,
      },
    });
    return res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/verify-email
router.post('/verify-email', validateBody(verifyEmailSchema), async (req, res, next) => {
  try {
    const { token } = req.body;
    const user = await prisma.user.findFirst({ where: { emailVerifyToken: token } });
    if (!user) {
      return res.status(400).json({ error: 'Verification link is invalid or already used.' });
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, emailVerifyToken: null },
    });
    return res.json({ message: 'Email verified successfully.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.emailVerified) return res.json({ message: 'Email is already verified.' });

    const token = generateSecureToken(24);
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifyToken: token },
    });
    return res.json({
      message: 'Verification link generated.',
      verificationLinkPreview:
        env.NODE_ENV === 'development'
          ? `${env.CLIENT_URL}/verify-email?token=${token}`
          : undefined,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/config
router.get('/config', (_req, res) => {
  res.json({
    googleEnabled: Boolean(env.GOOGLE_CLIENT_ID),
    googleClientId: env.GOOGLE_CLIENT_ID || null,
  });
});

export default router;
