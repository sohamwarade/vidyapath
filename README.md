# VidyaPath — Next-Generation Indian Education Discovery & Admission Portal

VidyaPath is a full-stack Indian higher-education discovery, comparison, prediction, and admission management portal built with React, TypeScript, Vite, Tailwind CSS, Express.js, Prisma ORM, and PostgreSQL.

## Key Capabilities

- **Public Portal**: Responsive homepage with live debounced search suggestions, stream categories, featured & recent colleges, entrance exam hubs (JEE Main, JEE Advanced, MHT CET, NEET, CAT, GATE, CUET, CLAT), admission deadlines, top colleges by stream, colleges by city, news & guides, testimonials, FAQs, and newsletter signup.
- **College Discovery & Comparison**: Multi-facet filtering (location, course, stream, ownership, college type, accreditation, fees, rating, exam), sorting, pagination, 12-section college detail pages with reviews & enquiries, and side-by-side comparison for up to 4 colleges.
- **Cutoff-Based College Predictor**: Compares entered rank/percentile/score against PostgreSQL `exam_cutoffs` records by category and quota, with explicit disclaimers and source labels.
- **Student Dashboard**: Secure registration/login/reset/verification, academic profile management, saved colleges & courses, recently viewed history, application tracker, enquiry submission & status tracking, and notifications.
- **Independent Admin Panel (`/admin`)**: Separate sidebar/topbar console with Recharts analytics, full CRUD for colleges, courses, exams, exam dates, cutoffs (+ CSV bulk import), admission notices, enquiries (+ internal notes workflow), user management (suspend/activate/role toggle), CMS (articles, banners, FAQs, testimonials), media library uploads, site/SEO settings, and audit logs.
- **Data Integrity**: Seeded illustrative figures are explicitly flagged with `dataStatus: 'SAMPLE'`, `dataSource`, and `dataYear`.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, React Router v7, TanStack Query, React Hook Form, Zod, Lucide Icons, Recharts
- **Backend**: Node.js, Express 5, TypeScript, Zod, bcryptjs, JWT, Helmet, CORS, express-rate-limit, Multer / Cloudinary
- **Database**: PostgreSQL + Prisma ORM (32 normalized tables)

## Quick Start (Zero External Postgres Required)

This workspace includes a local embedded PostgreSQL runner powered by `@electric-sql/pglite` + `@electric-sql/pglite-socket`, persisting to `server/.pgdata`.

```bash
# 1. Install dependencies
npm install && npm --prefix server install && npm --prefix client install

# 2. Push Prisma schema & seed PostgreSQL (while dev:db is running)
npm run db:generate
npm run db:push
npm run db:seed

# 3. Start PostgreSQL + Express API (port 4000) + Vite Web App (port 5173)
npm run dev
```

For production PostgreSQL or Docker Compose, start `docker compose up -d postgres` and update `DATABASE_URL` in `server/.env`.

## Seeded Local Development Accounts

- **Student**: `aarav.sharma@example.in` / `Student@123` (also `diya.patel@example.in` / `Student@123`)
- **Admin**: Configured via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `server/.env` (never expose admin credentials in production!).

## Important Environment Variables

See `.env.example` for `DATABASE_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, and optional `CLOUDINARY_*` credentials.
