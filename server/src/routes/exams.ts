import { Router } from 'express';
import { prisma } from '../config/prisma.js';

const router = Router();

// GET /api/exams
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const stream = String(req.query.stream ?? '').trim();
    const level = String(req.query.level ?? '').trim();

    const where: Record<string, unknown> = { isPublished: true };
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortName: { contains: q, mode: 'insensitive' } },
        { conductingBody: { contains: q, mode: 'insensitive' } },
        { stream: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (stream) where.stream = { equals: stream, mode: 'insensitive' };
    if (level) where.level = { equals: level, mode: 'insensitive' };

    const items = await prisma.examination.findMany({
      where,
      orderBy: [{ isPopular: 'desc' }, { name: 'asc' }],
      include: {
        dates: { orderBy: { displayOrder: 'asc' }, take: 3 },
        _count: { select: { cutoffs: true, admissions: true } },
      },
    });

    const streams = Array.from(new Set(items.map((e) => e.stream))).sort();
    res.json({ items, total: items.length, facets: { streams } });
  } catch (err) {
    next(err);
  }
});

// GET /api/exams/predict?examId=...&value=...&category=General&quota=All India&stream=...
router.get('/predict', async (req, res, next) => {
  try {
    const examId = String(req.query.examId ?? '').trim();
    const value = Number(req.query.value);
    const category = String(req.query.category ?? 'General').trim();
    const quota = String(req.query.quota ?? '').trim();

    if (!examId || Number.isNaN(value) || value <= 0) {
      return res.status(400).json({ error: 'Please select an examination and enter a valid positive score, percentile, or rank.' });
    }

    const exam = await prisma.examination.findFirst({
      where: { isPublished: true, OR: [{ id: examId }, { slug: examId }] },
    });
    if (!exam) return res.status(404).json({ error: 'Examination not found.' });

    const where: Record<string, unknown> = {
      examinationId: exam.id,
      college: { isPublished: true },
    };
    if (category && category !== 'ALL') where.category = { equals: category, mode: 'insensitive' };
    if (quota && quota !== 'ALL') where.quota = { equals: quota, mode: 'insensitive' };

    const cutoffs = await prisma.examCutoff.findMany({
      where,
      include: {
        college: {
          select: {
            id: true,
            name: true,
            shortName: true,
            slug: true,
            city: true,
            state: true,
            ownership: true,
            rating: true,
            minAnnualFee: true,
            maxAnnualFee: true,
            avgPackageLpa: true,
            accreditation: true,
            heroImageUrl: true,
            dataStatus: true,
          },
        },
        course: { select: { id: true, name: true, shortName: true, slug: true } },
      },
      orderBy: [{ year: 'desc' }, { closingValue: 'asc' }],
    });

    const predictions = cutoffs
      .map((c) => {
        const isRank = c.metricType === 'RANK';
        // For RANK: lower is better (user rank <= closing rank is high chance)
        // For PERCENTILE/SCORE: higher is better (user value >= closing value is high chance)
        let chance: 'HIGH' | 'MODERATE' | 'LOW';
        if (isRank) {
          if (value <= c.closingValue * 0.9) chance = 'HIGH';
          else if (value <= c.closingValue * 1.15) chance = 'MODERATE';
          else chance = 'LOW';
        } else {
          if (value >= c.closingValue + 2) chance = 'HIGH';
          else if (value >= c.closingValue - 3) chance = 'MODERATE';
          else chance = 'LOW';
        }
        return {
          cutoffId: c.id,
          college: c.college,
          course: c.course,
          specialization: c.specialization,
          year: c.year,
          round: c.round,
          category: c.category,
          quota: c.quota,
          metricType: c.metricType,
          openingValue: c.openingValue,
          closingValue: c.closingValue,
          dataStatus: c.dataStatus,
          dataSource: c.dataSource,
          chance,
        };
      })
      .filter((p) => p.chance !== 'LOW' || cutoffs.length <= 6);

    res.json({
      exam: { id: exam.id, name: exam.name, shortName: exam.shortName, slug: exam.slug, stream: exam.stream },
      input: { value, category, quota },
      disclaimer:
        'Predictions are indicative only, generated from stored cutoff records (including illustrative sample records where marked). Actual admission depends on official counselling rounds, seat matrix, and reservation norms.',
      results: predictions,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/exams/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const slug = req.params.slug;
    const exam = await prisma.examination.findFirst({
      where: { isPublished: true, OR: [{ slug }, { id: slug }] },
      include: {
        category: true,
        dates: { orderBy: { displayOrder: 'asc' } },
        cutoffs: {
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
                minAnnualFee: true,
                maxAnnualFee: true,
                heroImageUrl: true,
                dataStatus: true,
              },
            },
            course: { select: { id: true, name: true, shortName: true, slug: true } },
          },
          orderBy: [{ year: 'desc' }, { closingValue: 'asc' }],
        },
        admissions: {
          where: { isPublished: true },
          orderBy: { closeDate: 'asc' },
        },
      },
    });

    if (!exam) return res.status(404).json({ error: 'Examination not found.' });

    const relatedCollegeMap = new Map<string, typeof exam.cutoffs[number]['college']>();
    for (const c of exam.cutoffs) {
      if (!relatedCollegeMap.has(c.college.id)) relatedCollegeMap.set(c.college.id, c.college);
    }

    res.json({ exam, relatedColleges: Array.from(relatedCollegeMap.values()) });
  } catch (err) {
    next(err);
  }
});

export default router;
