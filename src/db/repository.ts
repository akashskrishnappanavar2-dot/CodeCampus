import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appSettings,
  downloads,
  materialFiles,
  materials,
  profiles,
  semesters,
  subjects,
} from './schema.ts';

const DEFAULT_SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
];

const ALLOWED_DOMAINS_KEY = 'allowed_email_domains';

let semesterSeededPromise: Promise<void> | null = null;

export function getAdminEmail(): string {
  const configured = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
  return configured || 'akashskrishnappanavar2@gmail.com';
}

export function parseDomainList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
        .filter((d) => d.length > 0 && d.includes('.')),
    ),
  );
}

export async function getEffectiveAllowedDomains(): Promise<{
  domains: string[];
  source: 'env' | 'settings' | 'none';
}> {
  const envRaw = process.env['ALLOWED_EMAIL_DOMAINS']?.trim();
  if (envRaw) {
    const parsed = parseDomainList(envRaw);
    if (parsed.length > 0) {
      return { domains: parsed, source: 'env' };
    }
  }

  try {
    const rows = await db
      .select({ value: appSettings.value })
      .from(appSettings)
      .where(eq(appSettings.key, ALLOWED_DOMAINS_KEY))
      .limit(1);
    const dbDomains = parseDomainList(rows[0]?.value);
    if (dbDomains.length > 0) {
      return { domains: dbDomains, source: 'settings' };
    }
    return { domains: [], source: 'none' };
  } catch (error) {
    console.error('Failed to read allowed domains setting:', error);
    return { domains: [], source: 'none' };
  }
}

export async function setAllowedDomainsSetting(rawDomains: string): Promise<string[]> {
  const normalized = parseDomainList(rawDomains);
  const value = normalized.join(',');
  try {
    await db
      .insert(appSettings)
      .values({ key: ALLOWED_DOMAINS_KEY, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value, updatedAt: new Date() },
      });
    return normalized;
  } catch (error) {
    console.error('Failed to update allowed domains setting:', error);
    throw new Error('Could not save email domain settings.', { cause: error });
  }
}

export async function ensureDefaultSemesters(): Promise<void> {
  if (semesterSeededPromise) {
    return semesterSeededPromise;
  }
  semesterSeededPromise = (async () => {
    try {
      const existing = await db.select({ id: semesters.id }).from(semesters).limit(1);
      if (existing.length > 0) return;

      for (let i = 0; i < DEFAULT_SEMESTERS.length; i++) {
        await db
          .insert(semesters)
          .values({
            semesterName: DEFAULT_SEMESTERS[i],
            sortOrder: i + 1,
          })
          .onConflictDoNothing({ target: semesters.semesterName });
      }
    } catch (error) {
      semesterSeededPromise = null;
      console.error('Failed to seed default semesters:', error);
      throw new Error('Could not initialize semesters.', { cause: error });
    }
  })();
  return semesterSeededPromise;
}

