import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').notNull().default('student'), // 'admin' | 'student'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const semesters = pgTable('semesters', {
  id: serial('id').primaryKey(),
  semesterName: text('semester_name').notNull().unique(),
  sortOrder: integer('sort_order').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const subjects = pgTable(
  'subjects',
  {
    id: serial('id').primaryKey(),
    subjectName: text('subject_name').notNull(),
    subjectCode: text('subject_code').notNull().default(''),
    semesterId: integer('semester_id')
      .notNull()
      .references(() => semesters.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('subjects_semester_name_idx').on(table.semesterId, table.subjectName),
  ],
);

export const materials = pgTable('materials', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  subjectId: integer('subject_id')
    .notNull()
    .references(() => subjects.id, { onDelete: 'cascade' }),
  semesterId: integer('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'cascade' }),
  category: text('category').notNull(), // 'Notes' | 'Question Paper' | 'Assignment' | 'Practical Record' | 'Lab Manual' | 'Other'
  academicYear: text('academic_year').notNull().default(''),
  examType: text('exam_type').notNull().default(''),
  originalFilename: text('original_filename').notNull(),
  fileSize: integer('file_size').notNull(),
  mimeType: text('mime_type').notNull().default('application/pdf'),
  uploadedBy: integer('uploaded_by').references(() => profiles.id, {
    onDelete: 'set null',
  }),
  downloadCount: integer('download_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const materialFiles = pgTable('material_files', {
  id: serial('id').primaryKey(),
  materialId: integer('material_id')
    .notNull()
    .unique()
    .references(() => materials.id, { onDelete: 'cascade' }),
  contentBase64: text('content_base64').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const downloads = pgTable('downloads', {
  id: serial('id').primaryKey(),
  materialId: integer('material_id')
    .notNull()
    .references(() => materials.id, { onDelete: 'cascade' }),
  studentId: integer('student_id').references(() => profiles.id, {
    onDelete: 'set null',
  }),
  downloadedAt: timestamp('downloaded_at').defaultNow().notNull(),
});

export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const semestersRelations = relations(semesters, ({ many }) => ({
  subjects: many(subjects),
  materials: many(materials),
}));

export const subjectsRelations = relations(subjects, ({ one, many }) => ({
  semester: one(semesters, {
    fields: [subjects.semesterId],
    references: [semesters.id],
  }),
  materials: many(materials),
}));

export const materialsRelations = relations(materials, ({ one, many }) => ({
  semester: one(semesters, {
    fields: [materials.semesterId],
    references: [semesters.id],
  }),
  subject: one(subjects, {
    fields: [materials.subjectId],
    references: [subjects.id],
  }),
  uploader: one(profiles, {
    fields: [materials.uploadedBy],
    references: [profiles.id],
  }),
  downloads: many(downloads),
}));

export const downloadsRelations = relations(downloads, ({ one }) => ({
  material: one(materials, {
    fields: [downloads.materialId],
    references: [materials.id],
  }),
  student: one(profiles, {
    fields: [downloads.studentId],
    references: [profiles.id],
  }),
}));
