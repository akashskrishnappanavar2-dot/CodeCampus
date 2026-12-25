export type UserRole = 'admin' | 'student';

export type MaterialCategory =
  | 'Notes'
  | 'Question Paper'
  | 'Assignment'
  | 'Practical Record'
  | 'Lab Manual'
  | 'Other';

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  'Notes',
  'Question Paper',
  'Assignment',
  'Practical Record',
  'Lab Manual',
  'Other',
];

export const EXAM_TYPES: string[] = [
  'Semester End Exam',
  'Internal Assessment 1',
  'Internal Assessment 2',
  'Model Question Paper',
  'Supplementary Exam',
  'Other',
];

export interface Profile {
  id: number;
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Semester {
  id: number;
  semesterName: string;
  sortOrder: number;
  createdAt: string;
  subjectCount?: number;
  materialCount?: number;
}

export interface Subject {
  id: number;
  subjectName: string;
  subjectCode: string;
  semesterId: number;
  semesterName?: string;
  createdAt: string;
  materialCount?: number;
}

export interface MaterialItem {
  id: number;
  title: string;
  description: string;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  semesterId: number;
  semesterName: string;
  category: MaterialCategory;
  academicYear: string;
  examType: string;
  originalFilename: string;
  fileSize: number;
  mimeType: string;
  downloadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicStats {
  totalMaterials: number;
  totalQuestionPapers: number;
  totalNotes: number;
  totalAssignments: number;
  totalPracticals: number;
  totalDownloads: number;
  totalSemesters: number;
  totalSubjects: number;
}

export interface AdminStats extends PublicStats {
  totalStudents: number;
}

export interface StudentSummary extends Profile {
  downloadCount: number;
}

export interface DownloadActivity {
  id: number;
  materialId: number;
  materialTitle: string;
  category: string;
  studentName: string;
  studentEmail: string;
  downloadedAt: string;
}

export interface PublicConfig {
  collegeName: string;
  appName: string;
  tagline: string;
  domainRestrictionActive: boolean;
  allowedDomainsHint: string[];
  domainSource: 'env' | 'settings' | 'none';
}
