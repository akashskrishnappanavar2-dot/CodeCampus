import express from 'express';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  createMaterialWithFile,
  createSemester,
  createSubject,
  deleteMaterial,
  deleteSemester,
  deleteSubject,
  getAdminOverview,
  getEffectiveAllowedDomains,
  getMaterialFile,
  getPublicStats,
  getStudentDownloads,
  listMaterials,
  listSemesters,
  listSubjects,
  recordMaterialDownload,
  replaceMaterialFile,
  setAllowedDomainsSetting,
  updateMaterialMetadata,
  updateSemester,
  updateSubject,
} from './src/db/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

const CATEGORY_VALUES = [
  'Notes',
  'Question Paper',
  'Assignment',
  'Practical Record',
  'Lab Manual',
  'Other',
] as const;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.mimetype !== 'application/pdf' || ext !== '.pdf') {
      cb(new Error('Only PDF files (.pdf) are allowed.'));
      return;
    }
    cb(null, true);
  },
});

function isPdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

function sanitizeFilename(name: string): string {
  const base = path.basename(name || 'document.pdf');
  const cleaned = base.replace(/[^\w.\- ]+/g, '_').trim();
  if (!cleaned.toLowerCase().endsWith('.pdf')) {
    return `${cleaned || 'document'}.pdf`;
  }
  return cleaned;
}

function parsePositiveInt(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function handleUploadSingle(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  upload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'PDF file must be 15 MB or smaller.' });
      return;
    }
    const message = err instanceof Error ? err.message : 'Invalid file upload.';
    res.status(400).json({ error: message });
  });
}

const createSemesterSchema = z.object({
  semesterName: z.string().trim().min(1).max(60),
  sortOrder: z.number().int().min(1).max(50).optional(),
});

const updateSemesterSchema = z.object({
  semesterName: z.string().trim().min(1).max(60),
  sortOrder: z.number().int().min(1).max(50).optional(),
});

const createSubjectSchema = z.object({
  subjectName: z.string().trim().min(1).max(120),
  subjectCode: z.string().trim().max(32).optional().default(''),
  semesterId: z.number().int().positive(),
});

const updateSubjectSchema = z.object({
  subjectName: z.string().trim().min(1).max(120).optional(),
  subjectCode: z.string().trim().max(32).optional(),
  semesterId: z.number().int().positive().optional(),
});

const materialMetaSchema = z.object({
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(1500).optional().default(''),
  subjectId: z.coerce.number().int().positive(),
  semesterId: z.coerce.number().int().positive(),
  category: z.enum(CATEGORY_VALUES),
  academicYear: z.string().trim().max(30).optional().default(''),
  examType: z.string().trim().max(60).optional().default(''),
});

const materialUpdateSchema = materialMetaSchema.partial();

