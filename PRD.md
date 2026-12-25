# Product Requirements Document (PRD) — VidyaPath

**Product Name:** VidyaPath — Next-Generation Indian Education Discovery & College Admission Portal  
**Version:** 1.0  
**Status:** Implemented (Local Full-Stack MVP)  
**Repository:** `https://github.com/sohamwarade/vidyapath`

---

## 1. Product Vision & Goals

VidyaPath is a modern, fully responsive Indian higher-education discovery and admission portal. It combines the familiarity and structured information architecture of established Indian education portals with its own distinct brand identity, cleaner user experience, and strict **data provenance transparency** (clearly distinguishing verified public data from illustrative sample data).

### Primary Goals
1. Help Indian students discover, filter, compare, and shortlist colleges, courses, and entrance examinations in one place.
2. Provide an interactive cutoff-based **College Predictor** backed by stored exam cutoff records.
3. Give students a unified workspace to manage profiles, saved items, admission applications, enquiries, and deadline alerts.
4. Equip administrators with an independent, role-protected **Admin Management Console** (`/admin`) for end-to-end CRUD, CSV cutoff imports, enquiry workflows, CMS, media, and analytics.

### Non-Goals
- Copying branding, logos, proprietary copy, or exact layouts from Shiksha.com or other portals.
- Fabricating rankings, placement statistics, cutoffs, or official admission notices as verified facts.
- Processing direct tuition fee payments or acting as an official government counselling authority.

---

## 2. Target Users & Personas

| Persona | Role | Primary Needs |
|---|---|---|
| **Aspirant / Student** | `STUDENT` | Search & filter colleges, inspect fees/cutoffs/placements, compare up to 4 colleges, predict admission chances, submit & track enquiries, save shortlists. |
| **Parent / Guardian** | Public / `STUDENT` | Verify accreditation, fee ranges, hostel/campus details, and official admission deadlines. |
| **Platform Administrator** | `ADMIN` | Manage colleges, courses, exams, dates, cutoffs (including CSV bulk import), admission notices, enquiries with internal notes, users, CMS content, media, and SEO/site settings. |

---

## 3. Design System & Brand Identity

### Color Palette
- **Primary:** Deep Navy `#0D2B5A`, Royal Blue `#2563EB`, Gradient (`135deg`): `#1D4ED8 → #3B82F6`
- **Supporting Blues:** Light Blue `#BFDBFE`, Soft Blue `#93C5FD`, Pale Blue `#DBEAFE`, Background Blue `#EFF6FF`
- **Accents:** Amber `#FFC107`, Yellow `#FACC15`, Light Yellow `#FDE047`
- **Neutrals:** White `#FFFFFF`, Warm Cream `#FEF8EB`, Cool Off-White `#F1F5F9`, Light Gray `#F9FAFB`
- **Typography Colors:** Headings `#111827`, Primary `#374151`, Secondary `#4B5563`, Muted `#6B7280`
- **Status:** Error `#EF4444`, Success `#15803D`, Warning `#FFC107`, Info `#2563EB`

### Typography & UI Principles
- **Fonts:** `Plus Jakarta Sans` (display headings), `Inter` (body & UI).
- **Rules:** Navy for major headers/navigation/footer; Royal Blue for primary actions & active states; Amber for high-priority CTAs & highlights; Cream for hero/promotional accents; strong contrast and full mobile-to-desktop responsiveness.

---

## 4. Functional Requirements

### 4.1 Public Website
1. **Navigation Bar:** Logo, Home, Colleges (dropdown by stream), Courses, Exams (dropdown), Admissions, College Predictor, News & Articles, Login/Register (or user menu), and primary CTA. Responsive mobile drawer.
2. **Homepage:**
   - Hero section with headline, supporting copy, live debounced search bar (college, course, city, exam suggestions), trending searches, imagery, and CTAs.
   - Floating metrics bar (listed institutes, courses, exam hubs, source-labelled data).
   - Popular Categories (Engineering, Management, Medical, Law, Design, Science, Commerce, Arts & Humanities).
   - Featured Colleges, Popular Examinations (JEE Main, JEE Advanced, MHT CET, NEET, CAT, GATE, CUET, CLAT), Admission Notifications, College Predictor promo banner.
   - Top Colleges by Stream tabs, Colleges by Location, Popular Courses, Latest News & Articles, Recently Added Colleges, Sample Testimonials, FAQ accordion, Newsletter signup, and Footer.
