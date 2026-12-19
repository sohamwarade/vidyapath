import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  deleteLocalUploadIfExists,
  imageUpload,
  persistUploadedImage,
} from '../middleware/upload.js';
import { hashPassword, logAudit, parseCsvLine, slugify, verifyPassword } from '../utils/security.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

// ===========================================================================
// 1. Dashboard Analytics
// ===========================================================================
router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalStudents,
      totalColleges,
      totalCourses,
      totalExams,
      totalEnquiries,
      pendingEnquiries,
      publishedArticles,
      recentRegistrations,
      topViewedColleges,
      popularCourses,
      recentEnquiries,
      allUsers,
      allEnquiries,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.college.count(),
      prisma.course.count(),
      prisma.examination.count(),
      prisma.enquiry.count(),
      prisma.enquiry.count({ where: { status: { in: ['NEW', 'CONTACTED', 'IN_PROGRESS'] } } }),
      prisma.article.count({ where: { isPublished: true } }),
      prisma.user.findMany({
        where: { role: 'STUDENT' },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
          createdAt: true,
          studentProfile: { select: { preferredStream: true, city: true, state: true } },
        },
      }),
      prisma.college.findMany({
        orderBy: { viewCount: 'desc' },
        take: 6,
        select: { id: true, name: true, shortName: true, viewCount: true, rating: true, stream: true },
      }),
      prisma.course.findMany({
        take: 6,
        orderBy: { collegeCourses: { _count: 'desc' } },
        include: { _count: { select: { collegeCourses: true, enquiries: true } } },
      }),
      prisma.enquiry.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          college: { select: { name: true, shortName: true } },
          course: { select: { name: true, shortName: true } },
        },
      }),
      prisma.user.findMany({ where: { role: 'STUDENT' }, select: { createdAt: true } }),
      prisma.enquiry.findMany({ select: { createdAt: true, status: true } }),
    ]);

    // Build last 6 months chart data from real timestamps
    const months: { key: string; label: string; registrations: number; enquiries: number; activity: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      months.push({ key, label, registrations: 0, enquiries: 0, activity: 0 });
    }
    const monthMap = new Map(months.map((m) => [m.key, m]));
    for (const u of allUsers) {
      const k = `${u.createdAt.getFullYear()}-${String(u.createdAt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthMap.get(k);
      if (bucket) {
        bucket.registrations += 1;
        bucket.activity += 1;
      }
    }
    for (const e of allEnquiries) {
      const k = `${e.createdAt.getFullYear()}-${String(e.createdAt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthMap.get(k);
      if (bucket) {
        bucket.enquiries += 1;
        bucket.activity += 1;
      }
    }

    const enquiryStatusCounts = ['NEW', 'CONTACTED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((status) => ({
      status,
      count: allEnquiries.filter((e) => e.status === status).length,
    }));

    res.json({
      kpis: {
        totalStudents,
        totalColleges,
        totalCourses,
        totalExams,
        totalEnquiries,
        pendingEnquiries,
        publishedArticles,
        recentRegistrationsCount: recentRegistrations.length,
      },
      charts: {
        monthlySeries: months,
        topViewedColleges: topViewedColleges.map((c) => ({
          name: c.shortName || c.name.slice(0, 18),
          fullName: c.name,
          views: c.viewCount,
        })),
        popularCourses: popularCourses.map((c) => ({
          name: c.shortName || c.name.slice(0, 16),
          colleges: c._count.collegeCourses,
          enquiries: c._count.enquiries,
        })),
        enquiryStatusCounts,
      },
      recentRegistrations,
      recentEnquiries,
    });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 2. Colleges Management
