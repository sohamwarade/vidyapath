import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { enquiryLimiter } from '../middleware/rateLimit.js';

const router = Router();
router.use(requireAuth);

// GET /api/student/dashboard
router.get('/dashboard', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.id;

    const [
      user,
      favourites,
      savedCourses,
      recentViews,
      applications,
      enquiries,
      notifications,
      upcomingDeadlines,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          avatarUrl: true,
          emailVerified: true,
          studentProfile: true,
        },
      }),
      prisma.studentFavourite.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          college: {
            select: {
              id: true,
              name: true,
              shortName: true,
              slug: true,
              city: true,
              state: true,
              stream: true,
              rating: true,
              minAnnualFee: true,
              maxAnnualFee: true,
              accreditation: true,
              avgPackageLpa: true,
              heroImageUrl: true,
              dataStatus: true,
            },
          },
        },
      }),
      prisma.savedCourse.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          course: {
            select: {
              id: true,
              name: true,
              shortName: true,
              slug: true,
              stream: true,
              level: true,
              duration: true,
              avgFeeMin: true,
              avgFeeMax: true,
            },
          },
        },
      }),
      prisma.recentlyViewedCollege.findMany({
        where: { userId },
        orderBy: { viewedAt: 'desc' },
        take: 6,
        include: {
          college: {
            select: {
              id: true,
              name: true,
              shortName: true,
              slug: true,
              city: true,
              state: true,
              stream: true,
              rating: true,
              heroImageUrl: true,
            },
          },
        },
      }),
      prisma.admissionApplication.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        include: {
          college: { select: { id: true, name: true, shortName: true, slug: true, city: true } },
          admission: { select: { id: true, title: true, closeDate: true, status: true } },
        },
      }),
      prisma.enquiry.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          college: { select: { id: true, name: true, shortName: true, slug: true } },
          course: { select: { id: true, name: true, shortName: true } },
        },
      }),
      prisma.notification.findMany({
        where: { OR: [{ userId }, { userId: null }] },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.admissionNotification.findMany({
        where: {
          isPublished: true,
          status: { in: ['OPEN', 'CLOSING_SOON', 'UPCOMING'] },
        },
        orderBy: [{ isUrgent: 'desc' }, { closeDate: 'asc' }],
        take: 5,
        include: {
          college: { select: { name: true, slug: true } },
          examination: { select: { name: true, slug: true } },
        },
      }),
    ]);

    const preferredStream = user?.studentProfile?.preferredStream;
    const savedCollegeIds = favourites.map((f) => f.collegeId);
    const recommendedColleges = await prisma.college.findMany({
      where: {
        isPublished: true,
        id: { notIn: savedCollegeIds.length ? savedCollegeIds : ['none'] },
        ...(preferredStream ? { stream: { equals: preferredStream, mode: 'insensitive' } } : {}),
      },
      orderBy: { rating: 'desc' },
      take: 4,
      select: {
        id: true,
        name: true,
        shortName: true,
        slug: true,
        city: true,
        state: true,
        stream: true,
        rating: true,
        minAnnualFee: true,
        maxAnnualFee: true,
        accreditation: true,
        avgPackageLpa: true,
        heroImageUrl: true,
        dataStatus: true,
      },
    });

    // Calculate profile completion
    const p = user?.studentProfile;
    const fields = [
      user?.fullName,
      user?.phone,
      p?.dateOfBirth,
      p?.state,
      p?.city,
      p?.educationLevel,
      p?.preferredStream,
      p?.preferredCourse,
      p?.entranceExam,
    ];
    const completed = fields.filter(Boolean).length;
    const profileCompletion = Math.round((completed / fields.length) * 100);

    res.json({
      user,
      profileCompletion,
      favourites: favourites.map((f) => f.college),
      savedCourses: savedCourses.map((s) => s.course),
      recentViews: recentViews.map((r) => ({ ...r.college, viewedAt: r.viewedAt })),
      applications,
      enquiries,
      notifications,
      upcomingDeadlines,
      recommendedColleges,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/student/profile
router.get('/profile', async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        emailVerified: true,
        avatarUrl: true,
        studentProfile: true,
      },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/student/profile
const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  dateOfBirth: z.string().optional().nullable().or(z.literal('')),
  state: z.string().trim().max(80).optional().or(z.literal('')),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  educationLevel: z.string().trim().max(80).optional().or(z.literal('')),
  preferredStream: z.string().trim().max(80).optional().or(z.literal('')),
  preferredCourse: z.string().trim().max(120).optional().or(z.literal('')),
  entranceExam: z.string().trim().max(120).optional().or(z.literal('')),
  examScore: z.union([z.coerce.number().min(0).max(2000000), z.literal(''), z.null()]).optional(),
  examScoreType: z.enum(['PERCENTILE', 'RANK', 'SCORE']).optional().or(z.literal('')),
  category: z.string().trim().max(50).optional().or(z.literal('')),
  bio: z.string().trim().max(500).optional().or(z.literal('')),
});