3. **College Discovery (`/colleges`):** Keyword search, filters (stream, city, state, ownership, college type, entrance exam, course, max annual fee, accreditation, min rating), sorting, pagination, bookmarking, and add-to-compare.
4. **College Detail Page (`/colleges/:slug`):** 12 structured tabs — Overview (+ image gallery), Courses & Fees, Admissions, Eligibility, Entrance Exams, Cutoffs, Placements, Infrastructure, Hostel Facilities, Campus Life, Student Reviews (with submission form), and FAQs — plus contact card, Save, Compare, Enquire Now modal, and similar colleges.
5. **College Comparison (`/compare`):** Side-by-side comparison table for up to 4 colleges across location, stream, ownership, accreditation, rating, fees, packages, placement rate, courses, admission criteria, and infrastructure. Persistent floating compare bar.
6. **Course Discovery (`/courses`, `/courses/:slug`):** Filterable listing and detail pages with overview, eligibility, duration, typical fees, admission process, career opportunities, relevant exams, and offering colleges.
7. **Examination Hubs (`/exams`, `/exams/:slug`):** Dedicated pages with overview, eligibility, exam pattern, syllabus, important dates, application process, results, cutoffs, preparation tips, and related colleges.
8. **College Predictor (`/predictor`):** Takes exam, rank/percentile/score, category, and quota; matches against PostgreSQL `exam_cutoffs`; categorizes results as High/Moderate/Low with clear disclaimers.
9. **Admissions (`/admissions`, `/admissions/:slug`):** Filterable notices with open/close dates, urgency badges, required documents, counselling steps, official portal links, and guides.
10. **Articles & Static Pages:** `/articles`, `/articles/:slug`, `/about`, `/privacy`, `/terms`, and `/contact` (saves messages as enquiries).

### 4.2 Student Panel (`/student`)
- **Auth:** Register, Login, Forgot Password, Reset Password, Email Verification, Google Sign-In support (via `GOOGLE_CLIENT_ID`).
- **Dashboard (`/student/dashboard`):** Personalized welcome, profile completion %, saved colleges/courses counts, tracked applications, enquiries, upcoming deadlines, recent notifications, recently viewed colleges, and stream-based recommendations.
- **Profile (`/student/profile`):** Full name, email, phone, DOB, state, city, education level, preferred stream/course, entrance exam, score/percentile/rank, voluntary category, and bio.
- **Saved List (`/student/saved`):** Manage bookmarked colleges and courses.
- **Applications (`/student/applications`):** Create, track status, and delete college admission application records.
- **Enquiries (`/student/enquiries`):** Submit new college enquiries and track live status (`NEW`, `CONTACTED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`).
- **Notifications (`/student/notifications`):** View alerts and mark all as read.

### 4.3 Admin Panel (`/admin`)
- Completely independent layout (`AdminLayout`) protected by strict `ADMIN` role verification; separate `/admin/login`.
- **Analytics Dashboard:** 8 KPI cards + 4 Recharts visualizations (monthly registrations & enquiries, most viewed colleges, popular courses, enquiries by status) + recent registrations/enquiries tables.
- **Colleges Management:** Full CRUD, publish/unpublish toggle, featured flag, data status/source/year, images, facilities, and course mapping APIs.
- **Courses Management:** Full CRUD, stream/level/duration/fees/eligibility/popular flags.
- **Examinations Management:** Full CRUD + important date event management.
- **Cutoffs Management:** Add/delete year-wise & round-wise cutoffs + **CSV bulk import** with template download.
- **Admissions Management:** Create, publish, mark urgent, and delete admission notifications.
- **Enquiry Management:** Search/filter table, inline status updates (notifying the student), and internal counsellor notes history.
- **User Management:** Search users, filter by role, suspend/activate accounts, toggle administrator role.
- **Content CMS:** Tabs for Articles, Banners, FAQs, and Testimonials CRUD (+ static page API).
- **Media Library:** Image upload (JPEG/PNG/WebP/SVG, max 5 MB) with Cloudinary or validated local disk storage, copy URL, and delete.
- **Settings & Audit Logs:** Site/SEO configuration, admin password update, role overview, and audit log table.

