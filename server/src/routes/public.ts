import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { validateBody } from '../middleware/validate.js';
import { enquiryLimiter } from '../middleware/rateLimit.js';

const router = Router();

// GET /api/public/home — aggregated live homepage data
router.get('/home', async (_req, res, next) => {
  try {
    const [
      banners,
      categories,
      featuredColleges,
      recentColleges,
      popularExams,
      admissions,
      popularCourses,
      articles,
      testimonials,
      faqs,
      collegeCount,
      courseCount,
      examCount,
      studentCount,
      cityAgg,
      allPublishedColleges,
    ] = await Promise.all([
      prisma.banner.findMany({
        where: { isActive: true, placement: 'HOME_HERO' },
        orderBy: { displayOrder: 'asc' },
        take: 4,
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        include: {
          _count: { select: { colleges: true, courses: true, exams: true } },
        },
      }),
      prisma.college.findMany({
        where: { isPublished: true, isFeatured: true },
        orderBy: [{ rating: 'desc' }, { viewCount: 'desc' }],
        take: 6,
        include: {
          courses: {
            take: 3,
            include: { course: { select: { id: true, name: true, shortName: true, slug: true } } },
          },
        },
      }),
      prisma.college.findMany({
        where: { isPublished: true },
        orderBy: { createdAt: 'desc' },
        take: 4,
        include: {
          courses: {
            take: 2,
            include: { course: { select: { id: true, name: true, shortName: true, slug: true } } },
          },
        },
      }),
      prisma.examination.findMany({
        where: { isPublished: true, isPopular: true },
        orderBy: { name: 'asc' },
        take: 8,
        include: {
          dates: { orderBy: { displayOrder: 'asc' }, take: 2 },
        },
      }),
      prisma.admissionNotification.findMany({
        where: { isPublished: true },
        orderBy: [{ isUrgent: 'desc' }, { closeDate: 'asc' }, { createdAt: 'desc' }],
        take: 6,
        include: {
          college: { select: { id: true, name: true, slug: true, city: true } },
          examination: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.course.findMany({
        where: { isPublished: true, isPopular: true },
        orderBy: { name: 'asc' },
        take: 6,
        include: { _count: { select: { collegeCourses: true } } },
      }),
      prisma.article.findMany({
        where: { isPublished: true },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: 4,
        include: { category: { select: { name: true, slug: true } } },
      }),
      prisma.testimonial.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        take: 6,
      }),
      prisma.faq.findMany({
        where: { isActive: true, scope: 'HOME' },
        orderBy: { displayOrder: 'asc' },
        take: 8,
      }),
      prisma.college.count({ where: { isPublished: true } }),
      prisma.course.count({ where: { isPublished: true } }),
      prisma.examination.count({ where: { isPublished: true } }),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.college.groupBy({
        by: ['city', 'state'],
        where: { isPublished: true },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 8,
      }),
      prisma.college.findMany({
        where: { isPublished: true },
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
          dataYear: true,
        },
        orderBy: { rating: 'desc' },
      }),
    ]);

    const topByStream: Record<string, typeof allPublishedColleges> = {};
    for (const c of allPublishedColleges) {
      if (!topByStream[c.stream]) topByStream[c.stream] = [];
      if (topByStream[c.stream].length < 4) topByStream[c.stream].push(c);
    }

    res.json({
      stats: { collegeCount, courseCount, examCount, studentCount },
      banners,
      categories,
      featuredColleges,
      recentColleges,
      popularExams,
      admissions,
      popularCourses,
      articles,
      testimonials,
      faqs,
      locations: cityAgg.map((l) => ({
        city: l.city,
        state: l.state,
        count: l._count.id,
      })),
      topByStream,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/search?q=...
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (!q || q.length < 2) {
      return res.json({ colleges: [], courses: [], exams: [], cities: [] });
    }
    const [colleges, courses, exams, cityRows] = await Promise.all([
      prisma.college.findMany({
        where: {
          isPublished: true,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { shortName: { contains: q, mode: 'insensitive' } },
            { city: { contains: q, mode: 'insensitive' } },
            { state: { contains: q, mode: 'insensitive' } },
            { stream: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, shortName: true, slug: true, city: true, state: true, stream: true },
        take: 6,
      }),
      prisma.course.findMany({
        where: {
          isPublished: true,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { shortName: { contains: q, mode: 'insensitive' } },
            { stream: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, shortName: true, slug: true, stream: true, level: true },
        take: 5,
      }),
      prisma.examination.findMany({
        where: {
          isPublished: true,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { shortName: { contains: q, mode: 'insensitive' } },
            { stream: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, shortName: true, slug: true, stream: true, level: true },
        take: 5,
      }),
      prisma.college.findMany({
        where: {
          isPublished: true,
          OR: [
            { city: { contains: q, mode: 'insensitive' } },
            { state: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { city: true, state: true },
        distinct: ['city'],
        take: 5,
      }),
    ]);
    return res.json({ colleges, courses, exams, cities: cityRows });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/articles
router.get('/articles', async (req, res, next) => {
  try {
    const type = req.query.type ? String(req.query.type) : undefined;
    const search = req.query.q ? String(req.query.q).trim() : undefined;
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(24, Math.max(1, Number(req.query.limit ?? 9)));

    const where: Record<string, unknown> = { isPublished: true };
    if (type && ['NEWS', 'BLOG', 'GUIDE', 'EXAM_UPDATE'].includes(type)) where.type = type;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { excerpt: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: { category: { select: { name: true, slug: true } } },
      }),
      prisma.article.count({ where }),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/articles/:slug
router.get('/articles/:slug', async (req, res, next) => {
  try {
    const article = await prisma.article.findFirst({
      where: { slug: req.params.slug, isPublished: true },
      include: { category: { select: { name: true, slug: true } } },
    });
    if (!article) return res.status(404).json({ error: 'Article not found' });

    const related = await prisma.article.findMany({
      where: { isPublished: true, id: { not: article.id } },
      orderBy: { publishedAt: 'desc' },
      take: 3,
      select: { id: true, title: true, slug: true, excerpt: true, type: true, coverImage: true, publishedAt: true, readTimeMin: true },
    });

    res.json({ article, related });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/pages/:slug
router.get('/pages/:slug', async (req, res, next) => {
  try {
    const page = await prisma.staticPage.findFirst({
      where: { slug: req.params.slug, isPublished: true },
    });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    res.json({ page });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/site-config
router.get('/site-config', async (_req, res, next) => {
  try {
    const rows = await prisma.siteSetting.findMany();
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.key] = r.value;
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

// POST /api/public/newsletter
const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

router.post('/newsletter', enquiryLimiter, validateBody(newsletterSchema), async (req, res, next) => {
  try {
    await prisma.newsletterSubscriber.upsert({
      where: { email: req.body.email },
      update: { isSubscribed: true },
      create: { email: req.body.email, isSubscribed: true },
    });
    res.status(201).json({ message: 'Thank you for subscribing to VidyaPath education updates!' });
  } catch (err) {
    next(err);
  }
});

// POST /api/public/contact — stores general contact enquiries in DB
const contactSchema = z.object({
  studentName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(8).max(20),
  message: z.string().trim().min(10).max(2000),
});

router.post('/contact', enquiryLimiter, validateBody(contactSchema), async (req, res, next) => {
  try {
    const enquiry = await prisma.enquiry.create({
      data: {
        studentName: req.body.studentName,
        email: req.body.email,
        phone: req.body.phone,
        message: req.body.message,
        source: 'CONTACT_PAGE',
        status: 'NEW',
      },
    });
    res.status(201).json({ message: 'Your message has been received. Our team will respond shortly.', id: enquiry.id });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/sitemap.xml
router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const base = `${req.protocol}://${req.get('host')}`.replace(':4000', ':5173');
    const [colleges, courses, exams, articles] = await Promise.all([
      prisma.college.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.course.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.examination.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.article.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    ]);

    const staticRoutes = ['', '/colleges', '/courses', '/exams', '/admissions', '/predictor', '/compare', '/articles', '/about', '/contact'];
    const urls = [
      ...staticRoutes.map((u) => `<url><loc>${base}${u}</loc></url>`),
      ...colleges.map((c) => `<url><loc>${base}/colleges/${c.slug}</loc><lastmod>${c.updatedAt.toISOString().split('T')[0]}</lastmod></url>`),
      ...courses.map((c) => `<url><loc>${base}/courses/${c.slug}</loc><lastmod>${c.updatedAt.toISOString().split('T')[0]}</lastmod></url>`),
      ...exams.map((e) => `<url><loc>${base}/exams/${e.slug}</loc><lastmod>${e.updatedAt.toISOString().split('T')[0]}</lastmod></url>`),
      ...articles.map((a) => `<url><loc>${base}/articles/${a.slug}</loc><lastmod>${a.updatedAt.toISOString().split('T')[0]}</lastmod></url>`),
    ];

    res.set('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  } catch (err) {
    next(err);
  }
});

export default router;
