import { Modal } from '@/components/ui/modal';
import { apiError, validationErrors } from '@/utils/apiError';
import Pagination from '@/components/common/Pagination';
import { usePagination } from '@/hooks/usePagination';
import LoadError from '@/components/common/LoadError';
import { useFeedback } from '@/hooks/useFeedback';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useRef, useState } from 'react';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import Select from '@/components/form/Select';
import { studentService } from '@/services/student.service';
import { departmentService } from '@/services/department.service';
import type { StudentProfile, Department } from '@/types/exam.types';

export default function StudentList() {
  const { t } = useTranslation();
  const { notify, confirm, feedback, clearFeedback } = useFeedback();
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const requestId = useRef(0);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department_id: '',
    student_id: '',
    batch: '',
    semester: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchStudents = () => {
    const request = ++requestId.current;
    setLoading(true);
    studentService.getAll({
      department_id: selectedDeptId ? Number(selectedDeptId) : undefined,
      search: search || undefined,
    })
      .then((data) => { if (request === requestId.current) setStudents(data); })
      .catch(() => { if (request === requestId.current) setLoadError(true); })
      .finally(() => { if (request === requestId.current) setLoading(false); });
  };

  useEffect(() => {
    departmentService.getAll().then((data) => setDepartments(data)).catch(() => notify(t("upgrade.loadError")));
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchStudents();
    }, 300);
    return () => clearTimeout(handler);
  }, [selectedDeptId, search]);

  const handleOpenAdd = () => {
    clearFeedback();
    setFieldErrors({});
    setEditingStudent(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      department_id: departments[0]?.id ? String(departments[0].id) : '',
      student_id: '',
      batch: '2024',
      semester: '4th',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (student: StudentProfile) => {
    clearFeedback();
    setFieldErrors({});
    setEditingStudent(student);
    setFormData({
      name: student.user?.name || '',
      email: student.user?.email || '',
      password: '',
      department_id: String(student.department_id),
      student_id: student.student_id,
      batch: student.batch,
      semester: student.semester,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    clearFeedback();
    setFieldErrors({});
    if (!formData.name || !formData.email || !formData.department_id || !formData.student_id) return;
    setSaving(true);
    try {
      const payload: any = {
        name: formData.name,
        email: formData.email,
        department_id: Number(formData.department_id),
        student_id: formData.student_id,
        batch: formData.batch,
        semester: formData.semester,
      };
      if (formData.password) payload.password = formData.password;

      if (editingStudent) {
        await studentService.update(editingStudent.id, payload);
      } else {
        await studentService.create(payload);
      }
      setIsModalOpen(false);
      notify(t('upgrade.saveSuccess'), 'success');
      fetchStudents();
    } catch (err: unknown) {
      setFieldErrors(validationErrors(err));
      notify(apiError(err, 'Error saving student'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (deleting) return;
    setDeleting(true);
    if (!(await confirm('Are you sure you want to remove this student record?'))) { setDeleting(false); return; }
    try {
      await studentService.delete(id);
      fetchStudents();
    } catch (err: unknown) {
      notify(apiError(err, 'Error deleting student'));
    } finally { setDeleting(false); }
  };

  const pagination = usePagination(students, search + selectedDeptId);
  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Student Management | SUEMS Admin"
        description="Manage enrolled students, academic batches, and department assignments"
      />
      <PageBreadCrumb pageTitle="Student Records" />
      {feedback}

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row max-w-xl">
            <Input
              aria-label={t("upgrade.search")}
              type="text"
              placeholder="Search by student ID, name, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="w-full sm:w-48">
              <Select
                aria-label={t("upgrade.department")}
                options={[
                  { value: '', label: 'All Departments' },
                  ...departments.map((d) => ({ value: String(d.id), label: d.code })),
                ]}
                value={selectedDeptId}
                onChange={(val) => setSelectedDeptId(val)}
              />
            </div>
          </div>
          <Button onClick={handleOpenAdd} size="sm" className="whitespace-nowrap">
            + Enroll New Student
          </Button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <span className="text-sm text-gray-400">Loading student records...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                  <thead className="bg-gray-50/80 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-700/80 text-xs uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="py-3.5 px-6 whitespace-nowrap">Student ID</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Full Name</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Department</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Batch & Semester</th>
                      <th className="py-3.5 px-6 text-end whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700/70">
                    {students.length > 0 ? (
                      pagination.items.map((s) => (
                        <tr key={s.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="py-4 px-6 font-bold text-gray-800 dark:text-gray-100">
                          {s.student_id}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-semibold text-gray-800 dark:text-gray-100 block">
                            {s.user?.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{s.user?.email}</span>
                        </td>
                        <td className="py-4 px-6 font-medium text-brand-600 dark:text-brand-400">
                          {s.department?.code}
                        </td>
                        <td className="py-4 px-6 text-gray-600 dark:text-gray-300">
                          <span className="px-2.5 py-1 bg-gray-100 dark:bg-gray-700 rounded-md text-xs font-semibold">
                            Batch {s.batch} • {s.semester} Sem
                          </span>
                        </td>
                        <td className="py-4 px-6 text-end">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEdit(s)}
                              className="text-xs font-semibold text-brand-500 hover:text-brand-600 px-2.5 py-1 bg-brand-50 dark:bg-brand-500/10 rounded-md transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              disabled={deleting}
                              onClick={() => handleDelete(s.id)}
                              className="text-xs font-semibold text-error-500 hover:text-error-600 px-2.5 py-1 bg-error-50 dark:bg-error-500/10 rounded-md transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">
                        No student records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {pagination.total > 0 && <Pagination {...pagination} />}
            </>
          )}
        </div>
      </div>

      {isModalOpen && (
        <Modal isOpen={isModalOpen} onClose={() => { if (!saving) setIsModalOpen(false); }} ariaLabel={t("upgrade.editRecord")} className="max-w-2xl p-6 sm:p-8" showCloseButton={!saving}>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white/90 mb-4 pe-12">
              {editingStudent ? 'Edit Student Record' : 'Enroll New Student'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {feedback}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="field-Admin-StudentList-1">Student ID <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-StudentList-1"
                    placeholder="e.g. CSE-2024-001"
                    error={!!fieldErrors.student_id} hint={fieldErrors.student_id}
                  value={formData.student_id}
                    onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="field-Admin-StudentList-2">Department <span className="text-error-500">*</span></Label>
                  <Select id="field-Admin-StudentList-2"
                    aria-label={t("upgrade.department")}
                options={departments.map((d) => ({ value: String(d.id), label: `${d.code} - ${d.name}` }))}
                    value={formData.department_id}
                    onChange={(val) => setFormData({ ...formData, department_id: val })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="field-Admin-StudentList-3">Full Name <span className="text-error-500">*</span></Label>
                <Input id="field-Admin-StudentList-3"
                  placeholder="e.g. Alex Johnson"
                  error={!!fieldErrors.name} hint={fieldErrors.name}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="field-Admin-StudentList-4">University Email <span className="text-error-500">*</span></Label>
                <Input id="field-Admin-StudentList-4"
                  type="email"
                  placeholder="e.g. student@versity.edu"
                  error={!!fieldErrors.email} hint={fieldErrors.email}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="field-Admin-StudentList-5">Batch <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-StudentList-5"
                    placeholder="e.g. 2024"
                    error={!!fieldErrors.batch} hint={fieldErrors.batch}
                  value={formData.batch}
                    onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="field-Admin-StudentList-6">Semester <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-StudentList-6"
                    placeholder="e.g. 4th"
                    error={!!fieldErrors.semester} hint={fieldErrors.semester}
                  value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="field-Admin-StudentList-7">{editingStudent ? 'Change Password (optional)' : 'Password (defaults to student123)'}</Label>
                <Input id="field-Admin-StudentList-7"
                  type="password"
                  placeholder={editingStudent ? 'Leave empty to keep unchanged' : 'student123'}
                  error={!!fieldErrors.password} hint={fieldErrors.password}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <Button type="button" variant="outline" size="sm" disabled={saving}
                  onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? 'Saving...' : editingStudent ? 'Save Changes' : 'Enroll Student'}
                </Button>
              </div>
            </form>
        </Modal>
      )}
    </>
  );
}
