import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FolderOpen,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  EXAM_TYPES,
  MATERIAL_CATEGORIES,
  type MaterialCategory,
  type MaterialItem,
  type Semester,
  type Subject,
} from '../types.ts';
import {
  createSemesterApi,
  createSubjectApi,
  deleteMaterialApi,
  deleteSemesterApi,
  deleteSubjectApi,
  getAdminOverview,
  replaceMaterialFileApi,
  updateAllowedDomains,
  updateMaterialApi,
  updateSemesterApi,
  updateSubjectApi,
  uploadMaterialApi,
  type AdminOverviewResponse,
} from '../services/api.ts';
import { useToast } from '../context/ToastContext.tsx';
import { formatDate, formatDateTime, formatFileSize } from '../utils/format.ts';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { EmptyState } from '../components/EmptyState.tsx';

type AdminTab = 'overview' | 'upload' | 'materials' | 'curriculum' | 'students';

interface AdminDashboardPageProps {
  semesters: Semester[];
  subjects: Subject[];
  materials: MaterialItem[];
  onDataChanged: () => Promise<void>;
  onPreview: (material: MaterialItem) => void;
  onDownload: (material: MaterialItem) => void;
}

const MAX_PDF_SIZE = 15 * 1024 * 1024;

export function AdminDashboardPage({
  semesters,
  subjects,
  materials,
  onDataChanged,
  onPreview,
  onDownload,
}: AdminDashboardPageProps) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Upload form state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadSemId, setUploadSemId] = useState<number | ''>('');
  const [uploadSubId, setUploadSubId] = useState<number | ''>('');
  const [uploadCategory, setUploadCategory] = useState<MaterialCategory>('Notes');
  const [uploadYear, setUploadYear] = useState('');
  const [uploadExamType, setUploadExamType] = useState('Semester End Exam');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Manage materials state
  const [matSearch, setMatSearch] = useState('');
  const [editingMaterial, setEditingMaterial] = useState<MaterialItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editSemId, setEditSemId] = useState<number>(0);
  const [editSubId, setEditSubId] = useState<number>(0);
  const [editCategory, setEditCategory] = useState<MaterialCategory>('Notes');
  const [editYear, setEditYear] = useState('');
  const [editExamType, setEditExamType] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [replacingId, setReplacingId] = useState<number | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<number | null>(null);

  // Curriculum state
  const [newSemName, setNewSemName] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubSemId, setNewSubSemId] = useState<number | ''>('');
  const [editingSem, setEditingSem] = useState<Semester | null>(null);
  const [editSemName, setEditSemName] = useState('');
  const [editingSub, setEditingSub] = useState<Subject | null>(null);
  const [editSubName, setEditSubName] = useState('');
  const [editSubCode, setEditSubCode] = useState('');
  const [editSubSemId, setEditSubSemId] = useState<number>(0);

  // Domain setting state
  const [domainsInput, setDomainsInput] = useState('');
  const [savingDomains, setSavingDomains] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'material' | 'semester' | 'subject';
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await getAdminOverview();
      setOverview(data);
      setDomainsInput(data.domainPolicy.domains.join(', '));
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to load admin statistics.',
        'error',
      );
    } finally {
      setLoadingOverview(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (uploadSemId === '' && semesters[0]) {
      setUploadSemId(semesters[0].id);
    }
    if (newSubSemId === '' && semesters[0]) {
      setNewSubSemId(semesters[0].id);
    }
  }, [semesters, uploadSemId, newSubSemId]);

  const uploadSubjects = useMemo(() => {
    if (uploadSemId === '') return [];
    return subjects.filter((s) => s.semesterId === uploadSemId);
  }, [subjects, uploadSemId]);

  const editSubjects = useMemo(() => {
    return subjects.filter((s) => s.semesterId === editSemId);
  }, [subjects, editSemId]);

  useEffect(() => {
    if (uploadSubjects.length > 0 && !uploadSubjects.some((s) => s.id === uploadSubId)) {
      setUploadSubId(uploadSubjects[0].id);
    } else if (uploadSubjects.length === 0) {
      setUploadSubId('');
    }
  }, [uploadSubjects, uploadSubId]);

  const filteredMaterials = useMemo(() => {
    const q = matSearch.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter((m) =>
      `${m.title} ${m.subjectName} ${m.semesterName} ${m.category} ${m.academicYear}`
        .toLowerCase()
        .includes(q),
    );
  }, [materials, matSearch]);

  const validatePdf = (file: File | null): string | null => {
    if (!file) return 'Please choose a PDF file.';
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return 'Only PDF documents (.pdf) are allowed.';
    }
    if (file.size > MAX_PDF_SIZE) {
      return 'File size must be 15 MB or smaller.';
    }
    return null;
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      showToast('Please enter a document title.', 'error');
      return;
    }
    if (!uploadSemId || !uploadSubId) {
      showToast('Please select a semester and subject first.', 'error');
      return;
    }
    const fileError = validatePdf(uploadFile);
    if (fileError) {
      showToast(fileError, 'error');
      return;
    }

    setUploading(true);
    try {
      await uploadMaterialApi({
        title: uploadTitle.trim(),
        description: uploadDesc.trim(),
        semesterId: Number(uploadSemId),
        subjectId: Number(uploadSubId),
        category: uploadCategory,
        academicYear: uploadYear.trim(),
        examType: uploadCategory === 'Question Paper' ? uploadExamType : '',
        file: uploadFile!,
      });
      showToast('Study material uploaded successfully.', 'success');
      setUploadTitle('');
      setUploadDesc('');
      setUploadYear('');
      setUploadFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await Promise.all([onDataChanged(), loadOverview()]);
      setTab('materials');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Upload failed.',
        'error',
      );
    } finally {
      setUploading(false);
    }
  };

  const openEditModal = (m: MaterialItem) => {
    setEditingMaterial(m);
    setEditTitle(m.title);
    setEditDesc(m.description);
    setEditSemId(m.semesterId);
    setEditSubId(m.subjectId);
    setEditCategory(m.category);
    setEditYear(m.academicYear);
    setEditExamType(m.examType || 'Semester End Exam');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMaterial) return;
    setSavingEdit(true);
    try {
      await updateMaterialApi(editingMaterial.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
        semesterId: editSemId,
        subjectId: editSubId,
        category: editCategory,
        academicYear: editYear.trim(),
        examType: editCategory === 'Question Paper' ? editExamType : '',
      });
      showToast('Material details updated.', 'success');
      setEditingMaterial(null);
      await Promise.all([onDataChanged(), loadOverview()]);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not update material.',
        'error',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleReplaceFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file || !replaceTargetId) return;
    const err = validatePdf(file);
    if (err) {
      showToast(err, 'error');
      return;
    }
    setReplacingId(replaceTargetId);
    try {
      await replaceMaterialFileApi(replaceTargetId, file);
      showToast('PDF file replaced successfully.', 'success');
      await Promise.all([onDataChanged(), loadOverview()]);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not replace PDF file.',
        'error',
      );
    } finally {
      setReplacingId(null);
      setReplaceTargetId(null);
    }
  };

  const handleAddSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSemName.trim()) return;
    try {
      await createSemesterApi(newSemName.trim());
      setNewSemName('');
      showToast('Semester added.', 'success');
      await Promise.all([onDataChanged(), loadOverview()]);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not add semester.', 'error');
    }
  };

  const handleUpdateSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSem || !editSemName.trim()) return;
    try {
      await updateSemesterApi(editingSem.id, editSemName.trim());
      setEditingSem(null);
      showToast('Semester updated.', 'success');
      await Promise.all([onDataChanged(), loadOverview()]);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update semester.', 'error');
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim() || !newSubSemId) return;
    try {
      await createSubjectApi(newSubName.trim(), Number(newSubSemId), newSubCode.trim());
      setNewSubName('');
      setNewSubCode('');
      showToast('Subject added.', 'success');
      await Promise.all([onDataChanged(), loadOverview()]);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not add subject.', 'error');
    }
  };

  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSub || !editSubName.trim()) return;
    try {
      await updateSubjectApi(editingSub.id, {
        subjectName: editSubName.trim(),
        subjectCode: editSubCode.trim(),
        semesterId: editSubSemId,
      });
      setEditingSub(null);
      showToast('Subject updated.', 'success');
      await Promise.all([onDataChanged(), loadOverview()]);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update subject.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'material') {
        await deleteMaterialApi(deleteTarget.id);
        showToast('Material deleted.', 'success');
      } else if (deleteTarget.kind === 'semester') {
        await deleteSemesterApi(deleteTarget.id);
        showToast('Semester deleted.', 'success');
      } else {
        await deleteSubjectApi(deleteTarget.id);
        showToast('Subject deleted.', 'success');
      }
      setDeleteTarget(null);
      await Promise.all([onDataChanged(), loadOverview()]);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveDomains = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDomains(true);
    try {
      await updateAllowedDomains(domainsInput);
      showToast('Allowed college email domain policy saved.', 'success');
      await loadOverview();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not save settings.', 'error');
    } finally {
      setSavingDomains(false);
    }
  };

  const stats = overview?.stats;

  const tabs: Array<{ key: AdminTab; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'upload', label: 'Upload PDF' },
    { key: 'materials', label: 'Manage Materials' },
    { key: 'curriculum', label: 'Semesters & Subjects' },
    { key: 'students', label: 'Students & Settings' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <input
        ref={replaceInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleReplaceFileSelect}
      />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]">
            Administrator Console
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#142C52] dark:text-white">
            Manage CodeCampus
          </h1>
          <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
            Upload verified PDFs, manage semesters and subjects, and monitor library usage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTab('upload')}
          className="focus-ring inline-flex items-center gap-2 self-start rounded-lg bg-[#2256A5] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1B478A] whitespace-nowrap dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
        >
          <FilePlus2 className="h-4 w-4" />
          Upload New Material
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`focus-ring rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              tab === t.key
                ? 'bg-[#2256A5] text-white dark:bg-[#3776D3]'
                : 'text-[#52627A] hover:bg-slate-100 hover:text-[#17243A] dark:text-[#9FB0C8] dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Materials', value: stats?.totalMaterials ?? 0 },
              { label: 'Question Papers', value: stats?.totalQuestionPapers ?? 0 },
              { label: 'Lecture Notes', value: stats?.totalNotes ?? 0 },
              { label: 'Assignments', value: stats?.totalAssignments ?? 0 },
              { label: 'Total Downloads', value: stats?.totalDownloads ?? 0 },
              { label: 'Students', value: stats?.totalStudents ?? 0 },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13203A]"
              >
                <p className="font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
                  {loadingOverview ? '—' : item.value}
                </p>
                <p className="mt-1 text-xs text-[#52627A] dark:text-[#9FB0C8]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#13203A]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
                Recent Uploads
              </h2>
              <button
                type="button"
                onClick={() => setTab('materials')}
                className="text-sm font-medium text-[#2256A5] hover:underline dark:text-[#7BB0FF]"
              >
                View all
              </button>
            </div>
            <div className="mt-4">
              {materials.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-[#52627A] dark:border-slate-800 dark:text-[#9FB0C8]">
                        <th className="pb-3 pr-4">Title</th>
                        <th className="pb-3 pr-4">Semester / Subject</th>
                        <th className="pb-3 pr-4">Category</th>
                        <th className="pb-3 text-right">Downloads</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {materials.slice(0, 6).map((m) => (
                        <tr key={m.id}>
                          <td className="py-3 pr-4 font-medium text-[#17243A] dark:text-white">
                            {m.title}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#52627A] dark:text-[#9FB0C8]">
                            {m.semesterName} · {m.subjectName}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#52627A] dark:text-[#9FB0C8]">
                            {m.category}
                          </td>
                          <td className="py-3 text-right font-mono text-xs tabular-nums text-[#17243A] dark:text-[#EDF2F9]">
                            {m.downloadCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={<FolderOpen className="h-6 w-6" />}
                  title="Ready to build your digital library"
                  description="First add your college subjects under Semesters & Subjects, then upload your PDF study materials."
                  actionLabel="Add Subjects"
                  onAction={() => setTab('curriculum')}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD TAB */}
      {tab === 'upload' && (
        <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#13203A]">
          <h2 className="font-display text-xl font-semibold text-[#142C52] dark:text-white">
            Upload Study Material (PDF)
          </h2>
          <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
            Only valid PDF files up to 15 MB are accepted. Files are stored securely behind authenticated access.
          </p>

          <form onSubmit={handleUploadSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                Document Title *
              </label>
              <input
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="e.g., Unit 1 — Introduction to Algorithms"
                className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                Description
              </label>
              <textarea
                rows={3}
                value={uploadDesc}
                onChange={(e) => setUploadDesc(e.target.value)}
                placeholder="Brief summary of topics covered in this document..."
                className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                  Semester *
                </label>
                <select
                  required
                  value={uploadSemId}
                  onChange={(e) => setUploadSemId(Number(e.target.value))}
                  className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.semesterName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                  Subject *
                </label>
                {uploadSubjects.length > 0 ? (
                  <select
                    required
                    value={uploadSubId}
                    onChange={(e) => setUploadSubId(Number(e.target.value))}
                    className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                  >
                    {uploadSubjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.subjectName}
                        {sub.subjectCode ? ` (${sub.subjectCode})` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <span>No subjects in this semester yet.</span>
                    <button
                      type="button"
                      onClick={() => setTab('curriculum')}
                      className="font-semibold underline"
                    >
                      Add subject
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                  Category *
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as MaterialCategory)}
                  className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                >
                  {MATERIAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                  Academic Year
                </label>
                <input
                  type="text"
                  value={uploadYear}
                  onChange={(e) => setUploadYear(e.target.value)}
                  placeholder="e.g., 2025-26"
                  className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                />
              </div>
            </div>

            {uploadCategory === 'Question Paper' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                  Examination Type
                </label>
                <select
                  value={uploadExamType}
                  onChange={(e) => setUploadExamType(e.target.value)}
                  className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                >
                  {EXAM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
                PDF File *
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-[#F7F9FC] px-6 py-8 text-center transition-colors hover:border-[#2256A5] dark:border-slate-700 dark:bg-[#0F1B33] dark:hover:border-[#6EA3FF]">
                <Upload className="h-6 w-6 text-[#2256A5] dark:text-[#7BB0FF]" />
                <p className="mt-2 text-sm font-medium text-[#17243A] dark:text-white">
                  {uploadFile ? uploadFile.name : 'Click to select a PDF document'}
                </p>
                <p className="mt-1 font-mono text-xs text-[#52627A] dark:text-[#9FB0C8]">
                  {uploadFile
                    ? formatFileSize(uploadFile.size)
                    : 'application/pdf · Max 15 MB'}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    if (f) {
                      const err = validatePdf(f);
                      if (err) {
                        showToast(err, 'error');
                        e.target.value = '';
                        return;
                      }
                    }
                    setUploadFile(f);
                  }}
                />
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={uploading || uploadSubjects.length === 0}
                className="focus-ring inline-flex items-center gap-2 rounded-lg bg-[#2256A5] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1B478A] disabled:opacity-60 dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading PDF...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Publish Material
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MANAGE MATERIALS TAB */}
      {tab === 'materials' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={matSearch}
              onChange={(e) => setMatSearch(e.target.value)}
              placeholder="Search uploaded materials..."
              className="focus-ring w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#13203A] dark:text-[#EDF2F9]"
            />
          </div>

          {filteredMaterials.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13203A]">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-[#52627A] dark:border-slate-800 dark:text-[#9FB0C8]">
                    <th className="px-5 py-3.5">Document</th>
                    <th className="px-5 py-3.5">Semester &amp; Subject</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5 text-right">Size</th>
                    <th className="px-5 py-3.5 text-right">Downloads</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredMaterials.map((m) => (
                    <tr key={m.id}>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#17243A] dark:text-white">
                          {m.title}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-[#52627A] dark:text-[#9FB0C8]">
                          {m.originalFilename} · {formatDate(m.createdAt)}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#52627A] dark:text-[#9FB0C8]">
                        <p className="text-[#17243A] dark:text-[#EDF2F9]">
                          {m.subjectName}
                        </p>
                        <p>{m.semesterName}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#52627A] dark:text-[#9FB0C8]">
                        {m.category}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                        {formatFileSize(m.fileSize)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-xs tabular-nums text-[#17243A] dark:text-[#EDF2F9]">
                        {m.downloadCount}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onPreview(m)}
                            title="Preview PDF"
                            className="focus-ring rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownload(m)}
                            title="Download PDF"
                            className="focus-ring rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            title="Edit details"
                            className="focus-ring rounded-lg p-2 text-[#2256A5] hover:bg-[#2256A5]/10 dark:text-[#7BB0FF]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={replacingId === m.id}
                            onClick={() => {
                              setReplaceTargetId(m.id);
                              replaceInputRef.current?.click();
                            }}
                            title="Replace PDF file"
                            className="focus-ring rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            {replacingId === m.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'material',
                                id: m.id,
                                label: m.title,
                              })
                            }
                            title="Delete material"
                            className="focus-ring rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<FolderOpen className="h-6 w-6" />}
              title="No materials found"
              description="Upload your first PDF document to populate the library."
              actionLabel="Upload PDF"
              onAction={() => setTab('upload')}
            />
          )}
        </div>
      )}

      {/* SEMESTERS & SUBJECTS TAB */}
      {tab === 'curriculum' && (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Semesters */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#13203A]">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#2256A5] dark:text-[#7BB0FF]" />
              <h2 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
                Semesters
              </h2>
            </div>
            <form onSubmit={handleAddSemester} className="mt-4 flex gap-2">
              <input
                type="text"
                value={newSemName}
                onChange={(e) => setNewSemName(e.target.value)}
                placeholder="e.g., Semester 8"
                className="focus-ring flex-1 rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              />
              <button
                type="submit"
                className="focus-ring inline-flex items-center gap-1 rounded-lg bg-[#2256A5] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#1B478A] whitespace-nowrap dark:bg-[#3776D3]"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </form>

            <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
              {semesters.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#17243A] dark:text-white">
                      {s.semesterName}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                      {s.subjectCount ?? 0} subjects · {s.materialCount ?? 0} files
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSem(s);
                        setEditSemName(s.semesterName);
                      }}
                      aria-label={`Edit ${s.semesterName}`}
                      className="focus-ring rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'semester',
                          id: s.id,
                          label: s.semesterName,
                        })
                      }
                      aria-label={`Delete ${s.semesterName}`}
                      className="focus-ring rounded p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Subjects */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#13203A]">
            <h2 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
              Subjects (Curriculum Configuration)
            </h2>
            <p className="mt-1 text-xs text-[#52627A] dark:text-[#9FB0C8]">
              Add your official BCA syllabus subjects for each semester.
            </p>

            <form
              onSubmit={handleAddSubject}
              className="mt-4 grid gap-2.5 sm:grid-cols-12"
            >
              <select
                value={newSubSemId}
                onChange={(e) => setNewSubSemId(Number(e.target.value))}
                aria-label="Subject semester"
                className="focus-ring rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] sm:col-span-3 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.semesterName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subject name"
                className="focus-ring rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] sm:col-span-5 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              />
              <input
                type="text"
                value={newSubCode}
                onChange={(e) => setNewSubCode(e.target.value)}
                placeholder="Code (optional)"
                className="focus-ring rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] sm:col-span-2 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              />
              <button
                type="submit"
                className="focus-ring inline-flex items-center justify-center gap-1 rounded-lg bg-[#2256A5] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#1B478A] sm:col-span-2 dark:bg-[#3776D3]"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </form>

            <div className="mt-5">
              {subjects.length > 0 ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {subjects.map((sub) => (
                    <li
                      key={sub.id}
                      className="flex items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#17243A] dark:text-white">
                          {sub.subjectName}
                          {sub.subjectCode ? (
                            <span className="ml-2 font-mono text-xs text-[#52627A] dark:text-[#9FB0C8]">
                              {sub.subjectCode}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-[#52627A] dark:text-[#9FB0C8]">
                          {sub.semesterName} · {sub.materialCount ?? 0} files
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSub(sub);
                            setEditSubName(sub.subjectName);
                            setEditSubCode(sub.subjectCode);
                            setEditSubSemId(sub.semesterId);
                          }}
                          aria-label={`Edit ${sub.subjectName}`}
                          className="focus-ring rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              kind: 'subject',
                              id: sub.id,
                              label: sub.subjectName,
                            })
                          }
                          aria-label={`Delete ${sub.subjectName}`}
                          className="focus-ring rounded p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-6 text-center text-sm text-[#52627A] dark:text-[#9FB0C8]">
                  No subjects added yet. Use the form above to add subjects from the college syllabus.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* STUDENTS & SETTINGS TAB */}
      {tab === 'students' && (
        <div className="space-y-8">
          {/* College Email Domain Settings */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#13203A]">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-[#2256A5] dark:text-[#7BB0FF]" />
              <h2 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
                Allowed College Email Domains
              </h2>
            </div>
            <p className="mt-1.5 max-w-2xl text-sm text-[#52627A] dark:text-[#9FB0C8]">
              Restrict student access to verified email addresses matching your official
              college domain(s), separated by commas. Leave blank until confirmed. Your
              admin email always remains permitted.
            </p>
            {overview?.domainPolicy.source === 'env' && (
              <p className="mt-2 text-xs font-medium text-[#2256A5] dark:text-[#7BB0FF]">
                Currently enforced via server environment variable (ALLOWED_EMAIL_DOMAINS).
              </p>
            )}
            <form
              onSubmit={handleSaveDomains}
              className="mt-4 flex max-w-xl flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="text"
                value={domainsInput}
                onChange={(e) => setDomainsInput(e.target.value)}
                placeholder="e.g., college.edu.in"
                className="focus-ring flex-1 rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              />
              <button
                type="submit"
                disabled={savingDomains}
                className="focus-ring rounded-lg bg-[#2256A5] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1B478A] disabled:opacity-60 whitespace-nowrap dark:bg-[#3776D3]"
              >
                {savingDomains ? 'Saving...' : 'Save Policy'}
              </button>
            </form>
          </section>

          {/* Registered Accounts */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#13203A]">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#2256A5] dark:text-[#7BB0FF]" />
              <h2 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
                Registered Accounts
              </h2>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-[#52627A] dark:border-slate-800 dark:text-[#9FB0C8]">
                    <th className="pb-3 pr-4">Name</th>
                    <th className="pb-3 pr-4">Email</th>
                    <th className="pb-3 pr-4">Role</th>
                    <th className="pb-3 pr-4">Joined</th>
                    <th className="pb-3 text-right">Downloads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(overview?.students ?? []).map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-medium text-[#17243A] dark:text-white">
                        {p.fullName}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#52627A] dark:text-[#9FB0C8]">
                        {p.email}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#2256A5] dark:text-[#7BB0FF]">
                        {p.role === 'admin' ? 'Admin' : 'Student'}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                        {formatDate(p.createdAt)}
                      </td>
                      <td className="py-3 text-right font-mono text-xs tabular-nums text-[#17243A] dark:text-[#EDF2F9]">
                        {p.downloadCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent Download Activity */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#13203A]">
            <h2 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
              Recent Download Activity
            </h2>
            <div className="mt-4">
              {(overview?.recentActivity ?? []).length > 0 ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {overview!.recentActivity.map((act) => (
                    <li
                      key={act.id}
                      className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#17243A] dark:text-white">
                          {act.materialTitle}
                        </p>
                        <p className="text-xs text-[#52627A] dark:text-[#9FB0C8]">
                          {act.studentName} ({act.studentEmail}) · {act.category}
                        </p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                        {formatDateTime(act.downloadedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#52627A] dark:text-[#9FB0C8]">
                  No downloads recorded yet.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Edit Material Modal */}
      {editingMaterial && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#13203A]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
                Edit Material Details
              </h3>
              <button
                type="button"
                onClick={() => setEditingMaterial(null)}
                aria-label="Close modal"
                className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#17243A] dark:text-[#EDF2F9]">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#17243A] dark:text-[#EDF2F9]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#17243A] dark:text-[#EDF2F9]">
                    Semester
                  </label>
                  <select
                    value={editSemId}
                    onChange={(e) => setEditSemId(Number(e.target.value))}
                    className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                  >
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.semesterName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#17243A] dark:text-[#EDF2F9]">
                    Subject
                  </label>
                  <select
                    value={editSubId}
                    onChange={(e) => setEditSubId(Number(e.target.value))}
                    className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                  >
                    {editSubjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.subjectName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#17243A] dark:text-[#EDF2F9]">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as MaterialCategory)}
                    className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                  >
                    {MATERIAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#17243A] dark:text-[#EDF2F9]">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={editYear}
                    onChange={(e) => setEditYear(e.target.value)}
                    className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                  />
                </div>
              </div>
              {editCategory === 'Question Paper' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#17243A] dark:text-[#EDF2F9]">
                    Examination Type
                  </label>
                  <select
                    value={editExamType}
                    onChange={(e) => setEditExamType(e.target.value)}
                    className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
                  >
                    {EXAM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMaterial(null)}
                  className="focus-ring rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#17243A] dark:border-slate-700 dark:text-[#EDF2F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="focus-ring rounded-lg bg-[#2256A5] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B478A] disabled:opacity-60 dark:bg-[#3776D3]"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Semester Modal */}
      {editingSem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleUpdateSemester}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#13203A]"
          >
            <h3 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
              Edit Semester
            </h3>
            <input
              type="text"
              required
              value={editSemName}
              onChange={(e) => setEditSemName(e.target.value)}
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSem(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:text-[#EDF2F9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#2256A5] px-4 py-2 text-sm font-medium text-white dark:bg-[#3776D3]"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Subject Modal */}
      {editingSub && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleUpdateSubject}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#13203A]"
          >
            <h3 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
              Edit Subject
            </h3>
            <select
              value={editSubSemId}
              onChange={(e) => setEditSubSemId(Number(e.target.value))}
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            >
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.semesterName}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={editSubName}
              onChange={(e) => setEditSubName(e.target.value)}
              placeholder="Subject name"
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            />
            <input
              type="text"
              value={editSubCode}
              onChange={(e) => setEditSubCode(e.target.value)}
              placeholder="Subject code (optional)"
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSub(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:text-[#EDF2F9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#2256A5] px-4 py-2 text-sm font-medium text-white dark:bg-[#3776D3]"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind ?? 'item'}?`}
        message={
          deleteTarget?.kind === 'semester'
            ? `Are you sure you want to delete "${deleteTarget.label}"? All subjects and materials inside this semester will also be removed.`
            : deleteTarget?.kind === 'subject'
              ? `Are you sure you want to delete "${deleteTarget.label}"? All materials linked to this subject will also be removed.`
              : `Are you sure you want to permanently delete "${deleteTarget?.label}"?`
        }
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
