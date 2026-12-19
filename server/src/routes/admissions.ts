import { Router } from 'express';
import { prisma } from '../config/prisma.js';

const router = Router();

// GET /api/admissions
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const status = String(req.query.status ?? '').trim();
    const stream = String(req.query.stream ?? '').trim();
    const urgent = req.query.urgent === 'true';

    const where: Record<string, unknown> = { isPublished: true };
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { summary: { contains: q, mode: 'insensitive' } },
        { college: { name: { contains: q, mode: 'insensitive' } } },
        { examination: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }
    if (status && ['UPCOMING', 'OPEN', 'CLOSING_SOON', 'CLOSED'].includes(status)) where.status = status;
    if (stream) where.stream = { equals: stream, mode: 'insensitive' };
    if (urgent) where.isUrgent = true;

    const [items, guides] = await Promise.all([
      prisma.admissionNotification.findMany({
        where,
        orderBy: [{ isUrgent: 'desc' }, { closeDate: 'asc' }, { createdAt: 'desc' }],
        include: {
          college: { select: { id: true, name: true, shortName: true, slug: true, city: true, state: true } },
          examination: { select: { id: true, name: true, shortName: true, slug: true } },
        },
      }),
      prisma.article.findMany({
        where: { isPublished: true, type: 'GUIDE' },
        orderBy: { publishedAt: 'desc' },
        take: 4,
        select: { id: true, title: true, slug: true, excerpt: true, coverImage: true, readTimeMin: true, publishedAt: true },
      }),
    ]);

    res.json({ items, total: items.length, guides });
  } catch (err) {
    next(err);
  }
});

// GET /api/admissions/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const admission = await prisma.admissionNotification.findFirst({
      where: { isPublished: true, OR: [{ slug: req.params.slug }, { id: req.params.slug }] },
      include: {
        college: {
          select: { id: true, name: true, shortName: true, slug: true, city: true, state: true, websiteUrl: true, phone: true, email: true },
        },
        examination: {
          select: { id: true, name: true, shortName: true, slug: true, officialWebsite: true, conductingBody: true },
        },
      },
    });
    if (!admission) return res.status(404).json({ error: 'Admission notification not found.' });
    res.json({ admission });
  } catch (err) {
    next(err);
  }
});

export default router;