// ===========================================================================
const collegeSchema = z.object({
  name: z.string().trim().min(2).max(200),
  shortName: z.string().trim().max(50).optional().nullable(),
  slug: z.string().trim().max(200).optional(),
  tagline: z.string().trim().max(250).optional().nullable(),
  overview: z.string().trim().min(10),
  stream: z.string().trim().min(2).max(80),
  categoryId: z.string().optional().nullable(),
  collegeType: z.enum(['UNIVERSITY', 'COLLEGE', 'INSTITUTE', 'AUTONOMOUS', 'DEEMED']).default('INSTITUTE'),
  ownership: z.enum(['GOVERNMENT', 'PRIVATE', 'PUBLIC_PRIVATE']).default('GOVERNMENT'),
  establishedYear: z.coerce.number().int().min(1800).max(2030).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  address: z.string().trim().max(300).optional().nullable(),
  pincode: z.string().trim().max(12).optional().nullable(),
  websiteUrl: z.string().trim().max(300).optional().nullable(),
  email: z.string().trim().max(150).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  accreditation: z.string().trim().max(150).optional().nullable(),
  approvedBy: z.string().trim().max(150).optional().nullable(),
  rankingNote: z.string().trim().max(200).optional().nullable(),
  rating: z.coerce.number().min(0).max(5).default(0),
  minAnnualFee: z.coerce.number().int().min(0).optional().nullable(),
  maxAnnualFee: z.coerce.number().int().min(0).optional().nullable(),
  avgPackageLpa: z.coerce.number().min(0).optional().nullable(),
  highestPackageLpa: z.coerce.number().min(0).optional().nullable(),
  placementRate: z.coerce.number().min(0).max(100).optional().nullable(),
  placementSummary: z.string().optional().nullable(),
  topRecruiters: z.array(z.string()).optional(),
  admissionSummary: z.string().optional().nullable(),
  eligibilitySummary: z.string().optional().nullable(),
  infrastructureNote: z.string().optional().nullable(),
  hostelNote: z.string().optional().nullable(),
  campusLifeNote: z.string().optional().nullable(),
  campusAreaAcres: z.coerce.number().min(0).optional().nullable(),
  studentStrength: z.coerce.number().int().min(0).optional().nullable(),
  heroImageUrl: z.string().trim().max(500).optional().nullable(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  dataStatus: z.enum(['VERIFIED', 'SAMPLE', 'PENDING_REVIEW']).default('SAMPLE'),
  dataSource: z.string().trim().max(300).optional(),
  dataYear: z.coerce.number().int().min(2000).max(2035).default(2025),
});

router.get('/colleges', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const where = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { city: { contains: q, mode: 'insensitive' as const } },
            { stream: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const items = await prisma.college.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        images: { orderBy: { displayOrder: 'asc' } },
        facilities: true,
        courses: { include: { course: { select: { id: true, name: true, shortName: true } } } },
        _count: { select: { enquiries: true, cutoffs: true, reviews: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/colleges', validateBody(collegeSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const d = req.body;
    const baseSlug = d.slug ? slugify(d.slug) : slugify(d.name);
    const existing = await prisma.college.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const college = await prisma.college.create({
      data: {
        ...d,
        slug,
        shortName: d.shortName || null,
        tagline: d.tagline || null,
        categoryId: d.categoryId || null,
        address: d.address || null,
        pincode: d.pincode || null,
        websiteUrl: d.websiteUrl || null,
        email: d.email || null,
        phone: d.phone || null,
        accreditation: d.accreditation || null,
        approvedBy: d.approvedBy || null,
        rankingNote: d.rankingNote || null,
        heroImageUrl: d.heroImageUrl || null,
        topRecruiters: d.topRecruiters ?? [],
        dataSource: d.dataSource || 'Added by Administrator — verify official brochure',
      },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'CREATE',
      entityType: 'COLLEGE',
      entityId: college.id,
      summary: `Created college: ${college.name}`,
      ipAddress: req.ip,
    });
    res.status(201).json({ college });
  } catch (err) {
    next(err);
  }
});

router.put('/colleges/:id', validateBody(collegeSchema.partial()), async (req: AuthenticatedRequest, res, next) => {
  try {
    const d = req.body;
    const college = await prisma.college.update({
      where: { id: String(req.params.id) },
      data: {
        ...d,
        ...(d.slug ? { slug: slugify(d.slug) } : {}),
      },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'UPDATE',
      entityType: 'COLLEGE',
      entityId: college.id,
      summary: `Updated college: ${college.name}`,
      ipAddress: req.ip,
    });
    res.json({ college });
  } catch (err) {
    next(err);
  }
});

router.patch('/colleges/:id/publish', async (req: AuthenticatedRequest, res, next) => {
  try {
    const current = await prisma.college.findUnique({ where: { id: String(req.params.id) } });
    if (!current) return res.status(404).json({ error: 'College not found' });
    const college = await prisma.college.update({
      where: { id: current.id },
      data: { isPublished: !current.isPublished },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'PUBLISH',
      entityType: 'COLLEGE',
      entityId: college.id,
      summary: `${college.isPublished ? 'Published' : 'Unpublished'} college: ${college.name}`,
    });
    res.json({ college });
  } catch (err) {
    next(err);
  }
});

router.delete('/colleges/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const deleted = await prisma.college.delete({ where: { id: String(req.params.id) } });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'DELETE',
      entityType: 'COLLEGE',
      entityId: deleted.id,
      summary: `Deleted college: ${deleted.name}`,
    });
    res.json({ message: 'College deleted.' });
  } catch (err) {
    next(err);
  }
});

// College images & facilities & course assignments
router.post('/colleges/:id/images', async (req, res, next) => {
  try {
    const schema = z.object({
      url: z.string().min(1),
      caption: z.string().optional(),
      isPrimary: z.boolean().optional(),
    });
    const d = schema.parse(req.body);
    const img = await prisma.collegeImage.create({
      data: {
        collegeId: req.params.id,
        url: d.url,
        caption: d.caption || null,
        altText: d.caption || null,
        isPrimary: Boolean(d.isPrimary),
      },
    });
    if (d.isPrimary) {
      await prisma.college.update({ where: { id: String(req.params.id) }, data: { heroImageUrl: d.url } });
    }
    res.status(201).json({ image: img });
  } catch (err) {
    next(err);
  }
});