const domainSettingsSchema = z.object({
  allowedDomains: z.string().max(400),
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Minimal public configuration for the login screen (no materials, stats, or curriculum exposed)
  app.get('/api/public/config', async (_req, res) => {
    try {
      const policy = await getEffectiveAllowedDomains();
      res.json({
        collegeName: "KLE Society's College of BCA, Gadag",
        appName: 'CodeCampus',
        tagline: 'Your Campus. Your Resources. Your Success.',
        domainRestrictionActive: policy.domains.length > 0,
        allowedDomainsHint: policy.domains,
        domainSource: policy.source,
      });
    } catch (error) {
      console.error('Error loading public config:', error);
      res.status(500).json({ error: 'Could not load site configuration.' });
    }
  });

  // Protected catalog & stats endpoints (mandatory sign-in)
  app.get('/api/public/stats', requireAuth, async (_req, res) => {
    try {
      const stats = await getPublicStats();
      res.json(stats);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load statistics.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/semesters', requireAuth, async (_req, res) => {
    try {
      const rows = await listSemesters();
      res.json({ semesters: rows });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load semesters.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/subjects', requireAuth, async (req, res) => {
    try {
      const semId = req.query.semesterId ? parsePositiveInt(req.query.semesterId) : undefined;
      if (req.query.semesterId && !semId) {
        res.status(400).json({ error: 'Invalid semesterId parameter.' });
        return;
      }
      const rows = await listSubjects(semId ?? undefined);
      res.json({ subjects: rows });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load subjects.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/materials', requireAuth, async (req, res) => {
    try {
      const semesterId = req.query.semesterId ? parsePositiveInt(req.query.semesterId) : undefined;
      const subjectId = req.query.subjectId ? parsePositiveInt(req.query.subjectId) : undefined;
      const limit = req.query.limit ? parsePositiveInt(req.query.limit) : undefined;
      const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
      const sort =
        sortRaw === 'oldest' || sortRaw === 'downloads' || sortRaw === 'title'
          ? sortRaw
          : 'newest';

      const rows = await listMaterials({
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        semesterId: semesterId ?? undefined,
        subjectId: subjectId ?? undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        academicYear:
          typeof req.query.academicYear === 'string' ? req.query.academicYear : undefined,
        examType: typeof req.query.examType === 'string' ? req.query.examType : undefined,
        sort,
        limit: limit ?? undefined,
      });

      res.json({ materials: rows });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load materials.';
      res.status(500).json({ error: msg });
    }
  });

  // Authenticated user profile & history
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    res.json({ profile: req.profile });
  });

  app.get('/api/student/downloads', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await getStudentDownloads(req.profile!.id);
      res.json({ downloads: rows });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load downloads.';
      res.status(500).json({ error: msg });
    }
  });

  // Protected PDF preview & download endpoint (strictly requires verified auth)
  app.get('/api/materials/:id/file', requireAuth, async (req: AuthRequest, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }

    const mode = req.query.mode === 'preview' ? 'preview' : 'download';

    try {
      const fileRecord = await getMaterialFile(id);
      if (!fileRecord) {
        res.status(404).json({ error: 'Requested PDF document was not found.' });
        return;
      }

      const buffer = Buffer.from(fileRecord.contentBase64, 'base64');
      if (mode === 'download') {
        await recordMaterialDownload(fileRecord.id, req.profile!.id);
      }

      const safeFilename = sanitizeFilename(fileRecord.originalFilename);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader(
        'Content-Disposition',
        `${mode === 'preview' ? 'inline' : 'attachment'}; filename="${safeFilename}"`,
      );
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(buffer);
    } catch (error) {
      console.error('Error serving PDF:', error);
      res.status(500).json({ error: 'Could not load PDF document. Please try again.' });
    }
  });

  // Admin-only routes
  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const overview = await getAdminOverview();
      const policy = await getEffectiveAllowedDomains();
      res.json({
        ...overview,
        domainPolicy: policy,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load overview.';
      res.status(500).json({ error: msg });
    }
  });

  app.put('/api/admin/settings/domains', requireAuth, requireAdmin, async (req, res) => {
    const parsed = domainSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid email domains input.' });
      return;
    }
    try {
      const saved = await setAllowedDomainsSetting(parsed.data.allowedDomains);
      const effective = await getEffectiveAllowedDomains();
      res.json({ savedDomains: saved, effective });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update settings.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/admin/semesters', requireAuth, requireAdmin, async (req, res) => {
    const parsed = createSemesterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid semester name.' });
      return;
    }
    try {
      const existing = await listSemesters();
      const nextSort = parsed.data.sortOrder ?? existing.length + 1;
      const created = await createSemester(parsed.data.semesterName, nextSort);
      res.status(201).json({ semester: created });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to create semester.';
      res.status(400).json({ error: msg });
    }
  });

  app.put('/api/admin/semesters/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid semester ID.' });
      return;
    }
    const parsed = updateSemesterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid semester name.' });
      return;
    }
    try {
      const updated = await updateSemester(id, parsed.data.semesterName, parsed.data.sortOrder);
      if (!updated) {
        res.status(404).json({ error: 'Semester not found.' });
        return;
      }
      res.json({ semester: updated });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update semester.';
      res.status(400).json({ error: msg });
    }
  });

  app.delete('/api/admin/semesters/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid semester ID.' });
      return;
    }
    try {
      const deleted = await deleteSemester(id);
      if (!deleted) {
        res.status(404).json({ error: 'Semester not found.' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete semester.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/admin/subjects', requireAuth, requireAdmin, async (req, res) => {
    const parsed = createSubjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid subject name and semester.' });
      return;
    }
    try {
      const created = await createSubject(
        parsed.data.subjectName,
        parsed.data.semesterId,
        parsed.data.subjectCode,
      );
      res.status(201).json({ subject: created });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to create subject.';
      res.status(400).json({ error: msg });
    }
  });

  app.put('/api/admin/subjects/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subject ID.' });
      return;
    }
    const parsed = updateSubjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid subject details.' });
      return;
    }
    try {
      const updated = await updateSubject(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Subject not found.' });
        return;
      }
      res.json({ subject: updated });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update subject.';
      res.status(400).json({ error: msg });
    }
  });

  app.delete('/api/admin/subjects/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subject ID.' });
      return;
    }
    try {
      const deleted = await deleteSubject(id);
      if (!deleted) {
        res.status(404).json({ error: 'Subject not found.' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete subject.';
      res.status(500).json({ error: msg });
    }
  });

  app.post(
    '/api/admin/materials',
    requireAuth,
    requireAdmin,
    handleUploadSingle,
    async (req: AuthRequest, res) => {
      const parsed = materialMetaSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please fill in title, semester, subject, and category.',
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'Please select a PDF file to upload.' });
        return;
      }

      if (!isPdfBuffer(req.file.buffer)) {
        res.status(400).json({
          error: 'The uploaded file is not a valid PDF document.',
        });
        return;
      }

      try {
        const created = await createMaterialWithFile({
          title: parsed.data.title,
          description: parsed.data.description,
          subjectId: parsed.data.subjectId,
          semesterId: parsed.data.semesterId,
          category: parsed.data.category,
          academicYear: parsed.data.academicYear,
          examType: parsed.data.examType,
          originalFilename: sanitizeFilename(req.file.originalname),
          fileSize: req.file.size,
          mimeType: 'application/pdf',
          uploadedBy: req.profile!.id,
          contentBase64: req.file.buffer.toString('base64'),
        });
        res.status(201).json({ material: created });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to upload material.';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.put('/api/admin/materials/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }
    const parsed = materialUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid material details.' });
      return;
    }
    try {
      const updated = await updateMaterialMetadata(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Material not found.' });
        return;
      }
      res.json({ material: updated });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update material.';
      res.status(500).json({ error: msg });
    }
  });

  app.put(
    '/api/admin/materials/:id/file',
    requireAuth,
    requireAdmin,
    handleUploadSingle,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid material ID.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Please select a replacement PDF file.' });
        return;
      }
      if (!isPdfBuffer(req.file.buffer)) {
        res.status(400).json({ error: 'The uploaded file is not a valid PDF document.' });
        return;
      }
      try {
        const updated = await replaceMaterialFile(
          id,
          sanitizeFilename(req.file.originalname),
          req.file.size,
          req.file.buffer.toString('base64'),
        );
        if (!updated) {
          res.status(404).json({ error: 'Material not found.' });
          return;
        }
        res.json({ material: updated });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to replace PDF file.';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.delete('/api/admin/materials/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }
    try {
      const deleted = await deleteMaterial(id);
      if (!deleted) {
        res.status(404).json({ error: 'Material not found.' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete material.';
      res.status(500).json({ error: msg });
    }
  });

  // Return JSON 404 for unknown API endpoints
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite dev server or production static assets
  const isProd = process.env['NODE_ENV'] === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`CodeCampus server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CodeCampus server:', err);
  process.exit(1);
});
