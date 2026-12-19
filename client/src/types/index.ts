export type UserRole = 'STUDENT' | 'ADMIN';
export type DataStatus = 'VERIFIED' | 'SAMPLE' | 'PENDING_REVIEW';

export interface StudentProfile {
  id: string;
  dateOfBirth?: string | null;
  state?: string | null;
  city?: string | null;
  educationLevel?: string | null;
  preferredStream?: string | null;
  preferredCourse?: string | null;
  entranceExam?: string | null;
  examScore?: number | null;
  examScoreType?: 'PERCENTILE' | 'RANK' | 'SCORE' | null;
  category?: string | null;
  bio?: string | null;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  status: string;
  emailVerified: boolean;
  adminRoleName?: string | null;
  permissions?: string[];
  studentProfile?: StudentProfile | null;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  _count?: { colleges: number; courses: number; exams: number };
}

export interface CourseSummary {
  id: string;
  name: string;
  shortName?: string | null;
  slug: string;
  stream?: string;
  level?: string;
  duration?: string;
  avgFeeMin?: number | null;
  avgFeeMax?: number | null;
  acceptedExams?: string[];
  isPopular?: boolean;
  isSaved?: boolean;
  description?: string;
  eligibility?: string;
  admissionProcess?: string | null;
  careerOpportunities?: string[];
  dataStatus?: DataStatus;
  dataSource?: string;
  dataYear?: number;
  _count?: { collegeCourses: number };
}

export interface CollegeSummary {
  id: string;
  name: string;
  shortName?: string | null;
  slug: string;
  tagline?: string | null;
  stream: string;
  collegeType?: string;
  ownership?: 'GOVERNMENT' | 'PRIVATE' | 'PUBLIC_PRIVATE';
  city: string;
  state: string;
  accreditation?: string | null;
  rating: number;
  reviewCount?: number;
  minAnnualFee?: number | null;
  maxAnnualFee?: number | null;
  avgPackageLpa?: number | null;
  highestPackageLpa?: number | null;
  placementRate?: number | null;
  heroImageUrl?: string | null;
  isFeatured?: boolean;
  isPublished?: boolean;
  viewCount?: number;
  dataStatus?: DataStatus;
  dataSource?: string;
  dataYear?: number;
  isSaved?: boolean;
  courses?: Array<{
    id: string;
    specialization?: string | null;
    annualFee?: number | null;
    totalFee?: number | null;
    seats?: number | null;
    acceptedExamText?: string | null;
    course: { id: string; name: string; shortName?: string | null; slug: string; duration?: string };
  }>;
  _count?: { courses: number; reviews: number; enquiries?: number; cutoffs?: number };
}

export interface CollegeDetail extends CollegeSummary {
  overview: string;
  establishedYear?: number | null;
  address?: string | null;
  pincode?: string | null;
  websiteUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  approvedBy?: string | null;
  rankingNote?: string | null;
  placementSummary?: string | null;
  topRecruiters: string[];
  admissionSummary?: string | null;
  eligibilitySummary?: string | null;
  infrastructureNote?: string | null;
  hostelNote?: string | null;
  campusLifeNote?: string | null;
  campusAreaAcres?: number | null;
  studentStrength?: number | null;
  images: Array<{ id: string; url: string; caption?: string | null; isPrimary: boolean }>;
  facilities: Array<{ id: string; name: string; category: string; description?: string | null }>;
  cutoffs: ExamCutoff[];
  admissions: AdmissionNotification[];
  reviews: Array<{
    id: string;
    rating: number;
    title: string;
    comment: string;
    pros?: string | null;
    cons?: string | null;
    courseTaken?: string | null;
    graduationYr?: number | null;
    isSample: boolean;
    createdAt: string;
    user: { id: string; fullName: string };
  }>;
  faqs: Array<{ id: string; question: string; answer: string }>;
}

export interface ExamDate {
  id: string;
  eventName: string;
  eventDate?: string | null;
  dateLabel?: string | null;
  status: string;
  description?: string | null;
}

export interface Examination {
  id: string;
  name: string;
  shortName?: string | null;
  slug: string;
  conductingBody: string;
  level: string;
  stream: string;
  frequency?: string | null;
  mode?: string | null;
  overview: string;
  eligibility: string;
  examPattern?: string | null;
  syllabus?: string | null;
  applicationProcess?: string | null;
  resultsInfo?: string | null;
  cutoffsInfo?: string | null;
  preparationTips?: string | null;
  officialWebsite?: string | null;
  applicationFee?: string | null;
  isPopular: boolean;
  dataStatus?: DataStatus;
  dataSource?: string;
  dataYear?: number;
  dates?: ExamDate[];
  cutoffs?: ExamCutoff[];
  admissions?: AdmissionNotification[];
  _count?: { cutoffs: number; admissions: number };
}

export interface ExamCutoff {
  id: string;
  year: number;
  round: string;
  category: string;
  quota: string;
  metricType: 'RANK' | 'PERCENTILE' | 'SCORE';
  openingValue?: number | null;
  closingValue: number;
  specialization?: string | null;
  dataStatus?: DataStatus;
  dataSource?: string;
  examination?: { id: string; name: string; shortName?: string | null; slug?: string };
  college?: Partial<CollegeSummary>;
  course?: { id: string; name: string; shortName?: string | null; slug?: string } | null;
}

export interface AdmissionNotification {
  id: string;
  title: string;
  slug: string;
  stream?: string | null;
  summary: string;
  eligibility?: string | null;
  requiredDocuments: string[];
  applicationProcedure?: string | null;
  counsellingInfo?: string | null;
  officialUrl?: string | null;
  openDate?: string | null;
  closeDate?: string | null;
  status: 'UPCOMING' | 'OPEN' | 'CLOSING_SOON' | 'CLOSED';
  isUrgent: boolean;
  dataStatus?: DataStatus;
  dataSource?: string;
  dataYear?: number;
  college?: { id: string; name: string; shortName?: string | null; slug: string; city?: string; state?: string; websiteUrl?: string | null } | null;
  examination?: { id: string; name: string; shortName?: string | null; slug: string; officialWebsite?: string | null } | null;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content?: string;
  coverImage?: string | null;
  type: 'NEWS' | 'BLOG' | 'GUIDE' | 'EXAM_UPDATE';
  authorName: string;
  tags?: string[];
  readTimeMin: number;
  isFeatured?: boolean;
  isPublished?: boolean;
  publishedAt?: string | null;
  dataStatus?: DataStatus;
  category?: { name: string; slug: string } | null;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  collegeName?: string | null;
  quote: string;
  rating: number;
  isSample: boolean;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  scope?: string;
}

export interface EnquiryItem {
  id: string;
  studentName: string;
  email: string;
  phone: string;
  courseText?: string | null;
  message: string;
  status: 'NEW' | 'CONTACTED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  source: string;
  createdAt: string;
  college?: { id: string; name: string; shortName?: string | null; slug?: string } | null;
  course?: { id: string; name: string; shortName?: string | null } | null;
  notes?: Array<{ id: string; note: string; createdAt: string; author: { fullName: string; email: string } }>;
}