router.delete('/colleges/images/:imageId', async (req, res, next) => {
  try {
    await prisma.collegeImage.delete({ where: { id: req.params.imageId } });
    res.json({ message: 'Image removed.' });
  } catch (err) {
    next(err);
  }
});

router.post('/colleges/:id/facilities', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      category: z.enum(['INFRASTRUCTURE', 'HOSTEL', 'CAMPUS_LIFE', 'ACADEMIC', 'SPORTS', 'MEDICAL']).default('INFRASTRUCTURE'),
      description: z.string().optional(),
    });
    const d = schema.parse(req.body);
    const facility = await prisma.collegeFacility.create({
      data: { collegeId: req.params.id, ...d },
    });
    res.status(201).json({ facility });
  } catch (err) {
    next(err);
  }
});

router.delete('/colleges/facilities/:facilityId', async (req, res, next) => {
  try {
    await prisma.collegeFacility.delete({ where: { id: req.params.facilityId } });
    res.json({ message: 'Facility removed.' });
  } catch (err) {
    next(err);
  }
});

router.post('/colleges/:id/courses', async (req, res, next) => {
  try {
    const schema = z.object({
      courseId: z.string().min(1),
      specialization: z.string().optional().nullable(),
      annualFee: z.coerce.number().int().min(0).optional().nullable(),
      totalFee: z.coerce.number().int().min(0).optional().nullable(),
      seats: z.coerce.number().int().min(0).optional().nullable(),
      duration: z.string().optional().nullable(),
      eligibility: z.string().optional().nullable(),
      acceptedExamText: z.string().optional().nullable(),
    });
    const d = schema.parse(req.body);
    const mapping = await prisma.collegeCourse.create({
      data: {
        collegeId: req.params.id,
        courseId: d.courseId,
        specialization: d.specialization || '',
        annualFee: d.annualFee ?? null,
        totalFee: d.totalFee ?? null,
        seats: d.seats ?? null,
        duration: d.duration || null,
        eligibility: d.eligibility || null,
        acceptedExamText: d.acceptedExamText || null,
      },
      include: { course: { select: { id: true, name: true, shortName: true } } },
    });
    res.status(201).json({ mapping });
  } catch (err) {
    next(err);
  }
});