router.patch('/profile', validateBody(profileSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const d = req.body;
    const dob = d.dateOfBirth ? new Date(d.dateOfBirth) : null;
    const score = d.examScore === '' || d.examScore === undefined ? null : d.examScore;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        fullName: d.fullName,
        phone: d.phone || null,
        studentProfile: {
          upsert: {
            update: {
              dateOfBirth: dob && !Number.isNaN(dob.getTime()) ? dob : null,
              state: d.state || null,
              city: d.city || null,
              educationLevel: d.educationLevel || null,
              preferredStream: d.preferredStream || null,
              preferredCourse: d.preferredCourse || null,
              entranceExam: d.entranceExam || null,
              examScore: score,
              examScoreType: d.examScoreType || null,
              category: d.category || null,
              bio: d.bio || null,
            },
            create: {
              dateOfBirth: dob && !Number.isNaN(dob.getTime()) ? dob : null,
              state: d.state || null,
              city: d.city || null,
              educationLevel: d.educationLevel || null,
              preferredStream: d.preferredStream || null,
              preferredCourse: d.preferredCourse || null,
              entranceExam: d.entranceExam || null,
              examScore: score,
              examScoreType: d.examScoreType || null,
              category: d.category || null,
              bio: d.bio || null,
            },
          },
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        emailVerified: true,
        role: true,
        status: true,
        studentProfile: true,
      },
    });

    res.json({ user: updated, message: 'Profile updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/student/favourites/:collegeId (toggle)
router.post('/favourites/:collegeId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const collegeId = String(req.params.collegeId);
    const college = await prisma.college.findUnique({ where: { id: collegeId } });
    if (!college) return res.status(404).json({ error: 'College not found' });

    const existing = await prisma.studentFavourite.findUnique({
      where: { userId_collegeId: { userId, collegeId } },
    });

    if (existing) {
      await prisma.studentFavourite.delete({ where: { id: existing.id } });
      return res.json({ saved: false, message: 'Removed from saved colleges.' });
    }
    await prisma.studentFavourite.create({ data: { userId, collegeId } });
    return res.status(201).json({ saved: true, message: 'College saved to your favourites.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/student/saved-courses/:courseId (toggle)
router.post('/saved-courses/:courseId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const courseId = String(req.params.courseId);
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const existing = await prisma.savedCourse.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });

    if (existing) {
      await prisma.savedCourse.delete({ where: { id: existing.id } });
      return res.json({ saved: false, message: 'Removed from saved courses.' });
    }
    await prisma.savedCourse.create({ data: { userId, courseId } });
    return res.status(201).json({ saved: true, message: 'Course saved to your list.' });
  } catch (err) {
    next(err);
  }
});

// Comparisons CRUD
router.get('/comparisons', async (req: AuthenticatedRequest, res, next) => {
  try {
    const items = await prisma.collegeComparison.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

const comparisonSchema = z.object({
  title: z.string().trim().max(120).optional(),
  collegeIds: z.array(z.string()).min(2).max(4),
});

router.post('/comparisons', validateBody(comparisonSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const item = await prisma.collegeComparison.create({
      data: {
        userId: req.user!.id,
        title: req.body.title || `Comparison (${req.body.collegeIds.length} colleges)`,
        collegeIds: req.body.collegeIds,
      },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.delete('/comparisons/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    await prisma.collegeComparison.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    res.json({ message: 'Comparison deleted.' });
  } catch (err) {
    next(err);
  }
});

// Admission Applications CRUD
router.get('/applications', async (req: AuthenticatedRequest, res, next) => {
  try {
    const items = await prisma.admissionApplication.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        college: { select: { id: true, name: true, shortName: true, slug: true, city: true, state: true } },
        admission: { select: { id: true, title: true, slug: true, closeDate: true, status: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

const applicationSchema = z.object({
  collegeId: z.string().min(1),
  admissionId: z.string().optional().nullable(),
  courseName: z.string().trim().min(2).max(150),
  status: z.enum(['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN']).optional(),
  applicationRef: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1000).optional(),
});

router.post('/applications', validateBody(applicationSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const college = await prisma.college.findUnique({ where: { id: req.body.collegeId } });
    if (!college) return res.status(404).json({ error: 'College not found' });

    const item = await prisma.admissionApplication.create({
      data: {
        userId: req.user!.id,
        collegeId: college.id,
        admissionId: req.body.admissionId || null,
        courseName: req.body.courseName,
        status: req.body.status || 'SUBMITTED',
        applicationRef: req.body.applicationRef || `VP-${Date.now().toString().slice(-6)}`,
        submittedAt: req.body.status === 'DRAFT' ? null : new Date(),
        notes: req.body.notes || null,
      },
      include: {
        college: { select: { id: true, name: true, shortName: true, slug: true } },
      },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.delete('/applications/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    await prisma.admissionApplication.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    res.json({ message: 'Application entry removed.' });
  } catch (err) {
    next(err);
  }
});

// Enquiries (student list + submit)
router.get('/enquiries', async (req: AuthenticatedRequest, res, next) => {
  try {
    const items = await prisma.enquiry.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        college: { select: { id: true, name: true, shortName: true, slug: true, city: true } },
        course: { select: { id: true, name: true, shortName: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

const studentEnquirySchema = z.object({
  collegeId: z.string().optional().nullable(),
  courseId: z.string().optional().nullable(),
  courseText: z.string().trim().max(120).optional(),
  phone: z.string().trim().min(8).max(20),
  message: z.string().trim().min(5).max(2000),
});

router.post('/enquiries', enquiryLimiter, validateBody(studentEnquirySchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const item = await prisma.enquiry.create({
      data: {
        userId: user.id,
        collegeId: req.body.collegeId || null,
        courseId: req.body.courseId || null,
        courseText: req.body.courseText || null,
        studentName: user.fullName,
        email: user.email,
        phone: req.body.phone,
        message: req.body.message,
        status: 'NEW',
        source: 'STUDENT_DASHBOARD',
      },
      include: {
        college: { select: { id: true, name: true, shortName: true, slug: true } },
        course: { select: { id: true, name: true } },
      },
    });
    res.status(201).json({ item, message: 'Enquiry sent successfully.' });
  } catch (err) {
    next(err);
  }
});

// Notifications
router.get('/notifications', async (req: AuthenticatedRequest, res, next) => {
  try {
    const items = await prisma.notification.findMany({
      where: { OR: [{ userId: req.user!.id }, { userId: null }] },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', async (req: AuthenticatedRequest, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.id },
      data: { isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/read-all', async (req: AuthenticatedRequest, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
