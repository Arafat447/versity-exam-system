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
import { teacherService } from '@/services/teacher.service';
import { departmentService } from '@/services/department.service';
import type { TeacherProfile, Department } from '@/types/exam.types';

export default function TeacherList() {
  const { t } = useTranslation();
  const { notify, confirm, feedback, clearFeedback } = useFeedback();
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const requestId = useRef(0);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherProfile | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department_id: '',
    employee_id: '',
    designation: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchTeachers = () => {
    const request = ++requestId.current;
    setLoading(true);
    teacherService.getAll({ department_id: selectedDeptId ? Number(selectedDeptId) : undefined })
      .then((data) => { if (request === requestId.current) setTeachers(data); })
      .catch(() => { if (request === requestId.current) setLoadError(true); })
      .finally(() => { if (request === requestId.current) setLoading(false); });
  };

  useEffect(() => {
    departmentService.getAll().then((data) => setDepartments(data)).catch(() => notify(t("upgrade.loadError")));
  }, []);

  useEffect(() => {
    fetchTeachers();
  }, [selectedDeptId]);

  const handleOpenAdd = () => {
    clearFeedback();
    setFieldErrors({});
    setEditingTeacher(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      department_id: departments[0]?.id ? String(departments[0].id) : '',
      employee_id: '',
      designation: 'Lecturer',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (teacher: TeacherProfile) => {
    clearFeedback();
    setFieldErrors({});
    setEditingTeacher(teacher);
    setFormData({
      name: teacher.user?.name || '',
      email: teacher.user?.email || '',
      password: '',
      department_id: String(teacher.department_id),
      employee_id: teacher.employee_id,
      designation: teacher.designation,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    clearFeedback();
    setFieldErrors({});
    if (!formData.name || !formData.email || !formData.department_id || !formData.employee_id) return;
    setSaving(true);
    try {
      const payload: any = {
        name: formData.name,
        email: formData.email,
        department_id: Number(formData.department_id),
        employee_id: formData.employee_id,
        designation: formData.designation,
      };
      if (formData.password) payload.password = formData.password;

      if (editingTeacher) {
        await teacherService.update(editingTeacher.id, payload);
      } else {
        await teacherService.create(payload);
      }
      setIsModalOpen(false);
      notify(t('upgrade.saveSuccess'), 'success');
      fetchTeachers();
    } catch (err: unknown) {
      setFieldErrors(validationErrors(err));
      notify(apiError(err, 'Error saving teacher'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (deleting) return;
    setDeleting(true);
    if (!(await confirm('Are you sure you want to remove this faculty member?'))) { setDeleting(false); return; }
    try {
      await teacherService.delete(id);
      fetchTeachers();
    } catch (err: unknown) {
      notify(apiError(err, 'Error deleting teacher'));
    } finally { setDeleting(false); }
  };

  const filteredTeachers = teachers.filter((t) =>
    (t.user?.name || '').toLowerCase().includes(search.trim().toLowerCase()) ||
    (t.user?.email || '').toLowerCase().includes(search.trim().toLowerCase()) ||
    t.employee_id.toLowerCase().includes(search.trim().toLowerCase())
  );
  const pagination = usePagination(filteredTeachers, search + selectedDeptId);
  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Faculty Management | SUEMS Admin"
        description="Manage university teachers, faculty members, and course assignments"
      />
      <PageBreadCrumb pageTitle="Faculty & Teachers" />
      {feedback}

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row max-w-xl">
            <Input
              aria-label={t("upgrade.search")}
              type="text"
              placeholder="Search faculty by name, email, employee ID..."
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
            + Add New Faculty
          </Button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <span className="text-sm text-gray-400">Loading faculty members...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                  <thead className="bg-gray-50/80 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-700/80 text-xs uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="py-3.5 px-6 whitespace-nowrap">ID & Department</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Teacher Name</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Designation</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Assigned Courses</th>
                      <th className="py-3.5 px-6 text-end whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700/70">
                    {filteredTeachers.length > 0 ? (
                      pagination.items.map((t) => (
                        <tr key={t.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="py-4 px-6">
                          <span className="font-bold text-gray-800 dark:text-gray-100 block">
                            {t.employee_id}
                          </span>
                          <span className="text-xs text-brand-500 font-semibold">{t.department?.code}</span>
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-semibold text-gray-800 dark:text-gray-100 block">
                            {t.user?.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{t.user?.email}</span>
                        </td>
                        <td className="py-4 px-6 font-medium text-gray-700 dark:text-gray-300">
                          {t.designation}
                        </td>
                        <td className="py-4 px-6">
                          {t.courses && t.courses.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {t.courses.map((c) => (
                                <span key={c.id} className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-gray-700 dark:text-gray-200">
                                  {c.code}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-500 dark:text-gray-400">No courses assigned</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-end">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEdit(t)}
                              className="text-xs font-semibold text-brand-500 hover:text-brand-600 px-2.5 py-1 bg-brand-50 dark:bg-brand-500/10 rounded-md transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              disabled={deleting}
                              onClick={() => handleDelete(t.id)}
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
                        No faculty members found.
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
              {editingTeacher ? 'Edit Faculty Details' : 'Add New Faculty Member'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {feedback}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="field-Admin-TeacherList-1">Employee ID <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-TeacherList-1"
                    placeholder="e.g. FAC-CSE-001"
                    error={!!fieldErrors.employee_id} hint={fieldErrors.employee_id}
                  value={formData.employee_id}
                    onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="field-Admin-TeacherList-2">Department <span className="text-error-500">*</span></Label>
                  <Select id="field-Admin-TeacherList-2"
                    aria-label={t("upgrade.department")}
                options={departments.map((d) => ({ value: String(d.id), label: `${d.code} - ${d.name}` }))}
                    value={formData.department_id}
                    onChange={(val) => setFormData({ ...formData, department_id: val })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="field-Admin-TeacherList-3">Full Name <span className="text-error-500">*</span></Label>
                <Input id="field-Admin-TeacherList-3"
                  placeholder="e.g. Dr. John Smith"
                  error={!!fieldErrors.name} hint={fieldErrors.name}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="field-Admin-TeacherList-4">Email <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-TeacherList-4"
                    type="email"
                    placeholder="e.g. jsmith@versity.edu"
                    error={!!fieldErrors.email} hint={fieldErrors.email}
                  value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="field-Admin-TeacherList-5">Designation <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-TeacherList-5"
                    placeholder="e.g. Associate Professor"
                    error={!!fieldErrors.designation} hint={fieldErrors.designation}
                  value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="field-Admin-TeacherList-6">{editingTeacher ? 'Change Password (optional)' : 'Password (defaults to teacher123)'}</Label>
                <Input id="field-Admin-TeacherList-6"
                  type="password"
                  placeholder={editingTeacher ? 'Leave empty to keep unchanged' : 'teacher123'}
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
                  {saving ? 'Saving...' : editingTeacher ? 'Save Changes' : 'Create Faculty'}
                </Button>
              </div>
            </form>
        </Modal>
      )}
    </>
  );
}
