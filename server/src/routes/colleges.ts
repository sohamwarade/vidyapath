import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { enquiryLimiter } from '../middleware/rateLimit.js';

const router = Router();

// GET /api/colleges — search, advanced filters, sorting, pagination
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const city = String(req.query.city ?? '').trim();
    const state = String(req.query.state ?? '').trim();
    const stream = String(req.query.stream ?? '').trim();
    const course = String(req.query.course ?? '').trim();
    const collegeType = String(req.query.collegeType ?? '').trim();
    const ownership = String(req.query.ownership ?? '').trim();
    const accreditation = String(req.query.accreditation ?? '').trim();
    const exam = String(req.query.exam ?? '').trim();
    const maxFee = req.query.maxFee ? Number(req.query.maxFee) : undefined;
    const minRating = req.query.minRating ? Number(req.query.minRating) : undefined;
    const sort = String(req.query.sort ?? 'rating_desc');
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(36, Math.max(1, Number(req.query.limit ?? 12)));

    const andConditions: Record<string, unknown>[] = [{ isPublished: true }];

    if (q) {
      andConditions.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { shortName: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { state: { contains: q, mode: 'insensitive' } },
          { stream: { contains: q, mode: 'insensitive' } },
          { overview: { contains: q, mode: 'insensitive' } },
        ],
      });
    }
    if (city) andConditions.push({ city: { equals: city, mode: 'insensitive' } });
    if (state) andConditions.push({ state: { equals: state, mode: 'insensitive' } });
    if (stream) andConditions.push({ stream: { equals: stream, mode: 'insensitive' } });
    if (collegeType && ['UNIVERSITY', 'COLLEGE', 'INSTITUTE', 'AUTONOMOUS', 'DEEMED'].includes(collegeType)) {
      andConditions.push({ collegeType });
    }
    if (ownership && ['GOVERNMENT', 'PRIVATE', 'PUBLIC_PRIVATE'].includes(ownership)) {
      andConditions.push({ ownership });
    }
    if (accreditation) {
      andConditions.push({ accreditation: { contains: accreditation, mode: 'insensitive' } });
    }
    if (maxFee && !Number.isNaN(maxFee)) {
      andConditions.push({
        OR: [{ minAnnualFee: { lte: maxFee } }, { maxAnnualFee: { lte: maxFee } }],
      });
    }
    if (minRating && !Number.isNaN(minRating)) {
      andConditions.push({ rating: { gte: minRating } });
    }
    if (course) {
      andConditions.push({
        courses: {
          some: {
            course: {
              OR: [
                { slug: { equals: course, mode: 'insensitive' } },
                { name: { contains: course, mode: 'insensitive' } },
                { shortName: { contains: course, mode: 'insensitive' } },
              ],
            },
          },
        },
      });
    }
    if (exam) {
      andConditions.push({
        OR: [
          {
            cutoffs: {
              some: {
                examination: {
                  OR: [
                    { slug: { equals: exam, mode: 'insensitive' } },
                    { name: { contains: exam, mode: 'insensitive' } },
                  ],
                },
              },
            },
          },
          {
            courses: {
              some: { acceptedExamText: { contains: exam, mode: 'insensitive' } },
            },
          },
          { admissionSummary: { contains: exam, mode: 'insensitive' } },
        ],
      });
    }

    const where = { AND: andConditions };

    let orderBy: Record<string, string>[] = [{ rating: 'desc' }, { viewCount: 'desc' }];
    switch (sort) {
      case 'fee_asc':
        orderBy = [{ minAnnualFee: 'asc' }];
        break;
      case 'fee_desc':
        orderBy = [{ maxAnnualFee: 'desc' }];
        break;
      case 'package_desc':
        orderBy = [{ avgPackageLpa: 'desc' }];
        break;
      case 'name_asc':
        orderBy = [{ name: 'asc' }];
        break;
      case 'popular':
        orderBy = [{ viewCount: 'desc' }];
        break;
      default:
        orderBy = [{ rating: 'desc' }, { viewCount: 'desc' }];
    }

    const [items, total, filterMeta] = await Promise.all([
      prisma.college.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          courses: {
            take: 3,
            include: { course: { select: { id: true, name: true, shortName: true, slug: true } } },
          },
          _count: { select: { courses: true, reviews: true } },
        },
      }),
      prisma.college.count({ where }),
      prisma.college.findMany({
        where: { isPublished: true },
        select: { city: true, state: true, stream: true, accreditation: true },
      }),
    ]);

    const cities = Array.from(new Set(filterMeta.map((f) => f.city))).sort();
    const states = Array.from(new Set(filterMeta.map((f) => f.state))).sort();
    const streams = Array.from(new Set(filterMeta.map((f) => f.stream))).sort();
    const accreditations = Array.from(
      new Set(
        filterMeta
          .flatMap((f) => (f.accreditation ? f.accreditation.split(',').map((s) => s.trim()) : []))
          .filter(Boolean)
      )
    ).sort();

    let savedIds: string[] = [];
    if (req.user) {
      const favs = await prisma.studentFavourite.findMany({
        where: { userId: req.user.id },
        select: { collegeId: true },
      });
      savedIds = favs.map((f) => f.collegeId);
    }

    res.json({
      items: items.map((c) => ({ ...c, isSaved: savedIds.includes(c.id) })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      facets: { cities, states, streams, accreditations },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/colleges/compare?ids=id1,id2,id3,id4 (or slugs)
router.get('/compare', async (req, res, next) => {
  try {
    const raw = String(req.query.ids ?? '').trim();
    const ids = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    if (ids.length === 0) {
      return res.json({ colleges: [] });
    }

    const colleges = await prisma.college.findMany({
      where: {
        isPublished: true,
        OR: [{ id: { in: ids } }, { slug: { in: ids } }],
      },
      include: {
        courses: {
          include: { course: { select: { id: true, name: true, shortName: true, slug: true, duration: true } } },
          take: 10,
        },
        facilities: true,
        cutoffs: {
          include: { examination: { select: { name: true, shortName: true } } },
          take: 6,
          orderBy: { year: 'desc' },
        },
      },
    });

    res.json({ colleges });
  } catch (err) {
    next(err);
  }
});

// GET /api/colleges/:slug
router.get('/:slug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const slug = String(req.params.slug);
    const college = await prisma.college.findFirst({
      where: { isPublished: true, OR: [{ slug }, { id: slug }] },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }] },
        facilities: { orderBy: { category: 'asc' } },
        courses: {
          include: { course: true },
          orderBy: [{ isFeatured: 'desc' }, { annualFee: 'asc' }],
        },
        cutoffs: {
          include: {
            examination: { select: { id: true, name: true, shortName: true, slug: true } },
            course: { select: { id: true, name: true, shortName: true } },
          },
          orderBy: [{ year: 'desc' }, { closingValue: 'asc' }],
        },
        admissions: {
          where: { isPublished: true },
          orderBy: [{ isUrgent: 'desc' }, { closeDate: 'asc' }],
        },
        reviews: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { id: true, fullName: true } } },
        },
        faqs: {
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });

    if (!college) {
      return res.status(404).json({ error: 'College not found.' });
    }

    // Track view asynchronously
    prisma.college
      .update({ where: { id: college.id }, data: { viewCount: { increment: 1 } } })
      .catch(() => {});

    let isSaved = false;
    if (req.user) {
      const fav = await prisma.studentFavourite.findUnique({
        where: { userId_collegeId: { userId: req.user.id, collegeId: college.id } },
      });
      isSaved = Boolean(fav);
      prisma.recentlyViewedCollege
        .upsert({
          where: { userId_collegeId: { userId: req.user.id, collegeId: college.id } },
          update: { viewedAt: new Date() },
          create: { userId: req.user.id, collegeId: college.id },
        })
        .catch(() => {});
    }

    const similarColleges = await prisma.college.findMany({
      where: {
        isPublished: true,
        id: { not: college.id },
        stream: college.stream,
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
        rating: true,
        minAnnualFee: true,
        maxAnnualFee: true,
        heroImageUrl: true,
        accreditation: true,
        dataStatus: true,
      },
    });

    res.json({ college: { ...college, isSaved }, similarColleges });
  } catch (err) {
    next(err);
  }
});

