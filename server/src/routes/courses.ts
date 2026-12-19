import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/courses
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const stream = String(req.query.stream ?? '').trim();
    const level = String(req.query.level ?? '').trim();
    const mode = String(req.query.mode ?? '').trim();
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(36, Math.max(1, Number(req.query.limit ?? 12)));

    const where: Record<string, unknown> = { isPublished: true };
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortName: { contains: q, mode: 'insensitive' } },
        { stream: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (stream) where.stream = { equals: stream, mode: 'insensitive' };
    if (level) where.level = { equals: level, mode: 'insensitive' };
    if (mode) where.mode = { equals: mode, mode: 'insensitive' };

    const [items, total, meta] = await Promise.all([
      prisma.course.findMany({
        where,
        orderBy: [{ isPopular: 'desc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { collegeCourses: true } },
        },
      }),
      prisma.course.count({ where }),
      prisma.course.findMany({
        where: { isPublished: true },
        select: { stream: true, level: true, mode: true },
      }),
    ]);

    let savedIds: string[] = [];
    if (req.user) {
      const saved = await prisma.savedCourse.findMany({
        where: { userId: req.user.id },
        select: { courseId: true },
      });
      savedIds = saved.map((s) => s.courseId);
    }

    res.json({
      items: items.map((c) => ({ ...c, isSaved: savedIds.includes(c.id) })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      facets: {
        streams: Array.from(new Set(meta.map((m) => m.stream))).sort(),
        levels: Array.from(new Set(meta.map((m) => m.level))).sort(),
        modes: Array.from(new Set(meta.map((m) => m.mode))).sort(),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/courses/:slug
router.get('/:slug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const slug = String(req.params.slug);
    const course = await prisma.course.findFirst({
      where: { isPublished: true, OR: [{ slug }, { id: slug }] },
      include: {
        category: true,
        collegeCourses: {
          where: { college: { isPublished: true } },
          include: {
            college: {
              select: {
                id: true,
                name: true,
                shortName: true,
                slug: true,
                city: true,
                state: true,
                rating: true,
                ownership: true,
                accreditation: true,
                avgPackageLpa: true,
                heroImageUrl: true,
                dataStatus: true,
              },
            },
          },
          orderBy: [{ college: { rating: 'desc' } }],
        },
      },
    });

    if (!course) return res.status(404).json({ error: 'Course not found' });

    let isSaved = false;
    if (req.user) {
      const saved = await prisma.savedCourse.findUnique({
        where: { userId_courseId: { userId: req.user.id, courseId: course.id } },
      });
      isSaved = Boolean(saved);
    }

    const exams = course.acceptedExams.length
      ? await prisma.examination.findMany({
          where: {
            isPublished: true,
            OR: course.acceptedExams.flatMap((name) => [
              { name: { contains: name, mode: 'insensitive' as const } },
              { shortName: { contains: name, mode: 'insensitive' as const } },
            ]),
          },
          select: { id: true, name: true, shortName: true, slug: true, conductingBody: true, level: true },
        })
      : [];

    res.json({ course: { ...course, isSaved }, exams });
  } catch (err) {
    next(err);
  }
});

export default router;
