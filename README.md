# CodeCampus

Digital study materials library for **KLE Society's College of BCA, Gadag**.

> Your Campus. Your Resources. Your Success.

## What's Included

- **Public Home Page**: Welcome hero, recent uploads, semester quick links (Semesters 1–7), resource categories, and about section.
- **Role-Based Authentication**: Single authorized administrator (`ADMIN_EMAIL`) and read-only students. Configurable college email domain restriction (`ALLOWED_EMAIL_DOMAINS`).
- **Student Dashboard & Library**: Search by title, subject, semester, or category; filter by semester, subject, category, academic year, and exam type; sort results; preview PDFs inline and download securely.
- **Dedicated Question Papers Library**: Organized by semester, subject, academic year, and examination type.
- **Admin Dashboard**: Upload PDFs (verified on server for `.pdf` extension, MIME type, PDF signature, and 15 MB limit), edit metadata, replace files, delete documents, manage semesters and subjects, view download statistics and student accounts, and configure allowed college email domains.
- **PostgreSQL Persistence**: Full Drizzle ORM schema (`src/db/schema.ts`) storing profiles, semesters, subjects, materials, PDF files, downloads, and app settings.
- **Supabase Reference Migration**: Complete RLS and private storage bucket SQL script at `supabase/migrations/001_codecampus_schema.sql` if you later migrate to Supabase + Vercel.

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env` and fill in `ADMIN_EMAIL` and, once confirmed, `ALLOWED_EMAIL_DOMAINS`).
3. Start the server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

## Security Safeguards

- Server-side Firebase ID token verification on every protected route.
- Role assignment happens strictly on the server (browser-supplied roles are ignored).
- PDF files are stored privately and streamed only to authenticated, verified users.
- All uploads validate `.pdf` extension, MIME type, `%PDF-` header bytes, and 15 MB max size.
- College email domain restrictions are enforced on the server (never only in the frontend).