// POST /api/colleges/:id/reviews
const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(4).max(120),
  comment: z.string().trim().min(20).max(2000),
  pros: z.string().trim().max(500).optional(),
  cons: z.string().trim().max(500).optional(),
  courseTaken: z.string().trim().max(120).optional(),
  graduationYr: z.coerce.number().int().min(1980).max(2032).optional(),
});

router.post('/:id/reviews', requireAuth, validateBody(reviewSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const college = await prisma.college.findUnique({ where: { id: String(req.params.id) } });
    if (!college) return res.status(404).json({ error: 'College not found' });

    const review = await prisma.review.create({
      data: {
        collegeId: college.id,
        userId: req.user!.id,
        rating: req.body.rating,
        title: req.body.title,
        comment: req.body.comment,
        pros: req.body.pros || null,
        cons: req.body.cons || null,
        courseTaken: req.body.courseTaken || null,
        graduationYr: req.body.graduationYr ?? null,
        status: 'APPROVED',
        isSample: false,
      },
      include: { user: { select: { id: true, fullName: true } } },
    });

    const stats = await prisma.review.aggregate({
      where: { collegeId: college.id, status: 'APPROVED' },
      _avg: { rating: true },
      _count: { id: true },
    });

    await prisma.college.update({
      where: { id: college.id },
      data: {
        rating: Number((stats._avg.rating ?? college.rating).toFixed(1)),
        reviewCount: stats._count.id,
      },
    });

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

// POST /api/colleges/:id/enquiries (works for both logged-in students and guests)
const enquirySchema = z.object({
  studentName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(8).max(20),
  courseId: z.string().optional().nullable(),
  courseText: z.string().trim().max(150).optional(),
  message: z.string().trim().min(5).max(2000),
});

router.post(
  '/:id/enquiries',
  enquiryLimiter,
  optionalAuth,
  validateBody(enquirySchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const college = await prisma.college.findUnique({ where: { id: String(req.params.id) } });
      if (!college) return res.status(404).json({ error: 'College not found' });

      const enquiry = await prisma.enquiry.create({
        data: {
          userId: req.user?.id ?? null,
          collegeId: college.id,
          courseId: req.body.courseId || null,
          courseText: req.body.courseText || null,
          studentName: req.body.studentName,
          email: req.body.email,
          phone: req.body.phone,
          message: req.body.message,
          source: 'COLLEGE_PAGE',
          status: 'NEW',
        },
        include: {
          college: { select: { name: true, slug: true } },
          course: { select: { name: true } },
        },
      });

      if (req.user) {
        await prisma.notification.create({
          data: {
            userId: req.user.id,
            title: `Enquiry Submitted: ${college.shortName || college.name}`,
            message: 'We have recorded your enquiry. Track status updates from your dashboard.',
            type: 'ENQUIRY',
            linkUrl: '/student/enquiries',
          },
        });
      }

      res.status(201).json({ enquiry, message: 'Enquiry submitted successfully!' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