---

## 5. Technical Architecture

| Layer | Stack |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Router v7, TanStack Query, React Hook Form, Zod, Lucide React, Recharts |
| **Backend** | Node.js, Express 5, TypeScript, Zod, bcryptjs, JWT, Helmet, CORS, express-rate-limit, Morgan, Multer, Cloudinary SDK, google-auth-library |
| **Database** | PostgreSQL + Prisma ORM (32 normalized tables). Local zero-setup dev runner via `@electric-sql/pglite` + `@electric-sql/pglite-socket`; production/Docker Compose PostgreSQL 16 supported. |

### Key Database Models (`server/prisma/schema.prisma`)
`users`, `student_profiles`, `admin_roles`, `permissions`, `admin_role_permissions`, `categories`, `colleges`, `college_images`, `college_facilities`, `courses`, `college_courses`, `examinations`, `exam_dates`, `exam_cutoffs`, `admission_notifications`, `admission_applications`, `enquiries`, `enquiry_notes`, `student_favourites`, `saved_courses`, `recently_viewed_colleges`, `college_comparisons`, `reviews`, `articles`, `banners`, `faqs`, `testimonials`, `notifications`, `audit_logs`, `newsletter_subscribers`, `media_assets`, `site_settings`, `static_pages`.

---

## 6. Security, Data Integrity & Non-Functional Requirements

- **Authentication & Authorization:** bcryptjs password hashing (cost 12), signed JWTs, `requireAuth`, `requireRole('ADMIN')`, and granular permission helpers.
- **Input & Upload Security:** Zod validation on API payloads, MIME-type & size validation on image uploads, parameterized Prisma queries (SQL injection protection), Helmet security headers, rate limiting on auth/enquiry/general APIs.
- **Data Provenance:** Every core educational record carries `dataStatus` (`VERIFIED` | `SAMPLE` | `PENDING_REVIEW`), `dataSource`, and `dataYear`, rendered visibly across cards and detail pages.
- **SEO & Performance:** Dynamic sitemap (`/api/public/sitemap.xml`), semantic URL slugs, lazy-loaded images with branded SVG fallback, and paginated API queries.
- **Secret Hygiene:** `.env`, `server/.env`, `server/.pgdata/`, `node_modules/`, and `dist/` are excluded from Git via `.gitignore`.

---

## 7. Phased Delivery Status

- [x] **Phase 1:** Project setup, design system, responsive navbar/footer, homepage.
- [x] **Phase 2:** Authentication, student dashboard, profile editor, saved items, applications, enquiries, notifications.
- [x] **Phase 3:** College directory with filters/sorting/pagination, 12-section college detail page, course discovery, side-by-side comparison.
- [x] **Phase 4:** Examination hubs, cutoff-based predictor, admissions tracker, student enquiry workflow.
- [x] **Phase 5:** Independent admin dashboard with analytics, CRUD modules, CSV cutoff import, user management, CMS, media library, settings & audit logs.
- [x] **Phase 6:** PostgreSQL + Prisma integration, seed script, security middleware, production builds, API smoke test suite (17/17 passing), and GitHub repository setup.
- [ ] **Next Enhancements (Future):** Live Google OAuth frontend button binding, transactional email provider (for verification/password resets), automated Playwright E2E tests, and production cloud deployment (PostgreSQL + Cloudinary + HTTPS).
