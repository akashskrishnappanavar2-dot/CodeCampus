import { authFetch } from '../lib/firebase.ts';
import type {
  AdminStats,
  DownloadActivity,
  MaterialCategory,
  MaterialItem,
  Profile,
  PublicConfig,
  PublicStats,
  Semester,
  StudentSummary,
  Subject,
} from '../types.ts';

async function readJson<T>(res: Response): Promise<T> {
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const errMsg =
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      typeof (payload as { error: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return payload as T;
}

export async function getPublicConfig(): Promise<PublicConfig> {
  const res = await fetch('/api/public/config');
  return readJson<PublicConfig>(res);
}

export async function getPublicStats(): Promise<PublicStats> {
  const res = await authFetch('/api/public/stats');
  return readJson<PublicStats>(res);
}

export async function getSemesters(): Promise<Semester[]> {
  const res = await authFetch('/api/semesters');
  const data = await readJson<{ semesters: Semester[] }>(res);
  return data.semesters;
}

export async function getSubjects(semesterId?: number): Promise<Subject[]> {
  const url = semesterId ? `/api/subjects?semesterId=${semesterId}` : '/api/subjects';
  const res = await authFetch(url);
  const data = await readJson<{ subjects: Subject[] }>(res);
  return data.subjects;
}

export interface MaterialQueryParams {
  search?: string;
  semesterId?: number;
  subjectId?: number;
  category?: string;
  academicYear?: string;
  examType?: string;
  sort?: 'newest' | 'oldest' | 'downloads' | 'title';
  limit?: number;
}

export async function getMaterials(
  params: MaterialQueryParams = {},
): Promise<MaterialItem[]> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.semesterId) qs.set('semesterId', String(params.semesterId));
  if (params.subjectId) qs.set('subjectId', String(params.subjectId));
  if (params.category && params.category !== 'All') qs.set('category', params.category);
  if (params.academicYear && params.academicYear !== 'All') {
    qs.set('academicYear', params.academicYear);
  }
  if (params.examType && params.examType !== 'All') {
    qs.set('examType', params.examType);
  }
  if (params.sort) qs.set('sort', params.sort);
  if (params.limit) qs.set('limit', String(params.limit));

  const queryString = qs.toString();
  const res = await authFetch(`/api/materials${queryString ? `?${queryString}` : ''}`);
  const data = await readJson<{ materials: MaterialItem[] }>(res);
  return data.materials;
}

export async function getMyProfile(): Promise<Profile> {
  const res = await authFetch('/api/auth/me');
  const data = await readJson<{ profile: Profile }>(res);
  return data.profile;
}

export interface PersonalDownloadItem {
  id: number;
  materialId: number;
  materialTitle: string;
  category: string;
  semesterName: string;
  subjectName: string;
  downloadedAt: string;
}

export async function getMyDownloads(): Promise<PersonalDownloadItem[]> {
  const res = await authFetch('/api/student/downloads');
  const data = await readJson<{ downloads: PersonalDownloadItem[] }>(res);
  return data.downloads;
}

export async function fetchMaterialPdfBlob(
  materialId: number,
  mode: 'preview' | 'download',
): Promise<{ blob: Blob; filename: string }> {
  const res = await authFetch(`/api/materials/${materialId}/file?mode=${mode}`);
  if (!res.ok) {
    let msg = 'Could not load PDF file.';
    try {
      const json = (await res.json()) as { error?: string };
      if (json.error) msg = json.error;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  return {
    blob,
    filename: match?.[1] || 'document.pdf',
  };
}

export async function triggerAuthenticatedDownload(
  material: Pick<MaterialItem, 'id' | 'originalFilename'>,
): Promise<void> {
  const { blob, filename } = await fetchMaterialPdfBlob(material.id, 'download');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename || material.originalFilename || 'document.pdf';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// Admin API
export interface AdminOverviewResponse {
  stats: AdminStats;
  students: StudentSummary[];
  recentActivity: DownloadActivity[];
  domainPolicy: {
    domains: string[];
    source: 'env' | 'settings' | 'none';
  };
}

export async function getAdminOverview(): Promise<AdminOverviewResponse> {
  const res = await authFetch('/api/admin/overview');
  return readJson<AdminOverviewResponse>(res);
}

export async function updateAllowedDomains(allowedDomains: string) {
  const res = await authFetch('/api/admin/settings/domains', {
    method: 'PUT',
    body: JSON.stringify({ allowedDomains }),
  });
  return readJson<{
    savedDomains: string[];
    effective: { domains: string[]; source: 'env' | 'settings' | 'none' };
  }>(res);
}

export async function createSemesterApi(semesterName: string, sortOrder?: number) {
  const res = await authFetch('/api/admin/semesters', {
    method: 'POST',
    body: JSON.stringify({ semesterName, sortOrder }),
  });
  return readJson<{ semester: Semester }>(res);
}

export async function updateSemesterApi(id: number, semesterName: string) {
  const res = await authFetch(`/api/admin/semesters/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ semesterName }),
  });
  return readJson<{ semester: Semester }>(res);
}

export async function deleteSemesterApi(id: number) {
  const res = await authFetch(`/api/admin/semesters/${id}`, {
    method: 'DELETE',
  });
  return readJson<{ deletedId: number }>(res);
}

export async function createSubjectApi(
  subjectName: string,
  semesterId: number,
  subjectCode: string,
) {
  const res = await authFetch('/api/admin/subjects', {
    method: 'POST',
    body: JSON.stringify({ subjectName, semesterId, subjectCode }),
  });
  return readJson<{ subject: Subject }>(res);
}

export async function updateSubjectApi(
  id: number,
  data: { subjectName?: string; subjectCode?: string; semesterId?: number },
) {
  const res = await authFetch(`/api/admin/subjects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return readJson<{ subject: Subject }>(res);
}

export async function deleteSubjectApi(id: number) {
  const res = await authFetch(`/api/admin/subjects/${id}`, {
    method: 'DELETE',
  });
  return readJson<{ deletedId: number }>(res);
}

export async function uploadMaterialApi(input: {
  title: string;
  description: string;
  semesterId: number;
  subjectId: number;
  category: MaterialCategory;
  academicYear: string;
  examType: string;
  file: File;
}) {
  const formData = new FormData();
  formData.append('title', input.title);
  formData.append('description', input.description);
  formData.append('semesterId', String(input.semesterId));
  formData.append('subjectId', String(input.subjectId));
  formData.append('category', input.category);
  formData.append('academicYear', input.academicYear);
  formData.append('examType', input.examType);
  formData.append('file', input.file);

  const res = await authFetch('/api/admin/materials', {
    method: 'POST',
    body: formData,
  });
  return readJson<{ material: MaterialItem }>(res);
}

export async function updateMaterialApi(
  id: number,
  data: {
    title?: string;
    description?: string;
    semesterId?: number;
    subjectId?: number;
    category?: MaterialCategory;
    academicYear?: string;
    examType?: string;
  },
) {
  const res = await authFetch(`/api/admin/materials/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return readJson<{ material: MaterialItem }>(res);
}

export async function replaceMaterialFileApi(id: number, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await authFetch(`/api/admin/materials/${id}/file`, {
    method: 'PUT',
    body: formData,
  });
  return readJson<{ material: MaterialItem }>(res);
}

export async function deleteMaterialApi(id: number) {
  const res = await authFetch(`/api/admin/materials/${id}`, {
    method: 'DELETE',
  });
  return readJson<{ deletedId: number }>(res);
}