router.delete('/colleges/courses/:mappingId', async (req, res, next) => {
  try {
    await prisma.collegeCourse.delete({ where: { id: req.params.mappingId } });
    res.json({ message: 'Course detached from college.' });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 3. Courses Management
// ===========================================================================
const courseSchema = z.object({
  name: z.string().trim().min(2).max(200),
  shortName: z.string().trim().max(50).optional().nullable(),
  slug: z.string().trim().max(200).optional(),
  stream: z.string().trim().min(2).max(80),
  level: z.string().trim().min(2).max(60),
  duration: z.string().trim().min(1).max(60),
  durationYears: z.coerce.number().min(0.5).max(10).optional().nullable(),
  mode: z.string().trim().default('Full-time'),
  description: z.string().trim().min(10),
  eligibility: z.string().trim().min(5),
  admissionProcess: z.string().optional().nullable(),
  careerOpportunities: z.array(z.string()).optional(),
  avgFeeMin: z.coerce.number().int().min(0).optional().nullable(),
  avgFeeMax: z.coerce.number().int().min(0).optional().nullable(),
  acceptedExams: z.array(z.string()).optional(),
  isPopular: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  dataStatus: z.enum(['VERIFIED', 'SAMPLE', 'PENDING_REVIEW']).default('SAMPLE'),
  dataSource: z.string().optional(),
  dataYear: z.coerce.number().int().min(2000).max(2035).default(2025),
});

router.get('/courses', async (_req, res, next) => {
  try {
    const items = await prisma.course.findMany({
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { collegeCourses: true } } },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/courses', validateBody(courseSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const d = req.body;
    const baseSlug = d.slug ? slugify(d.slug) : slugify(d.name);
    const exists = await prisma.course.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const course = await prisma.course.create({
      data: {
        ...d,
        slug,
        careerOpportunities: d.careerOpportunities ?? [],
        acceptedExams: d.acceptedExams ?? [],
      },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'CREATE',
      entityType: 'COURSE',
      entityId: course.id,
      summary: `Created course: ${course.name}`,
    });
    res.status(201).json({ course });
  } catch (err) {
    next(err);
  }
});

router.put('/courses/:id', validateBody(courseSchema.partial()), async (req: AuthenticatedRequest, res, next) => {
  try {
    const course = await prisma.course.update({
      where: { id: String(req.params.id) },
      data: req.body,
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'UPDATE',
      entityType: 'COURSE',
      entityId: course.id,
      summary: `Updated course: ${course.name}`,
    });
    res.json({ course });
  } catch (err) {
    next(err);
  }
});

router.delete('/courses/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const course = await prisma.course.delete({ where: { id: String(req.params.id) } });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'DELETE',
      entityType: 'COURSE',
      entityId: course.id,
      summary: `Deleted course: ${course.name}`,
    });
    res.json({ message: 'Course deleted.' });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 4. Examinations & Dates Management
// ===========================================================================
const examSchema = z.object({
  name: z.string().trim().min(2).max(160),
  shortName: z.string().trim().max(50).optional().nullable(),
  slug: z.string().trim().max(160).optional(),
  conductingBody: z.string().trim().min(2).max(160),
  level: z.string().trim().default('National'),
  stream: z.string().trim().min(2).max(80),
  frequency: z.string().trim().optional().nullable(),
  mode: z.string().trim().optional().nullable(),
  overview: z.string().trim().min(10),
  eligibility: z.string().trim().min(5),
  examPattern: z.string().optional().nullable(),
  syllabus: z.string().optional().nullable(),
  applicationProcess: z.string().optional().nullable(),
  resultsInfo: z.string().optional().nullable(),
  cutoffsInfo: z.string().optional().nullable(),
  preparationTips: z.string().optional().nullable(),
  officialWebsite: z.string().optional().nullable(),
  applicationFee: z.string().optional().nullable(),
  isPopular: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  dataStatus: z.enum(['VERIFIED', 'SAMPLE', 'PENDING_REVIEW']).default('SAMPLE'),
  dataSource: z.string().optional(),
  dataYear: z.coerce.number().int().min(2000).max(2035).default(2025),
});

router.get('/exams', async (_req, res, next) => {
  try {
    const items = await prisma.examination.findMany({
      orderBy: { name: 'asc' },
      include: {
        dates: { orderBy: { displayOrder: 'asc' } },
        _count: { select: { cutoffs: true, admissions: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/exams', validateBody(examSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const d = req.body;
    const slug = d.slug ? slugify(d.slug) : slugify(d.name);
    const exam = await prisma.examination.create({ data: { ...d, slug } });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'CREATE',
      entityType: 'EXAM',
      entityId: exam.id,
      summary: `Created examination: ${exam.name}`,
    });
    res.status(201).json({ exam });
  } catch (err) {
    next(err);
  }
});

router.put('/exams/:id', validateBody(examSchema.partial()), async (req: AuthenticatedRequest, res, next) => {
  try {
    const exam = await prisma.examination.update({ where: { id: String(req.params.id) }, data: req.body });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'UPDATE',
      entityType: 'EXAM',
      entityId: exam.id,
      summary: `Updated examination: ${exam.name}`,
    });
    res.json({ exam });
  } catch (err) {
    next(err);
  }
});

router.delete('/exams/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const exam = await prisma.examination.delete({ where: { id: String(req.params.id) } });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'DELETE',
      entityType: 'EXAM',
      entityId: exam.id,
      summary: `Deleted examination: ${exam.name}`,
    });
    res.json({ message: 'Examination deleted.' });
  } catch (err) {
    next(err);
  }
});

router.post('/exams/:id/dates', async (req, res, next) => {
  try {
    const schema = z.object({
      eventName: z.string().min(2),
      eventDate: z.string().optional().nullable(),
      dateLabel: z.string().optional().nullable(),
      status: z.string().default('UPCOMING'),
      description: z.string().optional().nullable(),
    });
    const d = schema.parse(req.body);
    const date = await prisma.examDate.create({
      data: {
        examinationId: req.params.id,
        eventName: d.eventName,
        eventDate: d.eventDate ? new Date(d.eventDate) : null,
        dateLabel: d.dateLabel || null,
        status: d.status,
        description: d.description || null,
      },
    });
    res.status(201).json({ date });
  } catch (err) {
    next(err);
  }
});

