import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SAMPLE_SRC = 'Illustrative Sample Data — verify latest figures on official institute/exam website';
const EXAM_SRC = 'Public exam brochure structure — confirm latest dates on official conducting body portal';

const CAMPUS_IMAGES = [
  'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?auto=format&fit=crop&w=1200&q=80',
];

async function main() {
  console.log('Seeding VidyaPath PostgreSQL database...');

  // 1. Permissions & Admin Roles
  const permissionsData = [
    { code: '*', name: 'Full Access', module: 'SYSTEM', description: 'Unrestricted super administrator access' },
    { code: 'colleges.manage', name: 'Manage Colleges', module: 'COLLEGES', description: 'Create, edit, publish, delete colleges' },
    { code: 'courses.manage', name: 'Manage Courses', module: 'COURSES', description: 'Create, edit, delete courses' },
    { code: 'exams.manage', name: 'Manage Exams & Cutoffs', module: 'EXAMS', description: 'Manage exams, dates, and cutoffs' },
    { code: 'admissions.manage', name: 'Manage Admissions', module: 'ADMISSIONS', description: 'Publish admission notices' },
    { code: 'enquiries.manage', name: 'Manage Enquiries', module: 'ENQUIRIES', description: 'Update enquiry status and notes' },
    { code: 'users.manage', name: 'Manage Users', module: 'USERS', description: 'View, suspend, activate users' },
    { code: 'cms.manage', name: 'Manage Content & Media', module: 'CMS', description: 'Articles, banners, FAQs, media' },
  ];

  const perms = new Map<string, string>();
  for (const p of permissionsData) {
    const row = await prisma.permission.upsert({
      where: { code: p.code },
      update: p,
      create: p,
    });
    perms.set(p.code, row.id);
  }

  const superAdminRole = await prisma.adminRole.upsert({
    where: { name: 'Super Admin' },
    update: {},
    create: { name: 'Super Admin', description: 'Complete platform and settings administration', isSystem: true },
  });
  const contentRole = await prisma.adminRole.upsert({
    where: { name: 'Content Manager' },
    update: {},
    create: { name: 'Content Manager', description: 'Manages colleges, courses, exams, articles, and media', isSystem: false },
  });
  const counsellorRole = await prisma.adminRole.upsert({
    where: { name: 'Counsellor' },
    update: {},
    create: { name: 'Counsellor', description: 'Handles student enquiries and admission guidance', isSystem: false },
  });

  await prisma.adminRolePermission.upsert({
    where: { roleId_permissionId: { roleId: superAdminRole.id, permissionId: perms.get('*')! } },
    update: {},
    create: { roleId: superAdminRole.id, permissionId: perms.get('*')! },
  });
  for (const code of ['colleges.manage', 'courses.manage', 'exams.manage', 'admissions.manage', 'cms.manage']) {
    await prisma.adminRolePermission.upsert({
      where: { roleId_permissionId: { roleId: contentRole.id, permissionId: perms.get(code)! } },
      update: {},
      create: { roleId: contentRole.id, permissionId: perms.get(code)! },
    });
  }
  await prisma.adminRolePermission.upsert({
    where: { roleId_permissionId: { roleId: counsellorRole.id, permissionId: perms.get('enquiries.manage')! } },
    update: {},
    create: { roleId: counsellorRole.id, permissionId: perms.get('enquiries.manage')! },
  });

  // 2. Users (Admin + Demo Students)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@vidyapath.in').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@VidyaPath2026';
  const adminHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN', adminRoleId: superAdminRole.id, passwordHash: adminHash },
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      fullName: 'VidyaPath Administrator',
      phone: '+91 98200 00001',
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerified: true,
      adminRoleId: superAdminRole.id,
      lastLoginAt: new Date(),
    },
  });

  const studentHash = await bcrypt.hash('Student@123', 12);
  const student1 = await prisma.user.upsert({
    where: { email: 'aarav.sharma@example.in' },
    update: {},
    create: {
      email: 'aarav.sharma@example.in',
      passwordHash: studentHash,
      fullName: 'Aarav Sharma',
      phone: '+91 98765 43210',
      role: 'STUDENT',
      status: 'ACTIVE',
      emailVerified: true,
      lastLoginAt: new Date(),
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 45),
      studentProfile: {
        create: {
          state: 'Maharashtra',
          city: 'Pune',
          educationLevel: 'Class 12 (PCM)',
          preferredStream: 'Engineering',
          preferredCourse: 'B.Tech Computer Science',
          entranceExam: 'JEE Main',
          examScore: 98.4,
          examScoreType: 'PERCENTILE',
          category: 'General',
        },
      },
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'diya.patel@example.in' },
    update: {},
    create: {
      email: 'diya.patel@example.in',
      passwordHash: studentHash,
      fullName: 'Diya Patel',
      phone: '+91 91234 56789',
      role: 'STUDENT',
      status: 'ACTIVE',
      emailVerified: true,
      lastLoginAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15),
      studentProfile: {
        create: {
          state: 'Gujarat',
          city: 'Ahmedabad',
          educationLevel: 'Final Year Graduate',
          preferredStream: 'Management',
          preferredCourse: 'MBA',
          entranceExam: 'CAT',
          examScore: 95.8,
          examScoreType: 'PERCENTILE',
          category: 'General',
        },
      },
    },
  });

  // 3. Categories
  const categoryDefs = [
    { name: 'Engineering', slug: 'engineering', icon: 'Cpu', description: 'B.Tech, M.Tech, robotics, AI & core engineering institutes', displayOrder: 1 },
    { name: 'Management', slug: 'management', icon: 'Briefcase', description: 'MBA, PGDM, BBA & executive business schools', displayOrder: 2 },
    { name: 'Medical', slug: 'medical', icon: 'Stethoscope', description: 'MBBS, BDS, MD & allied health sciences', displayOrder: 3 },
    { name: 'Law', slug: 'law', icon: 'Scale', description: 'BA LLB, LLB, LLM & corporate law programmes', displayOrder: 4 },
    { name: 'Design', slug: 'design', icon: 'Palette', description: 'B.Des, M.Des, UX, industrial & fashion design', displayOrder: 5 },
    { name: 'Science', slug: 'science', icon: 'FlaskConical', description: 'B.Sc, M.Sc, data science, biotechnology & research', displayOrder: 6 },
    { name: 'Commerce', slug: 'commerce', icon: 'TrendingUp', description: 'B.Com, M.Com, accounting, finance & economics', displayOrder: 7 },
    { name: 'Arts and Humanities', slug: 'arts-and-humanities', icon: 'BookOpen', description: 'BA, MA, psychology, journalism & liberal arts', displayOrder: 8 },
  ];

  const categories = new Map<string, string>();
  for (const c of categoryDefs) {
    const row = await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
    categories.set(c.name, row.id);
  }

  // 4. Courses
  const courseDefs = [
    {
      name: 'B.Tech in Computer Science & Engineering',
      shortName: 'B.Tech CSE',
      slug: 'btech-computer-science',
      stream: 'Engineering',
      level: 'Undergraduate',
      duration: '4 Years',
      durationYears: 4,
      description: 'Core undergraduate engineering programme covering algorithms, operating systems, databases, software engineering, machine learning, and distributed systems.',
      eligibility: '10+2 with Physics, Chemistry, and Mathematics; qualifying score in national or state entrance examination (e.g., JEE Main, JEE Advanced, MHT CET).',
      admissionProcess: 'Entrance examination followed by centralised counselling (JoSAA, CSAB, State CET Cell) or institute-level merit rounds.',
      careerOpportunities: ['Software Engineer', 'Data Scientist', 'Cloud Architect', 'ML Engineer', 'Systems Engineer'],
      avgFeeMin: 120000,
      avgFeeMax: 350000,
      acceptedExams: ['JEE Main', 'JEE Advanced', 'MHT CET'],
      isPopular: true,
    },
    {
      name: 'B.Tech in Mechanical Engineering',
      shortName: 'B.Tech ME',
      slug: 'btech-mechanical',
      stream: 'Engineering',
      level: 'Undergraduate',
      duration: '4 Years',
      durationYears: 4,
      description: 'Foundational engineering discipline focused on thermodynamics, manufacturing, CAD/CAM, automotive design, robotics, and energy systems.',
      eligibility: '10+2 with PCM and minimum qualifying marks as notified by counselling authority.',
      admissionProcess: 'Through JEE Main, JEE Advanced, MHT CET, or institute entrance tests.',
      careerOpportunities: ['Mechanical Design Engineer', 'Automotive Engineer', 'Robotics Specialist', 'Operations Manager'],
      avgFeeMin: 100000,
      avgFeeMax: 280000,
      acceptedExams: ['JEE Main', 'JEE Advanced', 'MHT CET'],
      isPopular: false,
    },
    {
      name: 'Master of Technology in Artificial Intelligence',
      shortName: 'M.Tech AI',
      slug: 'mtech-artificial-intelligence',
      stream: 'Engineering',
      level: 'Postgraduate',
      duration: '2 Years',
      durationYears: 2,
      description: 'Research-intensive postgraduate programme covering deep learning, natural language processing, computer vision, and statistical inference.',
      eligibility: 'B.E./B.Tech or equivalent degree in CS/ECE/related branch with valid GATE score.',
      admissionProcess: 'GATE score shortlisting through COAP/CCMT followed by written test or interview where applicable.',
      careerOpportunities: ['AI Research Scientist', 'NLP Engineer', 'Applied ML Lead', 'PhD Researcher'],
      avgFeeMin: 50000,
      avgFeeMax: 220000,
      acceptedExams: ['GATE'],
      isPopular: true,
    },
    {
      name: 'Master of Business Administration (MBA)',
      shortName: 'MBA',
      slug: 'mba',
      stream: 'Management',
      level: 'Postgraduate',
      duration: '2 Years',
      durationYears: 2,
      description: 'Flagship management degree developing leadership across finance, marketing, strategy, operations, human resources, and business analytics.',
      eligibility: 'Bachelor degree in any discipline with minimum 50% aggregate (45% for reserved categories as per institute norms).',
      admissionProcess: 'CAT / XAT / GMAT score, followed by Written Ability Test (WAT), Group Discussion (GD), and Personal Interview (PI).',
      careerOpportunities: ['Management Consultant', 'Product Manager', 'Investment Banker', 'Brand Manager', 'Strategy Lead'],
      avgFeeMin: 400000,
      avgFeeMax: 1400000,
      acceptedExams: ['CAT'],
      isPopular: true,
    },
    {
      name: 'Bachelor of Business Administration (BBA)',
      shortName: 'BBA',
      slug: 'bba',
      stream: 'Management',
      level: 'Undergraduate',
      duration: '3 Years',
      durationYears: 3,
      description: 'Undergraduate degree covering fundamentals of business accounting, economics, marketing, entrepreneurship, and corporate communication.',
      eligibility: '10+2 in any stream from a recognised board.',
      admissionProcess: 'CUET UG, IPMAT, or university-specific entrance tests and merit lists.',
      careerOpportunities: ['Business Analyst', 'Marketing Associate', 'HR Executive', 'Entrepreneur'],
      avgFeeMin: 45000,
      avgFeeMax: 250000,
      acceptedExams: ['CUET'],
      isPopular: false,
    },
    {
      name: 'Bachelor of Medicine & Bachelor of Surgery (MBBS)',
      shortName: 'MBBS',
      slug: 'mbbs',
      stream: 'Medical',
      level: 'Undergraduate',
      duration: '5.5 Years',
      durationYears: 5.5,
      description: 'Primary professional medical degree comprising 4.5 years of academic & clinical training and 1 year of compulsory rotating internship.',
      eligibility: '10+2 with Physics, Chemistry, Biology/Biotechnology and English; qualifying NEET UG score.',
      admissionProcess: 'Centralised MCC (All India Quota) and State Counselling strictly based on NEET UG rank.',
      careerOpportunities: ['Medical Officer', 'Resident Doctor', 'Surgeon (post MD/MS)', 'Clinical Researcher'],
      avgFeeMin: 5000,
      avgFeeMax: 1800000,
      acceptedExams: ['NEET'],
      isPopular: true,
    },
    {
      name: 'B.A. LL.B. (Hons.) Integrated Law',
      shortName: 'BA LLB',
      slug: 'ba-llb-hons',
      stream: 'Law',
      level: 'Undergraduate',
      duration: '5 Years',
      durationYears: 5,
      description: 'Five-year integrated honours programme combining humanities with constitutional, criminal, corporate, international, and intellectual property law.',
      eligibility: '10+2 from a recognised board with minimum 45% aggregate (40% for SC/ST) as per Bar Council / NLU norms.',
      admissionProcess: 'CLAT UG counselling through the Consortium of National Law Universities or AILET.',
      careerOpportunities: ['Corporate Lawyer', 'Advocate / Litigator', 'Judicial Services', 'Legal Counsel', 'Policy Analyst'],
      avgFeeMin: 150000,
      avgFeeMax: 380000,
      acceptedExams: ['CLAT'],
      isPopular: true,
    },
    {
      name: 'Bachelor of Design (B.Des)',
      shortName: 'B.Des',
      slug: 'bdes',
      stream: 'Design',
      level: 'Undergraduate',
      duration: '4 Years',
      durationYears: 4,
      description: 'Studio-driven degree covering interaction design (UI/UX), product design, visual communication, animation, and industrial aesthetics.',
      eligibility: '10+2 in any discipline from a recognised board.',
      admissionProcess: 'UCEED, NID DAT, or institute creative aptitude test and portfolio review.',
      careerOpportunities: ['Product Designer', 'UX Researcher', 'Brand Identity Designer', 'Industrial Designer'],
      avgFeeMin: 180000,
      avgFeeMax: 420000,
      acceptedExams: ['CUET'],
      isPopular: true,
    },
    {
      name: 'B.Sc (Hons.) Data Science & Mathematics',
      shortName: 'B.Sc Data Science',
      slug: 'bsc-data-science',
      stream: 'Science',
      level: 'Undergraduate',
      duration: '3 Years',
      durationYears: 3,
      description: 'Rigorous undergraduate programme blending probability, linear algebra, statistical modelling, Python programming, and real-world analytics.',
      eligibility: '10+2 with Mathematics from a recognised board.',
      admissionProcess: 'CUET UG merit or university entrance evaluation.',
      careerOpportunities: ['Data Analyst', 'Statistician', 'Quantitative Analyst', 'BI Developer'],
      avgFeeMin: 20000,
      avgFeeMax: 160000,
      acceptedExams: ['CUET'],
      isPopular: false,
    },
    {
      name: 'B.Com (Hons.)',
      shortName: 'B.Com Hons',
      slug: 'bcom-hons',
      stream: 'Commerce',
      level: 'Undergraduate',
      duration: '3 Years',
      durationYears: 3,
      description: 'Comprehensive commerce curriculum covering financial accounting, corporate taxation, auditing, business law, and macroeconomics.',
      eligibility: '10+2 with Mathematics or Accountancy as required by university norms.',
      admissionProcess: 'CUET UG score and centralised university seat allocation (e.g., CSAS).',
      careerOpportunities: ['Chartered Accountant (with ICAI)', 'Financial Analyst', 'Tax Consultant', 'Auditor'],
      avgFeeMin: 15000,
      avgFeeMax: 120000,
      acceptedExams: ['CUET'],
      isPopular: false,
    },
    {
      name: 'B.A. (Hons.) Economics',
      shortName: 'BA Economics',
      slug: 'ba-economics',
      stream: 'Arts and Humanities',
      level: 'Undergraduate',
      duration: '3 Years',
      durationYears: 3,
      description: 'Quantitative humanities programme exploring microeconomics, macroeconomics, econometrics, public policy, and development studies.',
      eligibility: '10+2 with Mathematics recommended for honours economics programmes.',
      admissionProcess: 'CUET UG score followed by university counselling.',
      careerOpportunities: ['Economist', 'Policy Researcher', 'Financial Journalist', 'Civil Services'],
      avgFeeMin: 12000,
      avgFeeMax: 110000,
      acceptedExams: ['CUET'],
      isPopular: false,
    },
    {
      name: 'Master of Computer Applications (MCA)',
      shortName: 'MCA',
      slug: 'mca',
      stream: 'Engineering',
      level: 'Postgraduate',
      duration: '2 Years',
      durationYears: 2,
      description: 'Postgraduate computing programme focused on enterprise software development, cloud computing, cybersecurity, and database administration.',
      eligibility: 'BCA / B.Sc CS / Graduate with Mathematics at 10+2 or graduation level.',
      admissionProcess: 'NIMCET, CUET PG, or State CET counselling.',
      careerOpportunities: ['Full-Stack Developer', 'Cloud Engineer', 'Solutions Architect', 'QA Automation Lead'],
      avgFeeMin: 40000,
      avgFeeMax: 180000,
      acceptedExams: ['CUET', 'MHT CET'],
      isPopular: false,
    },
  ];

  const courses = new Map<string, string>();
  for (const c of courseDefs) {
    const row = await prisma.course.upsert({
      where: { slug: c.slug },
      update: { ...c, categoryId: categories.get(c.stream) ?? null },
      create: {
        ...c,
        categoryId: categories.get(c.stream) ?? null,
        dataStatus: 'SAMPLE',
        dataSource: SAMPLE_SRC,
        dataYear: 2025,
      },
    });
    courses.set(c.slug, row.id);
  }

  // 5. Examinations (all 8 required)
  const examDefs = [
    {
      name: 'JEE Main',
      shortName: 'JEE Main',
      slug: 'jee-main',
      conductingBody: 'National Testing Agency (NTA)',
      level: 'National',
      stream: 'Engineering',
      frequency: 'Twice a year (Jan & Apr)',
      mode: 'Computer Based Test (CBT)',
      overview: 'Joint Entrance Examination (Main) is India’s national-level entrance exam for admission to B.E./B.Tech, B.Arch, and B.Plan programmes across NITs, IIITs, CFTIs, and participating state institutes, and serves as the qualifying stage for JEE Advanced.',
      eligibility: 'Candidates who have passed Class 12 or equivalent in Physics, Chemistry, and Mathematics from a recognised board.',
      examPattern: 'Paper 1 (B.E./B.Tech): 75 MCQs/Numerical questions across Physics, Chemistry, and Mathematics. Total 300 marks, 3 hours duration. +4 for correct, -1 for incorrect.',
      syllabus: 'NCERT-aligned Class 11 & 12 Physics (Mechanics, Electromagnetism, Optics, Modern Physics), Chemistry (Physical, Organic, Inorganic), and Mathematics (Calculus, Algebra, Coordinate Geometry, Probability).',
      applicationProcess: 'Online registration on jeemain.nta.nic.in → Upload photo & signature → Pay fee → Download confirmation page.',
      resultsInfo: 'Results are published as NTA percentile scores and All India Ranks (AIR) after Session 2.',
      cutoffsInfo: 'Category-wise qualifying percentiles for JEE Advanced and JoSAA institute closing ranks vary each year based on seat matrix and applicant volume.',
      preparationTips: 'Master NCERT fundamentals first, solve previous 10-year papers under timed CBT conditions, and maintain an error notebook.',
      officialWebsite: 'https://jeemain.nta.nic.in',
      applicationFee: 'Refer official NTA brochure (varies by category/paper)',
      isPopular: true,
      dates: [
        { eventName: 'Session 1 Registration (Typical Window)', dateLabel: 'Nov – Dec', status: 'COMPLETED', displayOrder: 1 },
        { eventName: 'Session 1 Examination (Typical Window)', dateLabel: 'Late Jan', status: 'UPCOMING', displayOrder: 2 },
        { eventName: 'Session 2 Examination (Typical Window)', dateLabel: 'Early Apr', status: 'TENTATIVE', displayOrder: 3 },
      ],
    },
    {
      name: 'JEE Advanced',
      shortName: 'JEE Advanced',
      slug: 'jee-advanced',
      conductingBody: 'Rotating IIT (JAB)',
      level: 'National',
      stream: 'Engineering',
      frequency: 'Once a year',
      mode: 'Computer Based Test (CBT)',
      overview: 'JEE Advanced is the national entrance test for admission to undergraduate engineering, science, and architecture programmes across all Indian Institutes of Technology (IITs).',
      eligibility: 'Top 2,50,000 qualifying candidates from JEE Main (across categories) meeting age and attempt rules specified in the official Information Brochure.',
      examPattern: 'Two compulsory papers (Paper 1 & Paper 2), 3 hours each, covering Physics, Chemistry, and Mathematics with variable marking schemes.',
      syllabus: 'Advanced analytical topics in Physics, Chemistry, and Mathematics beyond standard board problems. Refer official syllabus PDF.',
      applicationProcess: 'Register on jeeadv.ac.in using JEE Main roll number → Upload certificates → Pay registration fee → Download admit card.',
      resultsInfo: 'All India Ranks and category-wise ranks published online followed by JoSAA choice filling.',
      cutoffsInfo: 'Requires meeting both subject-wise and aggregate minimum percentage thresholds for rank list inclusion.',
      preparationTips: 'Focus on conceptual depth, multi-concept problems, and full 6-hour exam stamina mocks.',
      officialWebsite: 'https://jeeadv.ac.in',
      applicationFee: 'Refer official IIT Information Brochure',
      isPopular: true,
      dates: [
        { eventName: 'Online Registration (Typical Window)', dateLabel: 'Late Apr – Early May', status: 'TENTATIVE', displayOrder: 1 },
        { eventName: 'JEE Advanced Exam Day (Typical Window)', dateLabel: 'May', status: 'TENTATIVE', displayOrder: 2 },
      ],
    },
    {
      name: 'MHT CET',
      shortName: 'MHT CET',
      slug: 'mht-cet',
      conductingBody: 'State Common Entrance Test Cell, Maharashtra',
      level: 'State',
      stream: 'Engineering',
      frequency: 'Once a year',
      mode: 'Computer Based Test (CBT)',
      overview: 'Maharashtra Health and Technical Common Entrance Test governs admissions to engineering, pharmacy, and agriculture undergraduate programmes across Maharashtra.',
      eligibility: '10+2 with PCM (or PCB for pharmacy) from a recognised board; state domicile norms govern CAP Home University / State seats.',
      examPattern: 'PCM group: Mathematics (100 marks), Physics (50 marks), Chemistry (50 marks). Total 200 marks, 3 hours, no negative marking.',
      syllabus: 'Maharashtra State Board HSC syllabus (approx. 20% Class 11 and 80% Class 12 weightage).',
      applicationProcess: 'Online form at cetcell.mahacet.org → Select PCM/PCB group → Upload documents → Appear for CAP counselling post results.',
      resultsInfo: 'Percentile scores released per shift with normalisation.',
      cutoffsInfo: 'CAP Round I–III closing percentiles published officially by CET Cell for each institute, branch, and quota.',
      preparationTips: 'Prioritise Maharashtra HSC textbooks, high speed problem solving, and zero-negative-marking strategy.',
      officialWebsite: 'https://cetcell.mahacet.org',
      applicationFee: 'Refer official CET Cell brochure',
      isPopular: true,
      dates: [
        { eventName: 'Application Window (Typical)', dateLabel: 'Jan – Feb', status: 'TENTATIVE', displayOrder: 1 },
        { eventName: 'PCM Group Exam (Typical)', dateLabel: 'Apr – May', status: 'TENTATIVE', displayOrder: 2 },
      ],
    },
    {
      name: 'NEET UG',
      shortName: 'NEET',
      slug: 'neet-ug',
      conductingBody: 'National Testing Agency (NTA)',
      level: 'National',
      stream: 'Medical',
      frequency: 'Once a year',
      mode: 'Pen & Paper (OMR)',
      overview: 'National Eligibility cum Entrance Test (Undergraduate) is the single national entrance examination for MBBS, BDS, AYUSH, and related medical admissions across India.',
      eligibility: '10+2 with Physics, Chemistry, Biology/Biotechnology, and English; minimum age 17 years by Dec 31 of admission year.',
      examPattern: '180 compulsory questions (Physics 45, Chemistry 45, Biology 90). Total 720 marks, +4/-1 marking.',
      syllabus: 'NCERT Class 11 & 12 Physics, Chemistry, Botany, and Zoology as notified by NMC.',
      applicationProcess: 'Register on neet.nta.nic.in → Submit documents → Choose exam cities → Pay fee.',
      resultsInfo: 'Scorecard with marks, percentile, AIR, and qualifying status followed by MCC & State counselling.',
      cutoffsInfo: '50th percentile for General/EWS and 40th percentile for OBC/SC/ST for qualifying; institute cutoffs are much higher.',
      preparationTips: 'Line-by-line mastery of NCERT Biology & Inorganic Chemistry, daily mock OMR practice.',
      officialWebsite: 'https://neet.nta.nic.in',
      applicationFee: 'Refer official NTA NEET bulletin',
      isPopular: true,
      dates: [
        { eventName: 'Application Window (Typical)', dateLabel: 'Feb – Mar', status: 'TENTATIVE', displayOrder: 1 },
        { eventName: 'NEET UG Exam Date (Typical)', dateLabel: 'First Sunday of May', status: 'TENTATIVE', displayOrder: 2 },
      ],
    },
    {
      name: 'CAT',
      shortName: 'CAT',
      slug: 'cat',
      conductingBody: 'Indian Institutes of Management (IIMs)',
      level: 'National',
      stream: 'Management',
      frequency: 'Once a year',
      mode: 'Computer Based Test (CBT)',
      overview: 'Common Admission Test is the premier management entrance exam for IIMs and top Indian business schools offering MBA/PGDM programmes.',
      eligibility: 'Bachelor degree with at least 50% marks or equivalent CGPA (45% for SC/ST/PwD). Final-year students may also apply.',
      examPattern: 'Three timed sections (40 min each, total 120 min): VARC, DILR, and Quantitative Ability.',
      syllabus: 'No fixed syllabus; tests Reading Comprehension, Logical Reasoning, Data Interpretation, Arithmetic, Algebra, Geometry, and Number Systems.',
      applicationProcess: 'Apply on iimcat.ac.in → Select IIM programmes & interview cities → Pay fee → Download admit card.',
      resultsInfo: 'Scaled scores and overall/sectional percentiles published online.',
      cutoffsInfo: 'IIM shortlists evaluate CAT sectional + overall percentiles alongside academics, work experience, and diversity.',
      preparationTips: 'Build daily reading habit, practice diverse DILR sets, and analyse every full-length mock deeply.',
      officialWebsite: 'https://iimcat.ac.in',
      applicationFee: 'Refer official CAT notification',
      isPopular: true,
      dates: [
        { eventName: 'Registration Window (Typical)', dateLabel: 'Aug – Sep', status: 'TENTATIVE', displayOrder: 1 },
        { eventName: 'CAT Exam Day (Typical)', dateLabel: 'Last Sunday of Nov', status: 'TENTATIVE', displayOrder: 2 },
      ],
    },
    {
      name: 'GATE',
      shortName: 'GATE',
      slug: 'gate',
      conductingBody: 'IISc & IITs (Rotating)',
      level: 'National',
      stream: 'Engineering',
      frequency: 'Once a year',
      mode: 'Computer Based Test (CBT)',
      overview: 'Graduate Aptitude Test in Engineering assesses comprehensive understanding in engineering, science, and architecture for M.Tech/PhD admissions and PSU recruitment.',
      eligibility: 'Undergraduate degree or currently in 3rd year or higher of a degree in Engineering/Technology/Science/Architecture/Arts/Commerce.',
      examPattern: '65 questions (General Aptitude 15 marks + Subject Paper 85 marks), Total 100 marks, 3 hours.',
      syllabus: 'Discipline-specific syllabus (CS, DA, ME, EE, ECE, CE, etc.) published by organising institute.',
      applicationProcess: 'Apply on GOAPS portal → Select up to two allowed test papers → Pay fee.',
      resultsInfo: 'Scorecard remains valid for 3 years from the date of result announcement.',
      cutoffsInfo: 'COAP (IITs) and CCMT (NITs) release round-wise GATE score cutoffs each admission cycle.',
      preparationTips: 'Focus on standard textbooks, previous 15-year GATE papers, and virtual calculator fluency.',
      officialWebsite: 'https://gate2026.iitg.ac.in',
      applicationFee: 'Refer official GATE brochure',
      isPopular: true,
      dates: [
        { eventName: 'Application Window (Typical)', dateLabel: 'Aug – Oct', status: 'TENTATIVE', displayOrder: 1 },
        { eventName: 'Examination Weekends (Typical)', dateLabel: 'Feb', status: 'TENTATIVE', displayOrder: 2 },
      ],
    },
    {
      name: 'CUET UG',
      shortName: 'CUET',
      slug: 'cuet-ug',
      conductingBody: 'National Testing Agency (NTA)',
      level: 'National',
      stream: 'Commerce',
      frequency: 'Once a year',
      mode: 'Computer Based Test (CBT) / Hybrid',
      overview: 'Common University Entrance Test provides a unified entrance pathway for undergraduate admissions to Central Universities (DU, BHU, JNU, etc.) and participating state/private universities.',
      eligibility: 'Passed Class 12 or appearing; subject mapping requirements depend on the target university and degree.',
      examPattern: 'Language test, domain-specific subjects (Class 12 NCERT), and optional General Test.',
      syllabus: 'Strictly aligned to Class 12 NCERT textbooks for domain subjects.',
      applicationProcess: 'Register on cuetug.ntaonline.in → Map target universities & subjects → Appear for exam → Apply on respective university counselling portals.',
      resultsInfo: 'Normalised subject scores and percentiles used by individual universities to prepare merit lists.',
      cutoffsInfo: 'Universities like DU release programme-wise simulated ranks and CSAS allocation cutoffs.',
      preparationTips: 'Check exact domain subject combinations required by your target colleges before registering.',
      officialWebsite: 'https://cuetug.ntaonline.in',
      applicationFee: 'Refer official NTA CUET bulletin',
      isPopular: true,
      dates: [
        { eventName: 'Registration Window (Typical)', dateLabel: 'Feb – Mar', status: 'TENTATIVE', displayOrder: 1 },
        { eventName: 'Exam Window (Typical)', dateLabel: 'May', status: 'TENTATIVE', displayOrder: 2 },
      ],
    },
    {
      name: 'CLAT',
      shortName: 'CLAT',
      slug: 'clat',
      conductingBody: 'Consortium of National Law Universities',
      level: 'National',
      stream: 'Law',
      frequency: 'Once a year',
      mode: 'Pen & Paper (Offline)',
      overview: 'Common Law Admission Test is the centralised entrance exam for undergraduate (5-year LLB) and postgraduate (LLM) law admissions across participating National Law Universities.',
      eligibility: '10+2 with at least 45% marks (40% for SC/ST/PwD) for UG; LL.B. degree for PG.',
      examPattern: '120 passage-based MCQs in 2 hours across English, Current Affairs/GK, Legal Reasoning, Logical Reasoning, and Quantitative Techniques.',
      syllabus: 'Comprehension and reasoning skills applied to contemporary legal, editorial, and factual passages.',
      applicationProcess: 'Apply on consortiumofnlus.ac.in → Rank NLU preferences → Appear offline → Participate in centralised counselling.',
      resultsInfo: 'Provisional & final answer keys followed by merit list and 5 counselling allotment rounds.',
      cutoffsInfo: 'NLU closing ranks published after each allotment round for General, OBC, SC, ST, EWS, and domicile quotas.',
      preparationTips: 'Read daily editorials, track major legal & national events, and master fast reading comprehension.',
      officialWebsite: 'https://consortiumofnlus.ac.in',
      applicationFee: 'Refer official Consortium notification',
      isPopular: true,
      dates: [
        { eventName: 'Registration Window (Typical)', dateLabel: 'Jul – Oct', status: 'TENTATIVE', displayOrder: 1 },
        { eventName: 'CLAT Exam Day (Typical)', dateLabel: 'First Sunday of Dec', status: 'TENTATIVE', displayOrder: 2 },
      ],
    },
  ];

  const exams = new Map<string, string>();
  for (const e of examDefs) {
    const { dates, ...examData } = e;
    const row = await prisma.examination.upsert({
      where: { slug: e.slug },
      update: { ...examData, categoryId: categories.get(e.stream) ?? null },
      create: {
        ...examData,
        categoryId: categories.get(e.stream) ?? null,
        dataStatus: 'SAMPLE',
        dataSource: EXAM_SRC,
        dataYear: 2025,
      },
    });
    exams.set(e.slug, row.id);

    const existingDates = await prisma.examDate.count({ where: { examinationId: row.id } });
    if (existingDates === 0) {
      await prisma.examDate.createMany({
        data: dates.map((d) => ({ ...d, examinationId: row.id })),
      });
    }
  }

  // 6. Colleges (14 diverse institutes across India & all 8 streams)
  const collegeDefs = [
    {
      name: 'Indian Institute of Technology Bombay',
      shortName: 'IIT Bombay',
      slug: 'iit-bombay',
      tagline: 'Premier public technical university in Mumbai',
      overview: 'Established in 1958 in Powai, Mumbai, IIT Bombay is widely recognised for undergraduate and postgraduate education and research across engineering, pure sciences, design, and management.',
      stream: 'Engineering',
      collegeType: 'INSTITUTE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1958,
      city: 'Mumbai',
      state: 'Maharashtra',
      address: 'Powai, Mumbai, Maharashtra 400076',
      websiteUrl: 'https://www.iitb.ac.in',
      accreditation: 'Institute of National Importance',
      approvedBy: 'UGC, AICTE',
      rankingNote: 'Sample listing — verify current NIRF rank on nirfindia.org',
      rating: 4.8,
      reviewCount: 3,
      minAnnualFee: 210000,
      maxAnnualFee: 240000,
      avgPackageLpa: 21.5,
      highestPackageLpa: 68.0,
      placementRate: 88.0,
      placementSummary: 'Illustrative sample placement overview. Verify official IIT Bombay Placement Report for exact branch-wise statistics and CTC definitions.',
      topRecruiters: ['Google', 'Microsoft', 'Texas Instruments', 'Qualcomm', 'Goldman Sachs', 'Tata Motors'],
      admissionSummary: 'B.Tech admissions are strictly through JEE Advanced followed by JoSAA counselling. M.Tech admissions use GATE via COAP.',
      eligibilitySummary: '10+2 PCM with qualifying rank in JEE Advanced and JoSAA eligibility criteria.',
      infrastructureNote: 'Large green residential campus featuring central library, supercomputing labs, lecture hall complex, and maker spaces.',
      hostelNote: 'On-campus hostels with mess facilities, reading rooms, and sports courts for undergraduate and postgraduate students.',
      campusLifeNote: 'Vibrant student clubs, cultural festival Mood Indigo, and technical festival Techfest.',
      campusAreaAcres: 545,
      studentStrength: 13000,
      heroImageUrl: CAMPUS_IMAGES[0],
      isFeatured: true,
      viewCount: 1840,
      courseSlugs: ['btech-computer-science', 'btech-mechanical', 'mtech-artificial-intelligence', 'bdes'],
    },
    {
      name: 'College of Engineering Pune Technological University',
      shortName: 'COEP Tech',
      slug: 'coep-tech-pune',
      tagline: 'Historic engineering university in the heart of Pune',
      overview: 'COEP Technological University is a public unitary university in Pune with deep legacy in mechanical, electrical, computer, and civil engineering education in Maharashtra.',
      stream: 'Engineering',
      collegeType: 'UNIVERSITY' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1854,
      city: 'Pune',
      state: 'Maharashtra',
      address: 'Wellesley Road, Shivajinagar, Pune 411005',
      websiteUrl: 'https://www.coeptech.ac.in',
      accreditation: 'NAAC A+, NBA',
      approvedBy: 'AICTE, UGC',
      rating: 4.5,
      reviewCount: 2,
      minAnnualFee: 115000,
      maxAnnualFee: 145000,
      avgPackageLpa: 11.2,
      highestPackageLpa: 38.0,
      placementRate: 84.0,
      placementSummary: 'Illustrative sample statistics. Confirm latest placement reports on COEP Tech official website.',
      topRecruiters: ['TCS Digital', 'Infosys', 'Bajaj Auto', 'Cummins', 'Mastercard', 'Deutsche Bank'],
      admissionSummary: 'Primary admission through Maharashtra CET Cell CAP rounds using MHT CET percentile; All India quota accepts JEE Main.',
      eligibilitySummary: '10+2 PCM with MHT CET / JEE Main score per CAP brochure.',
      infrastructureNote: 'Heritage academic blocks, modern CAD/CAM & robotics laboratories, and boat club on Mula river.',
      hostelNote: 'Separate boys and girls hostels located close to the main academic campus.',
      campusLifeNote: 'Active technical and cultural clubs including MindSpark and Impressions.',
      campusAreaAcres: 36,
      studentStrength: 5500,
      heroImageUrl: CAMPUS_IMAGES[1],
      isFeatured: true,
      viewCount: 1420,
      courseSlugs: ['btech-computer-science', 'btech-mechanical', 'mca'],
    },
    {
      name: 'National Institute of Technology Karnataka Surathkal',
      shortName: 'NITK Surathkal',
      slug: 'nitk-surathkal',
      tagline: 'Coastal NIT with strong research and placement culture',
      overview: 'NITK Surathkal is a premier public technical university located along the Arabian Sea near Mangaluru, known for strong core engineering, IT, and ocean engineering programmes.',
      stream: 'Engineering',
      collegeType: 'INSTITUTE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1960,
      city: 'Mangaluru',
      state: 'Karnataka',
      websiteUrl: 'https://www.nitk.ac.in',
      accreditation: 'Institute of National Importance',
      approvedBy: 'AICTE, UGC',
      rating: 4.6,
      reviewCount: 2,
      minAnnualFee: 145000,
      maxAnnualFee: 175000,
      avgPackageLpa: 14.8,
      highestPackageLpa: 48.0,
      placementRate: 87.0,
      placementSummary: 'Illustrative sample data — check official NITK placement cell report.',
      topRecruiters: ['Amazon', 'Microsoft', 'Oracle', 'Wells Fargo', 'L&T'],
      admissionSummary: 'B.Tech via JEE Main (JoSAA / CSAB); M.Tech via GATE (CCMT).',
      eligibilitySummary: '10+2 PCM meeting JoSAA criteria.',
      infrastructureNote: 'Well-equipped labs, central library, innovation centre, and private beach campus.',
      hostelNote: 'Extensive residential hostels with dining halls and high-speed LAN.',
      campusLifeNote: 'Host to Engineer (technical fest) and Incident (cultural fest).',
      campusAreaAcres: 295,
      studentStrength: 6800,
      heroImageUrl: CAMPUS_IMAGES[2],
      isFeatured: true,
      viewCount: 1180,
      courseSlugs: ['btech-computer-science', 'btech-mechanical', 'mtech-artificial-intelligence'],
    },
    {
      name: 'Birla Institute of Technology & Science Pilani',
      shortName: 'BITS Pilani',
      slug: 'bits-pilani',
      tagline: 'Leading private deemed university known for flexible academics',
      overview: 'BITS Pilani is an Institution of Eminence known for its zero-attendance academic flexibility, dual-degree options, Practice School industry internships, and vibrant startup alumni ecosystem.',
      stream: 'Engineering',
      collegeType: 'DEEMED' as const,
      ownership: 'PRIVATE' as const,
      establishedYear: 1964,
      city: 'Pilani',
      state: 'Rajasthan',
      websiteUrl: 'https://www.bits-pilani.ac.in',
      accreditation: 'NAAC A, Institution of Eminence',
      approvedBy: 'UGC',
      rating: 4.7,
      reviewCount: 2,
      minAnnualFee: 520000,
      maxAnnualFee: 580000,
      avgPackageLpa: 18.4,
      highestPackageLpa: 54.0,
      placementRate: 89.0,
      placementSummary: 'Illustrative sample statistics. Verify directly on BITS Pilani website.',
      topRecruiters: ['Google', 'Atlassian', 'Nvidia', 'Sprinklr', 'Bain & Co'],
      admissionSummary: 'Admissions solely through BITSAT online entrance examination (merit-based, no reservation quota).',
      eligibilitySummary: '10+2 PCM with minimum 75% aggregate in PCM subjects.',
      infrastructureNote: 'Modern auditorium, clock tower academic complex, robotics labs, and incubator.',
      hostelNote: 'Fully residential campus with single/shared hostel rooms (Bhawans).',
      campusLifeNote: 'Hosts OASIS, APOGEE, and BOSM annual festivals.',
      campusAreaAcres: 328,
      studentStrength: 5200,
      heroImageUrl: CAMPUS_IMAGES[3],
      isFeatured: true,
      viewCount: 1320,
      courseSlugs: ['btech-computer-science', 'btech-mechanical', 'bsc-data-science'],
    },
    {
      name: 'Veermata Jijabai Technological Institute',
      shortName: 'VJTI Mumbai',
      slug: 'vjti-mumbai',
      tagline: 'Autonomous engineering & technology institute in Matunga, Mumbai',
      overview: 'Founded in 1887, VJTI is one of India’s oldest autonomous engineering colleges, attracting top MHT CET rankers from across Maharashtra.',
      stream: 'Engineering',
      collegeType: 'AUTONOMOUS' as const,
      ownership: 'PUBLIC_PRIVATE' as const,
      establishedYear: 1887,
      city: 'Mumbai',
      state: 'Maharashtra',
      websiteUrl: 'https://vjti.ac.in',
      accreditation: 'NBA Accredited, Government Aided Autonomous',
      approvedBy: 'AICTE',
      rating: 4.4,
      reviewCount: 1,
      minAnnualFee: 85000,
      maxAnnualFee: 95000,
      avgPackageLpa: 10.6,
      highestPackageLpa: 36.0,
      placementRate: 85.0,
      placementSummary: 'Illustrative sample statistics. Confirm latest TPO report on vjti.ac.in.',
      topRecruiters: ['Morgan Stanley', 'JPMorgan Chase', 'Samsung R&D', 'Siemens', 'Deloitte'],
      admissionSummary: 'Through MHT CET CAP counselling (Maharashtra State candidates).',
      eligibilitySummary: '10+2 PCM with valid MHT CET percentile.',
      infrastructureNote: 'Central city campus in Matunga with engineering labs and seminar halls.',
      hostelNote: 'Limited on-campus hostel accommodation allocated by merit and distance.',
      campusLifeNote: 'Renowned annual fests Technovanza and Pratibimb.',
      campusAreaAcres: 16,
      studentStrength: 4000,
      heroImageUrl: CAMPUS_IMAGES[4],
      isFeatured: false,
      viewCount: 980,
      courseSlugs: ['btech-computer-science', 'btech-mechanical', 'mca'],
    },
    {
      name: 'Indian Institute of Management Ahmedabad',
      shortName: 'IIM Ahmedabad',
      slug: 'iim-ahmedabad',
      tagline: 'Flagship case-method management institute in Gujarat',
      overview: 'Established in 1961, IIM Ahmedabad is celebrated for its rigorous case-study pedagogy, global faculty, policy research, and executive education programmes.',
      stream: 'Management',
      collegeType: 'INSTITUTE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1961,
      city: 'Ahmedabad',
      state: 'Gujarat',
      websiteUrl: 'https://www.iima.ac.in',
      accreditation: 'EQUIS, Institute of National Importance',
      approvedBy: 'IIM Act',
      rating: 4.9,
      reviewCount: 2,
      minAnnualFee: 1200000,
      maxAnnualFee: 1325000,
      avgPackageLpa: 32.0,
      highestPackageLpa: 72.0,
      placementRate: 100.0,
      placementSummary: 'Illustrative sample figures. Refer IIMA audited IPRS placement reports for verified data.',
      topRecruiters: ['McKinsey', 'BCG', 'Bain & Co', 'Goldman Sachs', 'Amazon', 'HUL'],
      admissionSummary: 'CAT percentile, academic profile, diversity factors, followed by AWT and Personal Interview.',
      eligibilitySummary: 'Recognised Bachelor degree with minimum 50% marks (45% for reserved categories).',
      infrastructureNote: 'Iconic Louis Kahn brick campus, Vikram Sarabhai Library, modern classrooms.',
      hostelNote: 'Single-occupancy dormitories on the old and new campuses.',
      campusLifeNote: 'Student-led clubs, Chaos cultural fest, Red Brick Summit.',
      campusAreaAcres: 102,
      studentStrength: 1200,
      heroImageUrl: CAMPUS_IMAGES[5],
      isFeatured: true,
      viewCount: 1650,
      courseSlugs: ['mba'],
    },
    {
      name: 'Indian Institute of Management Bangalore',
      shortName: 'IIM Bangalore',
      slug: 'iim-bangalore',
      tagline: 'Management school integrated with Bengaluru’s tech ecosystem',
      overview: 'IIM Bangalore offers flagship MBA, executive, and doctoral programmes strengthened by deep links to Bengaluru’s innovation, technology, and venture capital ecosystem.',
      stream: 'Management',
      collegeType: 'INSTITUTE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1973,
      city: 'Bengaluru',
      state: 'Karnataka',
      websiteUrl: 'https://www.iimb.ac.in',
      accreditation: 'EQUIS, Institute of National Importance',
      approvedBy: 'IIM Act',
      rating: 4.8,
      reviewCount: 1,
      minAnnualFee: 1180000,
      maxAnnualFee: 1290000,
      avgPackageLpa: 30.8,
      highestPackageLpa: 65.0,
      placementRate: 99.0,
      placementSummary: 'Illustrative sample data — refer official IIMB placement reports.',
      topRecruiters: ['BCG', 'Bain & Co', 'Accenture Strategy', 'Flipkart', 'Microsoft'],
      admissionSummary: 'CAT exam shortlisting + Written Ability Test + Personal Interview.',
      eligibilitySummary: 'Bachelor degree with required aggregate percentage.',
      infrastructureNote: 'Lush stone-architecture campus, NSRCEL startup hub, digital library.',
      hostelNote: 'Well-maintained residential hostel blocks with sports complex.',
      campusLifeNote: 'Known for Unmaad cultural fest and Vista business summit.',
      campusAreaAcres: 100,
      studentStrength: 1300,
      heroImageUrl: CAMPUS_IMAGES[6],
      isFeatured: false,
      viewCount: 1210,
      courseSlugs: ['mba'],
    },
    {
      name: 'All India Institute of Medical Sciences New Delhi',
      shortName: 'AIIMS Delhi',
      slug: 'aiims-delhi',
      tagline: 'India’s premier public medical research & teaching hospital',
      overview: 'AIIMS New Delhi is a globally respected public medical university and tertiary care hospital known for affordable world-class MBBS, MD/MS, and clinical research training.',
      stream: 'Medical',
      collegeType: 'INSTITUTE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1956,
      city: 'New Delhi',
      state: 'Delhi',
      websiteUrl: 'https://www.aiims.edu',
      accreditation: 'Institute of National Importance',
      approvedBy: 'NMC',
      rating: 4.9,
      reviewCount: 2,
      minAnnualFee: 5800,
      maxAnnualFee: 10000,
      avgPackageLpa: null,
      highestPackageLpa: null,
      placementRate: null,
      placementSummary: 'Medical graduates complete compulsory internship and typically pursue MD/MS residency or clinical practice.',
      topRecruiters: ['Academic Hospitals', 'ICMR Research', 'Public Health Systems'],
      admissionSummary: 'Strictly via NEET UG rank through MCC All India Counselling.',
      eligibilitySummary: '10+2 with PCB & English; minimum 60% aggregate (50% SC/ST) as per official prospectus.',
      infrastructureNote: 'High-volume teaching hospital, clinical simulation labs, BB Dikshit Library.',
      hostelNote: 'Subsidised residential hostels for MBBS and postgraduate doctors.',
      campusLifeNote: 'Hosts PULSE, one of South Asia’s largest medical college festivals.',
      campusAreaAcres: 115,
      studentStrength: 2800,
      heroImageUrl: CAMPUS_IMAGES[7],
      isFeatured: true,
      viewCount: 1590,
      courseSlugs: ['mbbs'],
    },
    {
      name: 'Grant Government Medical College & Sir J.J. Hospital',
      shortName: 'GMC Mumbai',
      slug: 'gmc-mumbai',
      tagline: 'Historic government medical college attached to Sir J.J. Hospital',
      overview: 'Founded in 1845, Grant Government Medical College offers unmatched clinical exposure through its affiliated Sir J.J. Group of Hospitals in South Mumbai.',
      stream: 'Medical',
      collegeType: 'COLLEGE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1845,
      city: 'Mumbai',
      state: 'Maharashtra',
      websiteUrl: 'https://ggmcjjh.com',
      accreditation: 'NMC Recognised',
      approvedBy: 'NMC, MUHS',
      rating: 4.6,
      reviewCount: 1,
      minAnnualFee: 125000,
      maxAnnualFee: 145000,
      avgPackageLpa: null,
      highestPackageLpa: null,
      placementRate: null,
      placementSummary: 'Graduates progress to NEET PG residency, hospital practice, or medical research.',
      topRecruiters: ['Public Hospitals', 'Private Hospital Networks'],
      admissionSummary: 'NEET UG rank through MCC (15% AIQ) and Maharashtra CET Cell (85% State Quota).',
      eligibilitySummary: '10+2 PCB with NEET UG qualifying score.',
      infrastructureNote: 'Heritage medical blocks, anatomy museum, multi-specialty hospital wards.',
      hostelNote: 'Separate hostels near the hospital campus.',
      campusLifeNote: 'Active sports, literary, and medical research societies.',
      campusAreaAcres: 44,
      studentStrength: 2100,
      heroImageUrl: CAMPUS_IMAGES[0],
      isFeatured: false,
      viewCount: 890,
      courseSlugs: ['mbbs'],
    },
    {
      name: 'National Law School of India University',
      shortName: 'NLSIU Bengaluru',
      slug: 'nlsiu-bengaluru',
      tagline: 'First National Law University established in India',
      overview: 'NLSIU Bengaluru is renowned for its rigorous legal pedagogy, moot court excellence, constitutional scholarship, and strong placements across law firms, litigation, and public policy.',
      stream: 'Law',
      collegeType: 'UNIVERSITY' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1986,
      city: 'Bengaluru',
      state: 'Karnataka',
      websiteUrl: 'https://www.nls.ac.in',
      accreditation: 'BCI Approved, UGC Recognised',
      approvedBy: 'Bar Council of India',
      rating: 4.8,
      reviewCount: 1,
      minAnnualFee: 320000,
      maxAnnualFee: 380000,
      avgPackageLpa: 15.5,
      highestPackageLpa: 28.0,
      placementRate: 92.0,
      placementSummary: 'Illustrative sample data — confirm official NLSIU career services report.',
      topRecruiters: ['Cyril Amarchand Mangaldas', 'Shardul Amarchand', 'Khaitan & Co', 'AZB & Partners'],
      admissionSummary: 'Admission strictly through CLAT UG/PG score via Consortium counselling.',
      eligibilitySummary: '10+2 with required percentage; CLAT UG rank.',
      infrastructureNote: 'Modern academic block, Shri Narayan Rao Melgiri Memorial Law Library, moot court hall.',
      hostelNote: 'Residential campus housing UG and PG law scholars.',
      campusLifeNote: 'Active moot court, debating, legal aid, and policy societies.',
      campusAreaAcres: 23,
      studentStrength: 1400,
      heroImageUrl: CAMPUS_IMAGES[1],
      isFeatured: false,
      viewCount: 1020,
      courseSlugs: ['ba-llb-hons'],
    },
    {
      name: 'Symbiosis Law School Pune',
      shortName: 'SLS Pune',
      slug: 'sls-pune',
      tagline: 'Established private law school under Symbiosis International',
      overview: 'SLS Pune combines legal fundamentals with international exchange opportunities, corporate law clinics, and practical litigation training in Pune.',
      stream: 'Law',
      collegeType: 'DEEMED' as const,
      ownership: 'PRIVATE' as const,
      establishedYear: 1977,
      city: 'Pune',
      state: 'Maharashtra',
      websiteUrl: 'https://www.symlaw.ac.in',
      accreditation: 'NAAC A++, BCI Approved',
      approvedBy: 'UGC, BCI',
      rating: 4.3,
      reviewCount: 1,
      minAnnualFee: 360000,
      maxAnnualFee: 410000,
      avgPackageLpa: 9.8,
      highestPackageLpa: 21.0,
      placementRate: 81.0,
      placementSummary: 'Illustrative sample figures — check official SLS Pune brochure.',
      topRecruiters: ['Trilegal', 'JSA', 'Luthra & Luthra', 'EY Legal'],
      admissionSummary: 'SLAT entrance test followed by personal interaction.',
      eligibilitySummary: '10+2 with minimum 45% aggregate (40% SC/ST).',
      infrastructureNote: 'Modern Viman Nagar campus with e-library, moot courtrooms, and seminar suites.',
      hostelNote: 'On-campus and partner hostel facilities available.',
      campusLifeNote: 'Annual Symbhav festival, legal aid centre, international moot teams.',
      campusAreaAcres: 12,
      studentStrength: 2200,
      heroImageUrl: CAMPUS_IMAGES[2],
      isFeatured: false,
      viewCount: 740,
      courseSlugs: ['ba-llb-hons'],
    },
    {
      name: 'National Institute of Design Ahmedabad',
      shortName: 'NID Ahmedabad',
      slug: 'nid-ahmedabad',
      tagline: 'India’s flagship institute for industrial & communication design',
      overview: 'Established in 1961, NID Ahmedabad is an internationally acclaimed design institution offering studio-led education in product, communication, textile, and interaction design.',
      stream: 'Design',
      collegeType: 'INSTITUTE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1961,
      city: 'Ahmedabad',
      state: 'Gujarat',
      websiteUrl: 'https://www.nid.edu',
      accreditation: 'Institute of National Importance',
      approvedBy: 'Ministry of Commerce & Industry',
      rating: 4.7,
      reviewCount: 1,
      minAnnualFee: 310000,
      maxAnnualFee: 350000,
      avgPackageLpa: 12.2,
      highestPackageLpa: 26.0,
      placementRate: 86.0,
      placementSummary: 'Illustrative sample statistics — refer official NID placement cell.',
      topRecruiters: ['Adobe', 'Microsoft Design', 'Flipkart', 'Titan', 'Godrej'],
      admissionSummary: 'NID Design Aptitude Test (DAT Prelims & Mains studio test).',
      eligibilitySummary: '10+2 in any stream for B.Des; valid degree for M.Des.',
      infrastructureNote: 'Prototyping workshops, ceramic/wood/metal studios, design library.',
      hostelNote: 'Residential campus hostels along the Sabarmati riverfront.',
      campusLifeNote: 'Highly collaborative studio culture, film club, design exhibitions.',
      campusAreaAcres: 20,
      studentStrength: 900,
      heroImageUrl: CAMPUS_IMAGES[3],
      isFeatured: false,
      viewCount: 680,
      courseSlugs: ['bdes'],
    },
    {
      name: 'Shri Ram College of Commerce',
      shortName: 'SRCC Delhi',
      slug: 'srcc-delhi',
      tagline: 'Premier commerce and economics college, University of Delhi',
      overview: 'SRCC is widely regarded among India’s most sought-after undergraduate institutions for B.Com (Hons.) and B.A. (Hons.) Economics under the University of Delhi.',
      stream: 'Commerce',
      collegeType: 'COLLEGE' as const,
      ownership: 'GOVERNMENT' as const,
      establishedYear: 1926,
      city: 'New Delhi',
      state: 'Delhi',
      websiteUrl: 'https://www.srcc.edu',
      accreditation: 'NAAC A+',
      approvedBy: 'UGC',
      rating: 4.8,
      reviewCount: 1,
      minAnnualFee: 30000,
      maxAnnualFee: 38000,
      avgPackageLpa: 10.5,
      highestPackageLpa: 28.0,
      placementRate: 84.0,
      placementSummary: 'Illustrative sample statistics — verify on srcc.edu placement cell page.',
      topRecruiters: ['McKinsey', 'BCG', 'Deloitte', 'KPMG', 'EY', 'Deutsche Bank'],
      admissionSummary: 'Through CUET UG score and University of Delhi CSAS allocation portal.',
      eligibilitySummary: '10+2 with Mathematics/Accountancy as mapped for CUET UG.',
      infrastructureNote: 'North Campus building with modern library, auditorium, sports complex.',
      hostelNote: 'Separate boys and girls hostel seats allotted on merit.',
      campusLifeNote: 'Crossroads festival, Debating Society, Economics Society, Enactus.',
      campusAreaAcres: 16,
      studentStrength: 2700,
      heroImageUrl: CAMPUS_IMAGES[4],
      isFeatured: false,
      viewCount: 1120,
      courseSlugs: ['bcom-hons', 'ba-economics', 'bba'],
    },
    {
      name: 'St. Stephen’s College',
      shortName: 'St. Stephen’s',
      slug: 'st-stephens-delhi',
      tagline: 'Renowned liberal arts and sciences college in Delhi',
      overview: 'Established in 1881, St. Stephen’s College is a historic constituent college of the University of Delhi celebrated for humanities, economics, mathematics, and pure sciences.',
      stream: 'Arts and Humanities',
      collegeType: 'COLLEGE' as const,
      ownership: 'PUBLIC_PRIVATE' as const,
      establishedYear: 1881,
      city: 'New Delhi',
      state: 'Delhi',
      websiteUrl: 'https://www.ststephens.edu',
      accreditation: 'UGC Recognised',
      approvedBy: 'UGC',
      rating: 4.7,
      reviewCount: 1,
      minAnnualFee: 40000,
      maxAnnualFee: 50000,
      avgPackageLpa: 8.6,
      highestPackageLpa: 22.0,
      placementRate: 78.0,
      placementSummary: 'Illustrative sample figures; many graduates pursue higher studies at global universities.',
      topRecruiters: ['BCG', 'Brain & Co', 'Goldman Sachs', 'Nomura', 'Teach For India'],
      admissionSummary: 'CUET UG score and University of Delhi admissions process.',
      eligibilitySummary: '10+2 from a recognised board with required subject combination.',
      infrastructureNote: 'Iconic red-brick North Campus heritage buildings, library, and science laboratories.',
      hostelNote: 'On-campus residence halls for selected undergraduate students.',
      campusLifeNote: 'Historic societies including Shakespeare Society and Planning Forum.',
      campusAreaAcres: 15,
      studentStrength: 1500,
      heroImageUrl: CAMPUS_IMAGES[5],
      isFeatured: false,
      viewCount: 820,
      courseSlugs: ['ba-economics', 'bsc-data-science'],
    },
  ];

  const colleges = new Map<string, string>();
  for (let i = 0; i < collegeDefs.length; i++) {
    const def = collegeDefs[i];
    const { courseSlugs, ...collegeData } = def;
    const row = await prisma.college.upsert({
      where: { slug: def.slug },
      update: { ...collegeData, categoryId: categories.get(def.stream) ?? null },
      create: {
        ...collegeData,
        categoryId: categories.get(def.stream) ?? null,
        dataStatus: 'SAMPLE',
        dataSource: SAMPLE_SRC,
        dataYear: 2025,
      },
    });
    colleges.set(def.slug, row.id);

    // Seed images
    const imgCount = await prisma.collegeImage.count({ where: { collegeId: row.id } });
    if (imgCount === 0) {
      await prisma.collegeImage.createMany({
        data: [
          { collegeId: row.id, url: def.heroImageUrl, caption: 'Main Academic Campus', isPrimary: true, displayOrder: 1 },
          { collegeId: row.id, url: CAMPUS_IMAGES[(i + 2) % CAMPUS_IMAGES.length], caption: 'Central Library & Study Commons', isPrimary: false, displayOrder: 2 },
          { collegeId: row.id, url: CAMPUS_IMAGES[(i + 4) % CAMPUS_IMAGES.length], caption: 'Student Life & Auditorium', isPrimary: false, displayOrder: 3 },
        ],
      });
    }

    // Seed facilities
    const facCount = await prisma.collegeFacility.count({ where: { collegeId: row.id } });
    if (facCount === 0) {
      await prisma.collegeFacility.createMany({
        data: [
          { collegeId: row.id, name: 'Central Digital Library', category: 'ACADEMIC', description: 'Books, journals, IEEE/ACM access, quiet reading halls' },
          { collegeId: row.id, name: 'Campus-wide Wi-Fi & Labs', category: 'INFRASTRUCTURE', description: 'High-speed fibre connectivity and modern lab infrastructure' },
          { collegeId: row.id, name: 'Residential Hostels', category: 'HOSTEL', description: 'Furnished rooms, dining mess, common recreation rooms' },
          { collegeId: row.id, name: 'Sports Complex & Gym', category: 'SPORTS', description: 'Indoor badminton, gym, football/cricket grounds' },
          { collegeId: row.id, name: 'Student Health Centre', category: 'MEDICAL', description: 'Primary medical consultation and emergency support' },
          { collegeId: row.id, name: 'Clubs & Cultural Spaces', category: 'CAMPUS_LIFE', description: 'Active technical, literary, music, and entrepreneurship societies' },
        ],
      });
    }

    // Seed college_courses
    for (const cSlug of courseSlugs) {
      const courseId = courses.get(cSlug);
      if (!courseId) continue;
      const existing = await prisma.collegeCourse.findFirst({
        where: { collegeId: row.id, courseId },
      });
      if (!existing) {
        await prisma.collegeCourse.create({
          data: {
            collegeId: row.id,
            courseId,
            specialization: '',
            annualFee: def.minAnnualFee,
            totalFee: def.minAnnualFee ? def.minAnnualFee * (cSlug === 'mba' ? 2 : cSlug === 'mbbs' ? 5 : 4) : null,
            seats: cSlug === 'mba' ? 380 : cSlug === 'mbbs' ? 125 : 120,
            acceptedExamText:
              def.slug === 'iit-bombay'
                ? 'JEE Advanced'
                : def.slug === 'coep-tech-pune' || def.slug === 'vjti-mumbai'
                ? 'MHT CET / JEE Main'
                : def.slug === 'bits-pilani'
                ? 'BITSAT'
                : def.stream === 'Management'
                ? 'CAT'
                : def.stream === 'Medical'
                ? 'NEET UG'
                : def.stream === 'Law'
                ? 'CLAT'
                : 'CUET UG',
            isFeatured: true,
            dataStatus: 'SAMPLE',
            dataSource: SAMPLE_SRC,
            dataYear: 2025,
          },
        });
      }
    }
  }

  // 7. Illustrative Exam Cutoffs (so College Predictor works cleanly right away!)
  const existingCutoffs = await prisma.examCutoff.count();
  if (existingCutoffs === 0) {
    const cutoffRows = [
      // JEE Main (RANK)
      { exam: 'jee-main', college: 'nitk-surathkal', course: 'btech-computer-science', year: 2024, round: 'Round 5', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 450, closingValue: 1800, specialization: 'CSE' },
      { exam: 'jee-main', college: 'nitk-surathkal', course: 'btech-computer-science', year: 2024, round: 'Round 5', category: 'OBC-NCL', quota: 'All India', metricType: 'RANK', openingValue: 150, closingValue: 750, specialization: 'CSE' },
      { exam: 'jee-main', college: 'nitk-surathkal', course: 'btech-mechanical', year: 2024, round: 'Round 5', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 9000, closingValue: 16500, specialization: 'Mechanical' },
      { exam: 'jee-main', college: 'nitk-surathkal', course: 'btech-mechanical', year: 2024, round: 'Round 5', category: 'OBC-NCL', quota: 'All India', metricType: 'RANK', openingValue: 3200, closingValue: 6200, specialization: 'Mechanical' },
      { exam: 'jee-main', college: 'coep-tech-pune', course: 'btech-computer-science', year: 2024, round: 'Round 2', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 4500, closingValue: 9800, specialization: 'CSE' },
      { exam: 'jee-main', college: 'coep-tech-pune', course: 'btech-mechanical', year: 2024, round: 'Round 2', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 18000, closingValue: 34000, specialization: 'Mechanical' },
      { exam: 'jee-main', college: 'vjti-mumbai', course: 'btech-computer-science', year: 2024, round: 'Round 2', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 5200, closingValue: 12000, specialization: 'IT / CSE' },
      // JEE Advanced (RANK)
      { exam: 'jee-advanced', college: 'iit-bombay', course: 'btech-computer-science', year: 2024, round: 'Round 5', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 1, closingValue: 70, specialization: 'CSE' },
      { exam: 'jee-advanced', college: 'iit-bombay', course: 'btech-mechanical', year: 2024, round: 'Round 5', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 850, closingValue: 1750, specialization: 'Mechanical' },
      { exam: 'jee-advanced', college: 'iit-bombay', course: 'btech-mechanical', year: 2024, round: 'Round 5', category: 'OBC-NCL', quota: 'All India', metricType: 'RANK', openingValue: 400, closingValue: 850, specialization: 'Mechanical' },
      { exam: 'jee-advanced', college: 'iit-bombay', course: 'btech-mechanical', year: 2024, round: 'Round 5', category: 'SC', quota: 'All India', metricType: 'RANK', openingValue: 180, closingValue: 480, specialization: 'Mechanical' },
      // MHT CET (PERCENTILE)
      { exam: 'mht-cet', college: 'coep-tech-pune', course: 'btech-computer-science', year: 2024, round: 'CAP Round 1', category: 'General', quota: 'Home State', metricType: 'PERCENTILE', openingValue: 99.85, closingValue: 99.55, specialization: 'CSE' },
      { exam: 'mht-cet', college: 'coep-tech-pune', course: 'btech-mechanical', year: 2024, round: 'CAP Round 1', category: 'General', quota: 'Home State', metricType: 'PERCENTILE', openingValue: 98.9, closingValue: 97.6, specialization: 'Mechanical' },
      { exam: 'mht-cet', college: 'coep-tech-pune', course: 'btech-mechanical', year: 2024, round: 'CAP Round 2', category: 'OBC-NCL', quota: 'Home State', metricType: 'PERCENTILE', openingValue: 98.2, closingValue: 96.4, specialization: 'Mechanical' },
      { exam: 'mht-cet', college: 'vjti-mumbai', course: 'btech-computer-science', year: 2024, round: 'CAP Round 1', category: 'General', quota: 'Home State', metricType: 'PERCENTILE', openingValue: 99.9, closingValue: 99.45, specialization: 'CSE' },
      { exam: 'mht-cet', college: 'vjti-mumbai', course: 'btech-mechanical', year: 2024, round: 'CAP Round 1', category: 'General', quota: 'Home State', metricType: 'PERCENTILE', openingValue: 98.5, closingValue: 96.9, specialization: 'Mechanical' },
      // NEET UG (SCORE out of 720)
      { exam: 'neet-ug', college: 'aiims-delhi', course: 'mbbs', year: 2024, round: 'Round 1', category: 'General', quota: 'All India', metricType: 'SCORE', openingValue: 720, closingValue: 705, specialization: 'MBBS' },
      { exam: 'neet-ug', college: 'aiims-delhi', course: 'mbbs', year: 2024, round: 'Round 1', category: 'OBC-NCL', quota: 'All India', metricType: 'SCORE', openingValue: 710, closingValue: 695, specialization: 'MBBS' },
      { exam: 'neet-ug', college: 'gmc-mumbai', course: 'mbbs', year: 2024, round: 'Round 2', category: 'General', quota: 'All India', metricType: 'SCORE', openingValue: 695, closingValue: 668, specialization: 'MBBS' },
      { exam: 'neet-ug', college: 'gmc-mumbai', course: 'mbbs', year: 2024, round: 'Round 2', category: 'General', quota: 'Home State', metricType: 'SCORE', openingValue: 685, closingValue: 645, specialization: 'MBBS' },
      // CAT (PERCENTILE)
      { exam: 'cat', college: 'iim-ahmedabad', course: 'mba', year: 2024, round: 'Shortlist', category: 'General', quota: 'All India', metricType: 'PERCENTILE', openingValue: 99.9, closingValue: 99.0, specialization: 'PGP / MBA' },
      { exam: 'cat', college: 'iim-ahmedabad', course: 'mba', year: 2024, round: 'Shortlist', category: 'OBC-NCL', quota: 'All India', metricType: 'PERCENTILE', openingValue: 98.5, closingValue: 94.0, specialization: 'PGP / MBA' },
      { exam: 'cat', college: 'iim-bangalore', course: 'mba', year: 2024, round: 'Shortlist', category: 'General', quota: 'All India', metricType: 'PERCENTILE', openingValue: 99.8, closingValue: 98.6, specialization: 'PGP / MBA' },
      { exam: 'cat', college: 'iim-bangalore', course: 'mba', year: 2024, round: 'Shortlist', category: 'EWS', quota: 'All India', metricType: 'PERCENTILE', openingValue: 97.5, closingValue: 92.0, specialization: 'PGP / MBA' },
      // GATE (SCORE out of 1000)
      { exam: 'gate', college: 'iit-bombay', course: 'mtech-artificial-intelligence', year: 2024, round: 'COAP Round 3', category: 'General', quota: 'All India', metricType: 'SCORE', openingValue: 910, closingValue: 785, specialization: 'AI / CS' },
      { exam: 'gate', college: 'nitk-surathkal', course: 'mtech-artificial-intelligence', year: 2024, round: 'CCMT Round 2', category: 'General', quota: 'All India', metricType: 'SCORE', openingValue: 810, closingValue: 685, specialization: 'CS / AI' },
      // CUET UG (PERCENTILE)
      { exam: 'cuet-ug', college: 'srcc-delhi', course: 'bcom-hons', year: 2024, round: 'Round 1', category: 'General', quota: 'All India', metricType: 'PERCENTILE', openingValue: 99.9, closingValue: 99.1, specialization: 'B.Com (Hons)' },
      { exam: 'cuet-ug', college: 'st-stephens-delhi', course: 'ba-economics', year: 2024, round: 'Round 1', category: 'General', quota: 'All India', metricType: 'PERCENTILE', openingValue: 99.6, closingValue: 98.2, specialization: 'BA Economics' },
      // CLAT (RANK)
      { exam: 'clat', college: 'nlsiu-bengaluru', course: 'ba-llb-hons', year: 2024, round: 'Round 1', category: 'General', quota: 'All India', metricType: 'RANK', openingValue: 1, closingValue: 115, specialization: 'BA LLB' },
      { exam: 'clat', college: 'nlsiu-bengaluru', course: 'ba-llb-hons', year: 2024, round: 'Round 3', category: 'OBC-NCL', quota: 'All India', metricType: 'RANK', openingValue: 140, closingValue: 380, specialization: 'BA LLB' },
    ];

    await prisma.examCutoff.createMany({
      data: cutoffRows.map((r) => ({
        examinationId: exams.get(r.exam)!,
        collegeId: colleges.get(r.college)!,
        courseId: courses.get(r.course) ?? null,
        year: r.year,
        round: r.round,
        category: r.category,
        quota: r.quota,
        metricType: r.metricType,
        openingValue: r.openingValue,
        closingValue: r.closingValue,
        specialization: r.specialization,
        dataStatus: 'SAMPLE',
        dataSource: 'Illustrative Sample Cutoff — not official counselling data; verify JoSAA/CET/MCC/NLU records',
      })),
    });
  }

  // 8. Admission Notifications
  const admissionDefs = [
    {
      title: 'JEE Main 2026 Session 1 — Application & Schedule Notice (Sample)',
      slug: 'jee-main-2026-session-1-sample',
      examinationId: exams.get('jee-main'),
      stream: 'Engineering',
      summary: 'Sample admission tracker entry for JEE Main Session 1 registration, document checklist, and counselling pathway. Verify live dates on jeemain.nta.nic.in.',
      eligibility: 'Class 12 passed or appearing with Physics, Chemistry, and Mathematics.',
      requiredDocuments: ['Class 10 & 12 Marksheet', 'Passport Photograph', 'Scanned Signature', 'Category Certificate (if applicable)', 'Photo ID Proof'],
      applicationProcedure: 'Visit official NTA JEE Main portal → Complete registration → Fill academic details → Upload documents → Pay application fee online.',
      counsellingInfo: 'Post results, JoSAA conducts centralised seat allocation for NITs, IIITs, and CFTIs.',
      officialUrl: 'https://jeemain.nta.nic.in',
      openDate: new Date('2026-11-01'),
      closeDate: new Date('2027-01-10'),
      status: 'OPEN' as const,
      isUrgent: true,
    },
    {
      title: 'MHT CET CAP Counselling Document Readiness Checklist (Sample)',
      slug: 'mht-cet-cap-counselling-checklist-sample',
      examinationId: exams.get('mht-cet'),
      collegeId: colleges.get('coep-tech-pune'),
      stream: 'Engineering',
      summary: 'Prepare domicile, income, and non-creamy layer certificates ahead of Maharashtra State CAP Engineering counselling rounds.',
      eligibility: 'Valid MHT CET or JEE Main Paper-1 score for Maharashtra engineering admissions.',
      requiredDocuments: ['MHT CET Scorecard', 'SSC & HSC Marksheets', 'Maharashtra Domicile Certificate', 'Non-Creamy Layer (OBC/VJ/NT)', 'School Leaving Certificate'],
      applicationProcedure: 'Register on CET Cell CAP portal → Upload scanned certificates → Verify at e-Scrutiny centre → Fill option form.',
      counsellingInfo: 'Three centralised rounds plus institute-level spot rounds as notified by CET Cell.',
      officialUrl: 'https://cetcell.mahacet.org',
      openDate: new Date('2026-12-01'),
      closeDate: new Date('2027-02-15'),
      status: 'OPEN' as const,
      isUrgent: true,
    },
    {
      title: 'IIM MBA / PGP 2026–28 Interview & Shortlist Guide (Sample)',
      slug: 'iim-mba-pgp-shortlist-guide-sample',
      examinationId: exams.get('cat'),
      collegeId: colleges.get('iim-ahmedabad'),
      stream: 'Management',
      summary: 'Sample admission guide outlining CAT shortlist components, Analytical Writing Test (AWT), and personal interview preparation.',
      eligibility: 'Graduation with minimum required aggregate and valid CAT sectional/overall percentiles.',
      requiredDocuments: ['CAT Scorecard', 'Graduation Transcripts', 'Work Experience Letters', 'Academic/Extracurricular Certificates'],
      applicationProcedure: 'Shortlisted candidates receive interview calls by email and confirm slots on individual IIM admission portals.',
      officialUrl: 'https://iimcat.ac.in',
      openDate: new Date('2026-12-10'),
      closeDate: new Date('2027-01-25'),
      status: 'CLOSING_SOON' as const,
      isUrgent: false,
    },
    {
      title: 'NEET UG 2026 All India Quota Counselling Roadmap (Sample)',
      slug: 'neet-ug-2026-aiq-roadmap-sample',
      examinationId: exams.get('neet-ug'),
      collegeId: colleges.get('aiims-delhi'),
      stream: 'Medical',
      summary: 'Overview of MCC 15% All India Quota, AIIMS, JIPMER, and State Quota medical counselling steps.',
      eligibility: 'NEET UG qualified candidates meeting NMC age and PCB eligibility criteria.',
      requiredDocuments: ['NEET Admit Card & Scorecard', 'Class 10 & 12 Certificates', 'Identity Proof', 'Allotment Letter'],
      officialUrl: 'https://mcc.nic.in',
      openDate: new Date('2027-02-01'),
      closeDate: new Date('2027-03-15'),
      status: 'UPCOMING' as const,
      isUrgent: false,
    },
    {
      title: 'CLAT UG Centralised NLU Counselling Rounds (Sample)',
      slug: 'clat-ug-nlu-counselling-sample',
      examinationId: exams.get('clat'),
      collegeId: colleges.get('nlsiu-bengaluru'),
      stream: 'Law',
      summary: 'Important guidance on Freeze, Float, and Exit options during the five-round Consortium of NLUs admission process.',
      eligibility: 'CLAT UG merit list candidates invited for counselling registration.',
      requiredDocuments: ['CLAT Admit Card', 'Class 10 & 12 Marksheet', 'Domicile Certificate (if claiming state quota)'],
      officialUrl: 'https://consortiumofnlus.ac.in',
      openDate: new Date('2026-12-05'),
      closeDate: new Date('2027-01-20'),
      status: 'OPEN' as const,
      isUrgent: false,
    },
    {
      title: 'CUET UG University CSAS Choice Filling Prep (Sample)',
      slug: 'cuet-ug-csas-choice-filling-sample',
      examinationId: exams.get('cuet-ug'),
      collegeId: colleges.get('srcc-delhi'),
      stream: 'Commerce',
      summary: 'How to align Class 12 board subjects with CUET domain papers before applying to DU, BHU, and central universities.',
      eligibility: 'Class 12 passed or appearing from a recognised board.',
      requiredDocuments: ['Class 12 Marksheet', 'CUET Scorecard', 'Category Certificate (if applicable)'],
      officialUrl: 'https://cuetug.ntaonline.in',
      openDate: new Date('2027-02-15'),
      closeDate: new Date('2027-03-31'),
      status: 'UPCOMING' as const,
      isUrgent: false,
    },
  ];

  for (const a of admissionDefs) {
    await prisma.admissionNotification.upsert({
      where: { slug: a.slug },
      update: a,
      create: { ...a, dataStatus: 'SAMPLE', dataSource: SAMPLE_SRC, dataYear: 2025 },
    });
  }

  // 9. Articles (News, Guides, Exam Updates)
  const articleDefs = [
    {
      title: 'How to Build a Balanced College Shortlist Across Dream, Target, and Safe Options',
      slug: 'balanced-college-shortlist-guide',
      excerpt: 'A practical framework for Indian students comparing fees, placements, location, accreditation, and cutoff trends without relying on a single rank list.',
      content: `Choosing a college is one of the highest-impact decisions after Class 12 or graduation. Rather than selecting solely by headline placement packages, build a structured shortlist across three tiers:\n\n1. Dream Institutes: Colleges slightly above your current mock score or percentile where admission is competitive but possible.\n2. Target Institutes: Strong academic programmes whose historical closing ranks or percentiles align closely with your expected performance.\n3. Safe Options: Accredited, well-established colleges with reliable career outcomes where you comfortably meet admission criteria.\n\nAlways verify official fee brochures, accreditation status (NAAC/NBA/UGC/AICTE), audited placement definitions (median vs. highest CTC), and hostel costs directly on each institute's official website.`,
      coverImage: CAMPUS_IMAGES[0],
      type: 'GUIDE' as const,
      stream: 'Engineering',
      tags: ['Admissions', 'Shortlisting', 'Counselling'],
      readTimeMin: 5,
      isFeatured: true,
    },
    {
      title: 'JoSAA vs. State CET Counselling: Key Differences Every Engineering Aspirant Should Know',
      slug: 'josaa-vs-state-cet-counselling',
      excerpt: 'Understand seat pools, home-state quotas, freeze/float/slide rules, and document verification timelines across national and state counselling portals.',
      content: `Engineering aspirants in India often participate in multiple counselling systems simultaneously — primarily JoSAA/CSAB for IITs, NITs, and IIITs, and state portals like Maharashtra CAP (MHT CET), KCET, or WBJEE.\n\nKey differences include domicile reservation percentages, withdrawal refund deadlines, and document formats (such as Non-Creamy Layer validity dates). Keep scanned copies ready well before round 1 starts and always lock choices before the portal cutoff time.`,
      coverImage: CAMPUS_IMAGES[1],
      type: 'EXAM_UPDATE' as const,
      stream: 'Engineering',
      tags: ['JEE Main', 'MHT CET', 'JoSAA'],
      readTimeMin: 6,
      isFeatured: true,
    },
    {
      title: 'Understanding ROI in Indian MBA Programmes: Fees, Median Package & Scholarships',
      slug: 'understanding-mba-roi-india',
      excerpt: 'Why evaluating total cost of attendance against median CTC and alumni network gives a much clearer picture than highest international offers.',
      content: `When comparing MBA and PGDM programmes across India, headline highest packages often represent a small fraction of the graduating batch. A healthier financial evaluation examines:\n\n- Total tuition + hostel + living expense over 2 years\n- Median domestic CTC (more representative than mean)\n- Education loan interest rate and scholarship waivers\n- Role alignment in consulting, product management, finance, or operations.\n\nUse VidyaPath's College Comparison tool to line up up to four management institutes side by side.`,
      coverImage: CAMPUS_IMAGES[5],
      type: 'NEWS' as const,
      stream: 'Management',
      tags: ['MBA', 'CAT', 'ROI'],
      readTimeMin: 4,
      isFeatured: false,
    },
    {
      title: 'Document Checklist for Indian College Admissions (2026–27 Cycle)',
      slug: 'document-checklist-indian-admissions',
      excerpt: 'Keep digital and physical folders organised with the exact marksheets, identity proofs, and category certificates requested at reporting desks.',
      content: `Missing a single certificate during counselling reporting can delay or forfeit seat allotment. Prepare two sets of self-attested photocopies alongside originals:\n\n- Class 10 & Class 12 passing certificates and marksheets\n- Entrance exam admit card and official rank/scorecard\n- Transfer / School Leaving Certificate & Migration Certificate\n- Valid Government Photo ID (Aadhaar / Passport)\n- Category / EWS / PwD / Domicile certificates (issued in the prescribed current financial year format)\n- Recent passport-size photographs.`,
      coverImage: CAMPUS_IMAGES[3],
      type: 'GUIDE' as const,
      stream: 'Commerce',
      tags: ['Checklist', 'Documents', 'Admissions'],
      readTimeMin: 3,
      isFeatured: false,
    },
  ];

  for (const art of articleDefs) {
    const { stream, ...rest } = art;
    await prisma.article.upsert({
      where: { slug: art.slug },
      update: rest,
      create: {
        ...rest,
        categoryId: categories.get(stream) ?? null,
        authorId: admin.id,
        publishedAt: new Date(),
        dataStatus: 'SAMPLE',
      },
    });
  }

  // 10. Banners, FAQs, Testimonials
  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: 'Find the Right Indian College with Transparent Data',
          subtitle: 'Compare accredited institutes, entrance exams, courses, fees, and cutoff indicators in one trusted workspace.',
          ctaText: 'Explore Colleges',
          ctaUrl: '/colleges',
          placement: 'HOME_HERO',
          displayOrder: 1,
          isActive: true,
        },
        {
          title: 'Try the Cutoff-Based College Predictor',
          subtitle: 'Enter your JEE Main, MHT CET, NEET, CAT, GATE, CUET, or CLAT score to shortlist matching colleges instantly.',
          ctaText: 'Open Predictor',
          ctaUrl: '/predictor',
          placement: 'HOME_PROMO',
          displayOrder: 2,
          isActive: true,
        },
      ],
    });
  }

  if ((await prisma.faq.count()) === 0) {
    await prisma.faq.createMany({
      data: [
        {
          scope: 'HOME',
          question: 'How does VidyaPath distinguish between verified data and sample data?',
          answer: 'Every college, cutoff, course, and admission record includes a clear status badge, source note, and reference year. Records marked "Sample Data" are illustrative placeholders and should always be cross-checked against the official institute or exam conducting body website.',
          displayOrder: 1,
        },
        {
          scope: 'HOME',
          question: 'Can I compare multiple colleges side by side?',
          answer: 'Yes. You can add up to four colleges from the directory or any college detail page and view them side by side across fees, courses, placement indicators, accreditation, infrastructure, and location.',
          displayOrder: 2,
        },
        {
          scope: 'HOME',
          question: 'Is the College Predictor completely accurate for counselling?',
          answer: 'No predictor can guarantee admission. Our College Predictor compares your entered rank, percentile, or score against stored cutoff records to give an indicative High or Moderate match. Official seat allocation depends on annual counselling rounds, seat matrices, and reservation rules.',
          displayOrder: 3,
        },
        {
          scope: 'HOME',
          question: 'How can I track my college enquiries?',
          answer: 'When you sign in as a student and submit an enquiry on any college page or through your dashboard, it is saved to your account where you can track live status updates (New, Contacted, In Progress, Resolved, Closed).',
          displayOrder: 4,
        },
        {
          scope: 'HOME',
          question: 'Does VidyaPath support entrance exams across streams?',
          answer: 'Yes. Dedicated hubs cover Engineering (JEE Main, JEE Advanced, MHT CET, GATE), Medical (NEET UG), Management (CAT), Law (CLAT), and undergraduate Commerce/Arts/Science (CUET UG).',
          displayOrder: 5,
        },
      ],
    });
  }

  if ((await prisma.testimonial.count()) === 0) {
    await prisma.testimonial.createMany({
      data: [
        {
          name: 'Rohan Deshmukh',
          role: 'B.Tech Aspirant, Pune',
          collegeName: 'Sample Review',
          quote: 'Having JEE Main and MHT CET cutoffs, fees, and campus comparisons in one clean portal saved me hours of jumping between PDFs.',
          rating: 5,
          isSample: true,
          displayOrder: 1,
        },
        {
          name: 'Ananya Nair',
          role: 'MBA Applicant, Kochi',
          collegeName: 'Sample Review',
          quote: 'The comparison table made it easy to weigh total programme fees against curriculum strengths and accreditation across B-schools.',
          rating: 5,
          isSample: true,
          displayOrder: 2,
        },
        {
          name: 'Siddharth Verma',
          role: 'CLAT Candidate, Lucknow',
          collegeName: 'Sample Review',
          quote: 'I appreciate that sample data is clearly labelled with source notes rather than misleading numbers. The admission checklist is super practical.',
          rating: 4,
          isSample: true,
          displayOrder: 3,
        },
      ],
    });
  }

  // 11. Sample Enquiries, Reviews, Saved items, Applications
  if ((await prisma.enquiry.count()) === 0) {
    const iitb = colleges.get('iit-bombay')!;
    const coep = colleges.get('coep-tech-pune')!;
    const iima = colleges.get('iim-ahmedabad')!;
    const e1 = await prisma.enquiry.create({
      data: {
        userId: student1.id,
        collegeId: coep,
        courseId: courses.get('btech-computer-science'),
        studentName: student1.fullName,
        email: student1.email,
        phone: student1.phone || '+91 98765 43210',
        courseText: 'B.Tech Computer Science',
        message: 'Looking for details on MHT CET CAP round fee waivers and hostel allotment process for outstation students.',
        status: 'IN_PROGRESS',
        source: 'COLLEGE_PAGE',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12),
      },
    });
    await prisma.enquiryNote.create({
      data: {
        enquiryId: e1.id,
        authorId: admin.id,
        note: 'Shared link to Maharashtra CET Cell CAP brochure and hostel guidelines.',
      },
    });

    await prisma.enquiry.createMany({
      data: [
        {
          userId: student2.id,
          collegeId: iima,
          courseId: courses.get('mba'),
          studentName: student2.fullName,
          email: student2.email,
          phone: student2.phone || '+91 91234 56789',
          courseText: 'MBA / PGP',
          message: 'Would like guidance on interview preparation timelines and need-based scholarship documentation.',
          status: 'NEW',
          source: 'COLLEGE_PAGE',
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
        },
        {
          collegeId: iitb,
          studentName: 'Kabir Mehta',
          email: 'kabir.mehta@example.in',
          phone: '+91 99887 76655',
          courseText: 'B.Des',
          message: 'Please share portfolio evaluation tips and official UCEED counselling links.',
          status: 'CONTACTED',
          source: 'COLLEGE_PAGE',
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 38),
        },
        {
          collegeId: colleges.get('aiims-delhi'),
          studentName: 'Sneha Reddy',
          email: 'sneha.reddy@example.in',
          phone: '+91 98111 22334',
          courseText: 'MBBS',
          message: 'Can you clarify MCC All India Quota document verification dates?',
          status: 'RESOLVED',
          source: 'CONTACT_PAGE',
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 62),
        },
      ],
    });
  }

  if ((await prisma.review.count()) === 0) {
    await prisma.review.createMany({
      data: [
        {
          collegeId: colleges.get('iit-bombay')!,
          userId: student1.id,
          rating: 5,
          title: 'Exceptional research ecosystem and campus community (Sample)',
          comment: 'Illustrative sample student review: Strong peer learning environment, active technical clubs, and well-maintained laboratories across departments.',
          pros: 'Vibrant clubs, library access, strong faculty',
          cons: 'Intense academic workload during midsems',
          courseTaken: 'B.Tech CSE',
          graduationYr: 2025,
          isSample: true,
        },
        {
          collegeId: colleges.get('coep-tech-pune')!,
          userId: student1.id,
          rating: 4,
          title: 'Strong alumni base and central Pune location (Sample)',
          comment: 'Illustrative sample review: Balanced mix of core engineering heritage, student fests, and city connectivity.',
          pros: 'Affordable tuition, active technical clubs',
          cons: 'Older heritage blocks need periodic renovation',
          courseTaken: 'B.Tech Mechanical',
          graduationYr: 2024,
          isSample: true,
        },
        {
          collegeId: colleges.get('iim-ahmedabad')!,
          userId: student2.id,
          rating: 5,
          title: 'Transformative case-method learning (Sample)',
          comment: 'Illustrative sample review: Rigorous discussion-based classes and collaborative peer culture prepare students for leadership roles.',
          pros: 'Case pedagogy, iconic campus, alumni mentorship',
          cons: 'Very demanding daily reading schedule',
          courseTaken: 'MBA',
          graduationYr: 2025,
          isSample: true,
        },
      ],
    });
  }

  // Student saved colleges, courses, applications, broadcast notification
  await prisma.studentFavourite.upsert({
    where: { userId_collegeId: { userId: student1.id, collegeId: colleges.get('iit-bombay')! } },
    update: {},
    create: { userId: student1.id, collegeId: colleges.get('iit-bombay')! },
  });
  await prisma.studentFavourite.upsert({
    where: { userId_collegeId: { userId: student1.id, collegeId: colleges.get('coep-tech-pune')! } },
    update: {},
    create: { userId: student1.id, collegeId: colleges.get('coep-tech-pune')! },
  });
  await prisma.savedCourse.upsert({
    where: { userId_courseId: { userId: student1.id, courseId: courses.get('btech-computer-science')! } },
    update: {},
    create: { userId: student1.id, courseId: courses.get('btech-computer-science')! },
  });

  if ((await prisma.admissionApplication.count()) === 0) {
    await prisma.admissionApplication.create({
      data: {
        userId: student1.id,
        collegeId: colleges.get('coep-tech-pune')!,
        courseName: 'B.Tech Computer Science',
        status: 'UNDER_REVIEW',
        applicationRef: 'VP-2026-1042',
        submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6),
        notes: 'Documents uploaded; awaiting CAP Round 1 verification.',
      },
    });
  }

  if ((await prisma.notification.count()) === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: null,
          title: 'Transparency Reminder',
          message: 'Sample records on VidyaPath are clearly labelled. Always verify final dates and fees on official institute portals.',
          type: 'SYSTEM',
          linkUrl: '/admissions',
        },
        {
          userId: student1.id,
          title: 'Upcoming Deadline Tracker',
          message: 'Review the MHT CET CAP document readiness checklist ahead of counselling.',
          type: 'DEADLINE',
          linkUrl: '/admissions',
        },
      ],
    });
  }

  // 12. Site Settings & Static Pages
  const settingsData = [
    { key: 'site_name', value: 'VidyaPath', group: 'GENERAL' },
    { key: 'site_tagline', value: 'Your Trusted Guide to Indian Higher Education', group: 'GENERAL' },
    { key: 'contact_email', value: 'support@vidyapath.in', group: 'CONTACT' },
    { key: 'contact_phone', value: '+91 20 4000 1234', group: 'CONTACT' },
    { key: 'contact_address', value: 'Baner Road, Pune, Maharashtra 411045, India', group: 'CONTACT' },
    { key: 'seo_title', value: 'VidyaPath — Explore Indian Colleges, Courses, Exams & Admissions', group: 'SEO' },
    { key: 'seo_description', value: 'Modern Indian education discovery and admission portal with transparent data provenance, college comparison, cutoff predictor, and admission tracker.', group: 'SEO' },
    { key: 'notify_new_enquiry', value: 'true', group: 'NOTIFICATIONS' },
    { key: 'notify_weekly_digest', value: 'true', group: 'NOTIFICATIONS' },
  ];

  for (const s of settingsData) {
    await prisma.siteSetting.upsert({ where: { key: s.key }, update: s, create: s });
  }

  const staticPagesData = [
    {
      slug: 'about',
      title: 'About VidyaPath',
      content: `VidyaPath is an independent Indian education discovery and college admission platform built to help students and parents make informed higher-education decisions.\n\nOur platform brings together structured college profiles, course guides, national and state entrance examination hubs, cutoff-based prediction tools, side-by-side comparison tables, and a student enquiry tracker — backed by a dedicated content management system for administrators.\n\nData Integrity Commitment: We clearly label illustrative sample records versus verified public data and encourage students to confirm final fees, seats, cutoffs, and deadlines on official institute and examination conducting body websites.`,
    },
    {
      slug: 'privacy',
      title: 'Privacy Policy',
      content: `VidyaPath respects the privacy of every student, parent, and administrator.\n\n1. Information We Collect: Account details (name, email, phone), optional academic profile fields (preferred stream, entrance exam, score/percentile, voluntary category), saved colleges, comparisons, and enquiries submitted by you.\n2. How We Use Information: To personalise college recommendations, respond to enquiries, track applications, and improve portal quality.\n3. Security: Passwords are stored using bcrypt hashing, authenticated APIs use signed JWT tokens, and administrator routes require role-based authorisation.\n4. Never Sold: Student personal information is never exposed publicly or sold to third parties.`,
    },
    {
      slug: 'terms',
      title: 'Terms & Conditions',
      content: `By accessing VidyaPath, you agree to use the platform for personal, non-commercial educational discovery and guidance.\n\n1. Information Accuracy: While administrators maintain records carefully, educational fees, seat matrices, cutoffs, and admission dates change each cycle. Always verify official institute and examination notifications before submitting applications or payments.\n2. Student Reviews: Reviews must be honest, respectful, and free of defamatory or misleading claims.\n3. Account Responsibility: Keep your login credentials confidential and notify support immediately if you suspect unauthorised access.`,
    },
  ];

  for (const p of staticPagesData) {
    await prisma.staticPage.upsert({ where: { slug: p.slug }, update: p, create: p });
  }

  console.log('Seed completed successfully!');
  console.log(`Admin account ready: ${adminEmail} (password set from SEED_ADMIN_PASSWORD env or default dev password)`);
  console.log(`Demo student accounts ready: aarav.sharma@example.in / diya.patel@example.in (password: Student@123)`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