export async function getOrCreateProfile(
  uid: string,
  email: string,
  fullName: string,
) {
  const normalizedEmail = email.trim().toLowerCase();
  const isAdmin = normalizedEmail === getAdminEmail();
  const resolvedRole = isAdmin ? 'admin' : 'student';
  const cleanName = fullName.trim() || normalizedEmail.split('@')[0] || 'Student';

  try {
    const existing = await db
      .select()
      .from(profiles)
      .where(or(eq(profiles.uid, uid), eq(profiles.email, normalizedEmail)))
      .limit(1);

    if (existing[0]) {
      const [updated] = await db
        .update(profiles)
        .set({
          uid,
          email: normalizedEmail,
          fullName: existing[0].fullName || cleanName,
          role: resolvedRole,
        })
        .where(eq(profiles.id, existing[0].id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(profiles)
      .values({
        uid,
        email: normalizedEmail,
        fullName: cleanName,
        role: resolvedRole,
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email: normalizedEmail,
          role: resolvedRole,
        },
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database profile upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listSemesters() {
  await ensureDefaultSemesters();
  try {
    const semesterRows = await db
      .select()
      .from(semesters)
      .orderBy(asc(semesters.sortOrder), asc(semesters.id));

    const subjectCounts = await db
      .select({
        semesterId: subjects.semesterId,
        total: count(subjects.id),
      })
      .from(subjects)
      .groupBy(subjects.semesterId);

    const materialCounts = await db
      .select({
        semesterId: materials.semesterId,
        total: count(materials.id),
      })
      .from(materials)
      .groupBy(materials.semesterId);

    const subMap = new Map(subjectCounts.map((r) => [r.semesterId, Number(r.total)]));
    const matMap = new Map(materialCounts.map((r) => [r.semesterId, Number(r.total)]));

    return semesterRows.map((s) => ({
      ...s,
      subjectCount: subMap.get(s.id) ?? 0,
      materialCount: matMap.get(s.id) ?? 0,
    }));
  } catch (error) {
    console.error('Failed to list semesters:', error);
    throw new Error('Could not load semesters.', { cause: error });
  }
}

export async function createSemester(semesterName: string, sortOrder: number) {
  try {
    const [created] = await db
      .insert(semesters)
      .values({ semesterName: semesterName.trim(), sortOrder })
      .returning();
    return created;
  } catch (error) {
    console.error('Failed to create semester:', error);
    throw new Error('Could not create semester. It may already exist.', { cause: error });
  }
}

export async function updateSemester(id: number, semesterName: string, sortOrder?: number) {
  try {
    const values: { semesterName: string; sortOrder?: number } = {
      semesterName: semesterName.trim(),
    };
    if (typeof sortOrder === 'number') {
      values.sortOrder = sortOrder;
    }
    const [updated] = await db
      .update(semesters)
      .set(values)
      .where(eq(semesters.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Failed to update semester:', error);
    throw new Error('Could not update semester.', { cause: error });
  }
}

export async function deleteSemester(id: number) {
  try {
    const [deleted] = await db
      .delete(semesters)
      .where(eq(semesters.id, id))
      .returning({ id: semesters.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Failed to delete semester:', error);
    throw new Error('Could not delete semester.', { cause: error });
  }
}

export async function listSubjects(semesterId?: number) {
  await ensureDefaultSemesters();
  try {
    const baseQuery = db
      .select({
        id: subjects.id,
        subjectName: subjects.subjectName,
        subjectCode: subjects.subjectCode,
        semesterId: subjects.semesterId,
        semesterName: semesters.semesterName,
        createdAt: subjects.createdAt,
      })
      .from(subjects)
      .innerJoin(semesters, eq(subjects.semesterId, semesters.id));

    const rows =
      typeof semesterId === 'number'
        ? await baseQuery
            .where(eq(subjects.semesterId, semesterId))
            .orderBy(asc(subjects.subjectName))
        : await baseQuery.orderBy(asc(semesters.sortOrder), asc(subjects.subjectName));

    const matCounts = await db
      .select({
        subjectId: materials.subjectId,
        total: count(materials.id),
      })
      .from(materials)
      .groupBy(materials.subjectId);
    const matMap = new Map(matCounts.map((r) => [r.subjectId, Number(r.total)]));

    return rows.map((r) => ({
      ...r,
      materialCount: matMap.get(r.id) ?? 0,
    }));
  } catch (error) {
    console.error('Failed to list subjects:', error);
    throw new Error('Could not load subjects.', { cause: error });
  }
}

export async function createSubject(
  subjectName: string,
  semesterId: number,
  subjectCode = '',
) {
  try {
    const [created] = await db
      .insert(subjects)
      .values({
        subjectName: subjectName.trim(),
        subjectCode: subjectCode.trim(),
        semesterId,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Failed to create subject:', error);
    throw new Error('Could not add subject. It may already exist for this semester.', {
      cause: error,
    });
  }
}

export async function updateSubject(
  id: number,
  data: { subjectName?: string; subjectCode?: string; semesterId?: number },
) {
  try {
    const values: Partial<typeof subjects.$inferInsert> = {};
    if (data.subjectName !== undefined) values.subjectName = data.subjectName.trim();
    if (data.subjectCode !== undefined) values.subjectCode = data.subjectCode.trim();
    if (data.semesterId !== undefined) values.semesterId = data.semesterId;

    const [updated] = await db
      .update(subjects)
      .set(values)
      .where(eq(subjects.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Failed to update subject:', error);
    throw new Error('Could not update subject.', { cause: error });
  }
}

export async function deleteSubject(id: number) {
  try {
    const [deleted] = await db
      .delete(subjects)
      .where(eq(subjects.id, id))
      .returning({ id: subjects.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Failed to delete subject:', error);
    throw new Error('Could not delete subject.', { cause: error });
  }
}

export interface MaterialFilters {
  search?: string;
  semesterId?: number;
  subjectId?: number;
  category?: string;
  academicYear?: string;
  examType?: string;
  sort?: 'newest' | 'oldest' | 'downloads' | 'title';
  limit?: number;
}

export async function listMaterials(filters: MaterialFilters = {}) {
  await ensureDefaultSemesters();
  try {
    const conditions = [];

    if (typeof filters.semesterId === 'number') {
      conditions.push(eq(materials.semesterId, filters.semesterId));
    }
    if (typeof filters.subjectId === 'number') {
      conditions.push(eq(materials.subjectId, filters.subjectId));
    }
    if (filters.category && filters.category !== 'All') {
      conditions.push(eq(materials.category, filters.category));
    }
    if (filters.academicYear && filters.academicYear !== 'All') {
      conditions.push(eq(materials.academicYear, filters.academicYear));
    }
    if (filters.examType && filters.examType !== 'All') {
      conditions.push(eq(materials.examType, filters.examType));
    }
    if (filters.search && filters.search.trim().length > 0) {
      const pattern = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(materials.title, pattern),
          ilike(materials.description, pattern),
          ilike(materials.category, pattern),
          ilike(materials.academicYear, pattern),
          ilike(subjects.subjectName, pattern),
          ilike(subjects.subjectCode, pattern),
          ilike(semesters.semesterName, pattern),
        ),
      );
    }

    let orderClause = desc(materials.createdAt);
    switch (filters.sort) {
      case 'oldest':
        orderClause = asc(materials.createdAt);
        break;
      case 'downloads':
        orderClause = desc(materials.downloadCount);
        break;
      case 'title':
        orderClause = asc(materials.title);
        break;
      default:
        orderClause = desc(materials.createdAt);
    }

    const base = db
      .select({
        id: materials.id,
        title: materials.title,
        description: materials.description,
        subjectId: materials.subjectId,
        subjectName: subjects.subjectName,
        subjectCode: subjects.subjectCode,
        semesterId: materials.semesterId,
        semesterName: semesters.semesterName,
        category: materials.category,
        academicYear: materials.academicYear,
        examType: materials.examType,
        originalFilename: materials.originalFilename,
        fileSize: materials.fileSize,
        mimeType: materials.mimeType,
        downloadCount: materials.downloadCount,
        createdAt: materials.createdAt,
        updatedAt: materials.updatedAt,
      })
      .from(materials)
      .innerJoin(subjects, eq(materials.subjectId, subjects.id))
      .innerJoin(semesters, eq(materials.semesterId, semesters.id));

    const filtered =
      conditions.length > 0 ? base.where(and(...conditions)) : base;

    const ordered = filtered.orderBy(orderClause);

    return filters.limit && filters.limit > 0
      ? await ordered.limit(filters.limit)
      : await ordered;
  } catch (error) {
    console.error('Failed to list materials:', error);
    throw new Error('Could not load study materials.', { cause: error });
  }
}

export async function createMaterialWithFile(data: {
  title: string;
  description: string;
  subjectId: number;
  semesterId: number;
  category: string;
  academicYear: string;
  examType: string;
  originalFilename: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: number;
  contentBase64: string;
}) {
  try {
    return await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(materials)
        .values({
          title: data.title.trim(),
          description: data.description.trim(),
          subjectId: data.subjectId,
          semesterId: data.semesterId,
          category: data.category,
          academicYear: data.academicYear.trim(),
          examType: data.examType.trim(),
          originalFilename: data.originalFilename,
          fileSize: data.fileSize,
          mimeType: data.mimeType,
          uploadedBy: data.uploadedBy,
        })
        .returning();

      await tx.insert(materialFiles).values({
        materialId: created.id,
        contentBase64: data.contentBase64,
      });

      return created;
    });
  } catch (error) {
    console.error('Failed to save material and file:', error);
    throw new Error('Could not upload study material.', { cause: error });
  }
}

export async function updateMaterialMetadata(
  id: number,
  data: {
    title?: string;
    description?: string;
    subjectId?: number;
    semesterId?: number;
    category?: string;
    academicYear?: string;
    examType?: string;
  },
) {
  try {
    const values: Partial<typeof materials.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (data.title !== undefined) values.title = data.title.trim();
    if (data.description !== undefined) values.description = data.description.trim();
    if (data.subjectId !== undefined) values.subjectId = data.subjectId;
    if (data.semesterId !== undefined) values.semesterId = data.semesterId;
    if (data.category !== undefined) values.category = data.category;
    if (data.academicYear !== undefined) values.academicYear = data.academicYear.trim();
    if (data.examType !== undefined) values.examType = data.examType.trim();

    const [updated] = await db
      .update(materials)
      .set(values)
      .where(eq(materials.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Failed to update material metadata:', error);
    throw new Error('Could not update material.', { cause: error });
  }
}

export async function replaceMaterialFile(
  materialId: number,
  originalFilename: string,
  fileSize: number,
  contentBase64: string,
) {
  try {
    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(materials)
        .set({
          originalFilename,
          fileSize,
          mimeType: 'application/pdf',
          updatedAt: new Date(),
        })
        .where(eq(materials.id, materialId))
        .returning();

      if (!updated) return null;

      await tx
        .insert(materialFiles)
        .values({ materialId, contentBase64 })
        .onConflictDoUpdate({
          target: materialFiles.materialId,
          set: { contentBase64 },
        });

      return updated;
    });
  } catch (error) {
    console.error('Failed to replace PDF file:', error);
    throw new Error('Could not replace PDF file.', { cause: error });
  }
}

export async function deleteMaterial(id: number) {
  try {
    const [deleted] = await db
      .delete(materials)
      .where(eq(materials.id, id))
      .returning({ id: materials.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Failed to delete material:', error);
    throw new Error('Could not delete material.', { cause: error });
  }
}

export async function getMaterialFile(materialId: number) {
  try {
    const rows = await db
      .select({
        id: materials.id,
        title: materials.title,
        originalFilename: materials.originalFilename,
        mimeType: materials.mimeType,
        fileSize: materials.fileSize,
        contentBase64: materialFiles.contentBase64,
      })
      .from(materials)
      .innerJoin(materialFiles, eq(materialFiles.materialId, materials.id))
      .where(eq(materials.id, materialId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to load PDF file:', error);
    throw new Error('Could not retrieve PDF file.', { cause: error });
  }
}

export async function recordMaterialDownload(materialId: number, studentId: number) {
  try {
    await db.transaction(async (tx) => {
      await tx.insert(downloads).values({ materialId, studentId });
      await tx
        .update(materials)
        .set({ downloadCount: sql`${materials.downloadCount} + 1` })
        .where(eq(materials.id, materialId));
    });
  } catch (error) {
    console.error('Failed to record download:', error);
  }
}

export async function getPublicStats() {
  await ensureDefaultSemesters();
  try {
    const allMats = await db
      .select({
        category: materials.category,
        downloadCount: materials.downloadCount,
      })
      .from(materials);

    const [semCount] = await db.select({ total: count(semesters.id) }).from(semesters);
    const [subCount] = await db.select({ total: count(subjects.id) }).from(subjects);

    let totalQuestionPapers = 0;
    let totalNotes = 0;
    let totalAssignments = 0;
    let totalPracticals = 0;
    let totalDownloads = 0;

    for (const m of allMats) {
      totalDownloads += m.downloadCount;
      if (m.category === 'Question Paper') totalQuestionPapers++;
      else if (m.category === 'Notes') totalNotes++;
      else if (m.category === 'Assignment') totalAssignments++;
      else if (m.category === 'Practical Record' || m.category === 'Lab Manual')
        totalPracticals++;
    }

    return {
      totalMaterials: allMats.length,
      totalQuestionPapers,
      totalNotes,
      totalAssignments,
      totalPracticals,
      totalDownloads,
      totalSemesters: Number(semCount?.total ?? 0),
      totalSubjects: Number(subCount?.total ?? 0),
    };
  } catch (error) {
    console.error('Failed to compute stats:', error);
    throw new Error('Could not load library statistics.', { cause: error });
  }
}

export async function getAdminOverview() {
  try {
    const stats = await getPublicStats();
    const [studentCount] = await db
      .select({ total: count(profiles.id) })
      .from(profiles)
      .where(eq(profiles.role, 'student'));

    const allProfiles = await db
      .select()
      .from(profiles)
      .orderBy(desc(profiles.createdAt));

    const dlCounts = await db
      .select({
        studentId: downloads.studentId,
        total: count(downloads.id),
      })
      .from(downloads)
      .groupBy(downloads.studentId);
    const dlMap = new Map(dlCounts.map((r) => [r.studentId, Number(r.total)]));

    const recentActivity = await db
      .select({
        id: downloads.id,
        materialId: downloads.materialId,
        materialTitle: materials.title,
        category: materials.category,
        studentName: profiles.fullName,
        studentEmail: profiles.email,
        downloadedAt: downloads.downloadedAt,
      })
      .from(downloads)
      .innerJoin(materials, eq(downloads.materialId, materials.id))
      .leftJoin(profiles, eq(downloads.studentId, profiles.id))
      .orderBy(desc(downloads.downloadedAt))
      .limit(30);

    return {
      stats: {
        ...stats,
        totalStudents: Number(studentCount?.total ?? 0),
      },
      students: allProfiles.map((p) => ({
        ...p,
        downloadCount: dlMap.get(p.id) ?? 0,
      })),
      recentActivity: recentActivity.map((a) => ({
        ...a,
        studentName: a.studentName || 'Unknown',
        studentEmail: a.studentEmail || '',
      })),
    };
  } catch (error) {
    console.error('Failed to load admin overview:', error);
    throw new Error('Could not load admin dashboard data.', { cause: error });
  }
}

export async function getStudentDownloads(profileId: number) {
  try {
    return await db
      .select({
        id: downloads.id,
        materialId: downloads.materialId,
        materialTitle: materials.title,
        category: materials.category,
        semesterName: semesters.semesterName,
        subjectName: subjects.subjectName,
        downloadedAt: downloads.downloadedAt,
      })
      .from(downloads)
      .innerJoin(materials, eq(downloads.materialId, materials.id))
      .innerJoin(semesters, eq(materials.semesterId, semesters.id))
      .innerJoin(subjects, eq(materials.subjectId, subjects.id))
      .where(eq(downloads.studentId, profileId))
      .orderBy(desc(downloads.downloadedAt))
      .limit(20);
  } catch (error) {
    console.error('Failed to load personal downloads:', error);
    throw new Error('Could not load download history.', { cause: error });
  }
}