router.delete('/exams/dates/:dateId', async (req, res, next) => {
  try {
    await prisma.examDate.delete({ where: { id: req.params.dateId } });
    res.json({ message: 'Exam date removed.' });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 5. Cutoffs Management + CSV Import
// ===========================================================================
const cutoffSchema = z.object({
  examinationId: z.string().min(1),
  collegeId: z.string().min(1),
  courseId: z.string().optional().nullable(),
  year: z.coerce.number().int().min(2015).max(2035),
  round: z.string().trim().min(1).default('Round 1'),
  category: z.string().trim().min(1).default('General'),
  quota: z.string().trim().min(1).default('All India'),
  metricType: z.enum(['RANK', 'PERCENTILE', 'SCORE']).default('RANK'),
  openingValue: z.coerce.number().optional().nullable(),
  closingValue: z.coerce.number(),
  specialization: z.string().trim().optional().nullable(),
  dataStatus: z.enum(['VERIFIED', 'SAMPLE', 'PENDING_REVIEW']).default('SAMPLE'),
  dataSource: z.string().trim().optional(),
});

router.get('/cutoffs', async (req, res, next) => {
  try {
    const examId = String(req.query.examId ?? '').trim();
    const collegeId = String(req.query.collegeId ?? '').trim();
    const where: Record<string, unknown> = {};
    if (examId) where.examinationId = examId;
    if (collegeId) where.collegeId = collegeId;

    const items = await prisma.examCutoff.findMany({
      where,
      orderBy: [{ year: 'desc' }, { closingValue: 'asc' }],
      include: {
        examination: { select: { id: true, name: true, shortName: true } },
        college: { select: { id: true, name: true, shortName: true } },
        course: { select: { id: true, name: true, shortName: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/cutoffs', validateBody(cutoffSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const d = req.body;
    const cutoff = await prisma.examCutoff.create({
      data: {
        ...d,
        courseId: d.courseId || null,
        specialization: d.specialization || null,
        dataSource: d.dataSource || 'Entered by Administrator',
      },
      include: {
        examination: { select: { id: true, name: true, shortName: true } },
        college: { select: { id: true, name: true, shortName: true } },
        course: { select: { id: true, name: true, shortName: true } },
      },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'CREATE',
      entityType: 'CUTOFF',
      entityId: cutoff.id,
      summary: `Added cutoff for ${cutoff.college.name} (${cutoff.examination.name}, ${cutoff.year})`,
    });
    res.status(201).json({ cutoff });
  } catch (err) {
    next(err);
  }
});

router.put('/cutoffs/:id', validateBody(cutoffSchema.partial()), async (req, res, next) => {
  try {
    const cutoff = await prisma.examCutoff.update({ where: { id: String(req.params.id) }, data: req.body });
    res.json({ cutoff });
  } catch (err) {
    next(err);
  }
});

router.delete('/cutoffs/:id', async (req, res, next) => {
  try {
    await prisma.examCutoff.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'Cutoff deleted.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/cutoffs/import-csv
// Expected columns: exam_slug,college_slug,course_slug,year,round,category,quota,metric_type,opening_value,closing_value,specialization,data_status,data_source
router.post('/cutoffs/import-csv', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { csvText } = z.object({ csvText: z.string().min(10) }).parse(req.body);
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return res.status(400).json({ error: 'CSV must include a header row and at least one data row.' });
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const [exams, colleges, courses] = await Promise.all([
      prisma.examination.findMany({ select: { id: true, slug: true, name: true } }),
      prisma.college.findMany({ select: { id: true, slug: true, name: true } }),
      prisma.course.findMany({ select: { id: true, slug: true, name: true } }),
    ]);

    const examBySlug = new Map(exams.map((e) => [e.slug.toLowerCase(), e.id]));
    const collegeBySlug = new Map(colleges.map((c) => [c.slug.toLowerCase(), c.id]));
    const courseBySlug = new Map(courses.map((c) => [c.slug.toLowerCase(), c.id]));

    let imported = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => (row[h] = cols[idx] ?? ''));

      const examId = examBySlug.get((row.exam_slug || '').toLowerCase());
      const collegeId = collegeBySlug.get((row.college_slug || '').toLowerCase());
      const courseId = row.course_slug ? courseBySlug.get(row.course_slug.toLowerCase()) ?? null : null;
      const year = Number(row.year);
      const closingValue = Number(row.closing_value);

      if (!examId) {
        errors.push(`Row ${i + 1}: unknown exam_slug "${row.exam_slug}"`);
        continue;
      }
      if (!collegeId) {
        errors.push(`Row ${i + 1}: unknown college_slug "${row.college_slug}"`);
        continue;
      }
      if (Number.isNaN(year) || Number.isNaN(closingValue)) {
        errors.push(`Row ${i + 1}: invalid year or closing_value`);
        continue;
      }

      const metric = ['RANK', 'PERCENTILE', 'SCORE'].includes((row.metric_type || '').toUpperCase())
        ? (row.metric_type.toUpperCase() as 'RANK' | 'PERCENTILE' | 'SCORE')
        : 'RANK';
      const dataStatus = ['VERIFIED', 'SAMPLE', 'PENDING_REVIEW'].includes((row.data_status || '').toUpperCase())
        ? (row.data_status.toUpperCase() as 'VERIFIED' | 'SAMPLE' | 'PENDING_REVIEW')
        : 'SAMPLE';

      await prisma.examCutoff.create({
        data: {
          examinationId: examId,
          collegeId,
          courseId,
          year,
          round: row.round || 'Round 1',
          category: row.category || 'General',
          quota: row.quota || 'All India',
          metricType: metric,
          openingValue: row.opening_value ? Number(row.opening_value) : null,
          closingValue,
          specialization: row.specialization || null,
          dataStatus,
          dataSource: row.data_source || 'CSV Import',
        },
      });
      imported++;
    }

    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'IMPORT',
      entityType: 'CUTOFF',
      summary: `Imported ${imported} cutoff rows via CSV (${errors.length} skipped)`,
    });

    res.json({ imported, errors });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 6. Admissions Management
// ===========================================================================
const admissionSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().max(200).optional(),
  collegeId: z.string().optional().nullable(),
  examinationId: z.string().optional().nullable(),
  stream: z.string().optional().nullable(),
  summary: z.string().trim().min(10),
  eligibility: z.string().optional().nullable(),
  requiredDocuments: z.array(z.string()).optional(),
  applicationProcedure: z.string().optional().nullable(),
  counsellingInfo: z.string().optional().nullable(),
  officialUrl: z.string().optional().nullable(),
  openDate: z.string().optional().nullable(),
  closeDate: z.string().optional().nullable(),
  status: z.enum(['UPCOMING', 'OPEN', 'CLOSING_SOON', 'CLOSED']).default('OPEN'),
  isUrgent: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  dataStatus: z.enum(['VERIFIED', 'SAMPLE', 'PENDING_REVIEW']).default('SAMPLE'),
  dataSource: z.string().optional(),
  dataYear: z.coerce.number().int().min(2000).max(2035).default(2025),
});

router.get('/admissions', async (_req, res, next) => {
  try {
    const items = await prisma.admissionNotification.findMany({
      orderBy: [{ isUrgent: 'desc' }, { updatedAt: 'desc' }],
      include: {
        college: { select: { id: true, name: true, shortName: true } },
        examination: { select: { id: true, name: true, shortName: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/admissions', validateBody(admissionSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const d = req.body;
    const baseSlug = d.slug ? slugify(d.slug) : slugify(d.title);
    const exists = await prisma.admissionNotification.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const admission = await prisma.admissionNotification.create({
      data: {
        ...d,
        slug,
        collegeId: d.collegeId || null,
        examinationId: d.examinationId || null,
        openDate: d.openDate ? new Date(d.openDate) : null,
        closeDate: d.closeDate ? new Date(d.closeDate) : null,
        requiredDocuments: d.requiredDocuments ?? [],
      },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'CREATE',
      entityType: 'ADMISSION',
      entityId: admission.id,
      summary: `Published admission notice: ${admission.title}`,
    });
    res.status(201).json({ admission });
  } catch (err) {
    next(err);
  }
});

router.put('/admissions/:id', validateBody(admissionSchema.partial()), async (req, res, next) => {
  try {
    const d = req.body;
    const admission = await prisma.admissionNotification.update({
      where: { id: String(req.params.id) },
      data: {
        ...d,
        ...(d.openDate !== undefined ? { openDate: d.openDate ? new Date(d.openDate) : null } : {}),
        ...(d.closeDate !== undefined ? { closeDate: d.closeDate ? new Date(d.closeDate) : null } : {}),
      },
    });
    res.json({ admission });
  } catch (err) {
    next(err);
  }
});

router.delete('/admissions/:id', async (req, res, next) => {
  try {
    await prisma.admissionNotification.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'Admission notice deleted.' });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 7. Enquiries Management
// ===========================================================================
router.get('/enquiries', async (req, res, next) => {
  try {
    const status = String(req.query.status ?? '').trim();
    const q = String(req.query.q ?? '').trim();
    const where: Record<string, unknown> = {};
    if (status && ['NEW', 'CONTACTED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(status)) {
      where.status = status;
    }
    if (q) {
      where.OR = [
        { studentName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const items = await prisma.enquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        college: { select: { id: true, name: true, shortName: true } },
        course: { select: { id: true, name: true, shortName: true } },
        notes: {
          orderBy: { createdAt: 'desc' },
          include: { author: { select: { fullName: true, email: true } } },
        },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.patch('/enquiries/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { status } = z
      .object({ status: z.enum(['NEW', 'CONTACTED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']) })
      .parse(req.body);
    const enquiry = await prisma.enquiry.update({
      where: { id: String(req.params.id) },
      data: { status },
    });
    if (enquiry.userId) {
      await prisma.notification.create({
        data: {
          userId: enquiry.userId,
          title: 'Enquiry Status Updated',
          message: `Your enquiry status has been updated to ${status.replace('_', ' ')}.`,
          type: 'ENQUIRY',
          linkUrl: '/student/enquiries',
        },
      });
    }
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'UPDATE',
      entityType: 'ENQUIRY',
      entityId: enquiry.id,
      summary: `Updated enquiry ${enquiry.id} status to ${status}`,
    });
    res.json({ enquiry });
  } catch (err) {
    next(err);
  }
});

router.post('/enquiries/:id/notes', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { note } = z.object({ note: z.string().trim().min(2).max(1500) }).parse(req.body);
    const created = await prisma.enquiryNote.create({
      data: {
        enquiryId: String(req.params.id),
        authorId: req.user!.id,
        note,
      },
      include: { author: { select: { fullName: true, email: true } } },
    });
    res.status(201).json({ note: created });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 8. User Management
// ===========================================================================
router.get('/users', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const role = String(req.query.role ?? '').trim();
    const where: Record<string, unknown> = {};
    if (role && ['STUDENT', 'ADMIN'].includes(role)) where.role = role;
    if (q) {
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }

    const items = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        adminRoleId: true,
        adminRole: { select: { id: true, name: true } },
        studentProfile: true,
        _count: { select: { favourites: true, enquiries: true, applications: true } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { status } = z
      .object({ status: z.enum(['ACTIVE', 'SUSPENDED']) })
      .parse(req.body);
    if (String(req.params.id) === req.user!.id && status === 'SUSPENDED') {
      return res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
    }
    const user = await prisma.user.update({
      where: { id: String(req.params.id) },
      data: { status },
      select: { id: true, fullName: true, email: true, role: true, status: true },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: status === 'SUSPENDED' ? 'SUSPEND' : 'ACTIVATE',
      entityType: 'USER',
      entityId: user.id,
      summary: `Set user ${user.email} status to ${status}`,
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/role', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { role, adminRoleId } = z
      .object({
        role: z.enum(['STUDENT', 'ADMIN']),
        adminRoleId: z.string().optional().nullable(),
      })
      .parse(req.body);
    if (String(req.params.id) === req.user!.id && role !== 'ADMIN') {
      return res.status(400).json({ error: 'You cannot revoke your own administrator access.' });
    }
    const user = await prisma.user.update({
      where: { id: String(req.params.id) },
      data: { role, adminRoleId: role === 'ADMIN' ? adminRoleId || null : null },
      select: { id: true, fullName: true, email: true, role: true, adminRoleId: true },
    });
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'UPDATE',
      entityType: 'USER_ROLE',
      entityId: user.id,
      summary: `Changed role for ${user.email} to ${role}`,
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 9. Content Management (Articles, Categories, Banners, FAQs, Testimonials, Static Pages)
// ===========================================================================
router.get('/articles', async (_req, res, next) => {
  try {
    const items = await prisma.article.findMany({
      orderBy: { updatedAt: 'desc' },
      include: { category: { select: { id: true, name: true } } },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

const articleSchema = z.object({
  title: z.string().trim().min(4).max(200),
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().trim().min(20),
  coverImage: z.string().optional().nullable(),
  type: z.enum(['NEWS', 'BLOG', 'GUIDE', 'EXAM_UPDATE']).default('NEWS'),
  categoryId: z.string().optional().nullable(),
  authorName: z.string().optional(),
  tags: z.array(z.string()).optional(),
  readTimeMin: z.coerce.number().int().min(1).max(60).default(4),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  dataStatus: z.enum(['VERIFIED', 'SAMPLE', 'PENDING_REVIEW']).default('SAMPLE'),
});

router.post('/articles', validateBody(articleSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const d = req.body;
    const baseSlug = slugify(d.title);
    const exists = await prisma.article.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const article = await prisma.article.create({
      data: {
        ...d,
        slug,
        categoryId: d.categoryId || null,
        authorId: req.user!.id,
        authorName: d.authorName || req.user!.fullName,
        tags: d.tags ?? [],
        publishedAt: d.isPublished ? new Date() : null,
      },
    });
    res.status(201).json({ article });
  } catch (err) {
    next(err);
  }
});

router.put('/articles/:id', validateBody(articleSchema.partial()), async (req, res, next) => {
  try {
    const article = await prisma.article.update({ where: { id: String(req.params.id) }, data: req.body });
    res.json({ article });
  } catch (err) {
    next(err);
  }
});

router.delete('/articles/:id', async (req, res, next) => {
  try {
    await prisma.article.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'Article deleted.' });
  } catch (err) {
    next(err);
  }
});

// Banners
router.get('/banners', async (_req, res, next) => {
  try {
    const items = await prisma.banner.findMany({ orderBy: { displayOrder: 'asc' } });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/banners', async (req, res, next) => {
  try {
    const d = z
      .object({
        title: z.string().min(2),
        subtitle: z.string().optional().nullable(),
        ctaText: z.string().optional().nullable(),
        ctaUrl: z.string().optional().nullable(),
        imageUrl: z.string().optional().nullable(),
        placement: z.string().default('HOME_HERO'),
        displayOrder: z.coerce.number().int().default(0),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);
    const banner = await prisma.banner.create({ data: d });
    res.status(201).json({ banner });
  } catch (err) {
    next(err);
  }
});

router.put('/banners/:id', async (req, res, next) => {
  try {
    const banner = await prisma.banner.update({ where: { id: String(req.params.id) }, data: req.body });
    res.json({ banner });
  } catch (err) {
    next(err);
  }
});

router.delete('/banners/:id', async (req, res, next) => {
  try {
    await prisma.banner.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'Banner deleted.' });
  } catch (err) {
    next(err);
  }
});

// FAQs
router.get('/faqs', async (_req, res, next) => {
  try {
    const items = await prisma.faq.findMany({
      orderBy: [{ scope: 'asc' }, { displayOrder: 'asc' }],
      include: { college: { select: { name: true, shortName: true } } },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/faqs', async (req, res, next) => {
  try {
    const d = z
      .object({
        question: z.string().min(5),
        answer: z.string().min(5),
        scope: z.string().default('HOME'),
        collegeId: z.string().optional().nullable(),
        displayOrder: z.coerce.number().int().default(0),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);
    const faq = await prisma.faq.create({ data: { ...d, collegeId: d.collegeId || null } });
    res.status(201).json({ faq });
  } catch (err) {
    next(err);
  }
});

router.delete('/faqs/:id', async (req, res, next) => {
  try {
    await prisma.faq.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'FAQ deleted.' });
  } catch (err) {
    next(err);
  }
});

// Testimonials
router.get('/testimonials', async (_req, res, next) => {
  try {
    const items = await prisma.testimonial.findMany({ orderBy: { displayOrder: 'asc' } });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/testimonials', async (req, res, next) => {
  try {
    const d = z
      .object({
        name: z.string().min(2),
        role: z.string().min(2),
        collegeName: z.string().optional().nullable(),
        quote: z.string().min(10),
        rating: z.coerce.number().int().min(1).max(5).default(5),
        isSample: z.boolean().default(true),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);
    const testimonial = await prisma.testimonial.create({ data: d });
    res.status(201).json({ testimonial });
  } catch (err) {
    next(err);
  }
});

router.delete('/testimonials/:id', async (req, res, next) => {
  try {
    await prisma.testimonial.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'Testimonial deleted.' });
  } catch (err) {
    next(err);
  }
});

// Categories
router.get('/categories', async (_req, res, next) => {
  try {
    const items = await prisma.category.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { _count: { select: { colleges: true, courses: true, exams: true } } },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// Static Pages
router.get('/pages', async (_req, res, next) => {
  try {
    const items = await prisma.staticPage.findMany({ orderBy: { slug: 'asc' } });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.put('/pages/:id', async (req, res, next) => {
  try {
    const d = z
      .object({
        title: z.string().min(2),
        content: z.string().min(10),
        metaTitle: z.string().optional().nullable(),
        metaDescription: z.string().optional().nullable(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    const page = await prisma.staticPage.update({ where: { id: String(req.params.id) }, data: d });
    res.json({ page });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 10. Media Management
// ===========================================================================
router.get('/media', async (_req, res, next) => {
  try {
    const items = await prisma.mediaAsset.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/media/upload', imageUpload.single('file'), async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please attach an image file.' });
    const folder = String(req.body.folder ?? 'general').replace(/[^a-z0-9-_]/gi, '') || 'general';
    const altText = req.body.altText ? String(req.body.altText) : req.file.originalname;
    const saved = await persistUploadedImage(req.file, folder);

    const asset = await prisma.mediaAsset.create({
      data: {
        filename: saved.filename,
        url: saved.url,
        provider: saved.provider,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        folder,
        altText,
        uploadedById: req.user!.id,
      },
    });
    res.status(201).json({ asset });
  } catch (err) {
    next(err);
  }
});

router.delete('/media/:id', async (req, res, next) => {
  try {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: String(req.params.id) } });
    if (!asset) return res.status(404).json({ error: 'Media asset not found.' });
    if (asset.provider === 'LOCAL') deleteLocalUploadIfExists(asset.url);
    await prisma.mediaAsset.delete({ where: { id: asset.id } });
    res.json({ message: 'Media asset deleted.' });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// 11. Settings, Roles, Permissions & Audit Logs
// ===========================================================================
router.get('/settings', async (_req, res, next) => {
  try {
    const [settings, roles, permissions, auditLogs] = await Promise.all([
      prisma.siteSetting.findMany({ orderBy: { group: 'asc' } }),
      prisma.adminRole.findMany({
        include: {
          permissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
      }),
      prisma.permission.findMany({ orderBy: { module: 'asc' } }),
      prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    ]);
    res.json({ settings, roles, permissions, auditLogs });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { items } = z
      .object({
        items: z.array(
          z.object({
            key: z.string().min(1),
            value: z.string(),
            group: z.string().optional(),
          })
        ),
      })
      .parse(req.body);

    for (const item of items) {
      await prisma.siteSetting.upsert({
        where: { key: item.key },
        update: { value: item.value, ...(item.group ? { group: item.group } : {}) },
        create: { key: item.key, value: item.value, group: item.group || 'GENERAL' },
      });
    }
    await logAudit({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'UPDATE',
      entityType: 'SETTINGS',
      summary: `Updated ${items.length} site configuration settings`,
    });
    res.json({ message: 'Settings saved successfully.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile/password', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { currentPassword, newPassword } = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8).max(100),
      })
      .parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || !user.passwordHash) return res.status(400).json({ error: 'Password login not available.' });
    const ok = await verifyPassword(currentPassword, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Current password is incorrect.' });

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
