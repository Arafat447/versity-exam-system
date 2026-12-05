import { Modal } from '@/components/ui/modal';
import { apiError, validationErrors } from '@/utils/apiError';
import Pagination from '@/components/common/Pagination';
import { usePagination } from '@/hooks/usePagination';
import LoadError from '@/components/common/LoadError';
import { useFeedback } from '@/hooks/useFeedback';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import { departmentService } from '@/services/department.service';
import type { Department } from '@/types/exam.types';

export default function DepartmentList() {
  const { t } = useTranslation();
  const { notify, confirm, feedback, clearFeedback } = useFeedback();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState({ name: '', code: '', description: '' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchDepartments = () => {
    setLoading(true);
    departmentService.getAll()
      .then((data) => setDepartments(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleOpenAdd = () => {
    clearFeedback();
    setFieldErrors({});
    setEditingDept(null);
    setFormData({ name: '', code: '', description: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (dept: Department) => {
    clearFeedback();
    setFieldErrors({});
    setEditingDept(dept);
    setFormData({ name: dept.name, code: dept.code, description: dept.description || '' });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    clearFeedback();
    setFieldErrors({});
    if (!formData.name || !formData.code) return;
    setSaving(true);
    try {
      if (editingDept) {
        await departmentService.update(editingDept.id, formData);
      } else {
        await departmentService.create(formData);
      }
      setIsModalOpen(false);
      notify(t('upgrade.saveSuccess'), 'success');
      fetchDepartments();
    } catch (err: unknown) {
      setFieldErrors(validationErrors(err));
      notify(apiError(err, 'Error saving department'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (deleting) return;
    setDeleting(true);
    if (!(await confirm('Are you sure you want to delete this department? Associated students, teachers, and courses may be affected.'))) { setDeleting(false); return; }
    try {
      await departmentService.delete(id);
      fetchDepartments();
    } catch (err: unknown) {
      notify(apiError(err, 'Error deleting department'));
    } finally { setDeleting(false); }
  };

  const filteredDepts = departments.filter((d) =>
    d.name.toLowerCase().includes(search.trim().toLowerCase()) ||
    d.code.toLowerCase().includes(search.trim().toLowerCase())
  );

  const pagination = usePagination(filteredDepts, search);

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Departments Management | SUEMS Admin"
        description="Manage university academic departments and faculties"
      />
      <PageBreadCrumb pageTitle="Academic Departments" />
      {feedback}

      <div className="space-y-6">
        {/* Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
          <div className="max-w-md w-full">
            <Input
              aria-label={t("upgrade.search")}
              type="text"
              placeholder="Search departments by code or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={handleOpenAdd} size="sm" className="whitespace-nowrap">
            + Add New Department
          </Button>
        </div>

        {/* Table / Grid */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <span className="text-sm text-gray-400">Loading departments...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                  <thead className="bg-gray-50/80 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-700/80 text-xs uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="py-3.5 px-6 whitespace-nowrap">Code</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Department Name</th>
                      <th className="py-3.5 px-6 text-center whitespace-nowrap">Students</th>
                      <th className="py-3.5 px-6 text-center whitespace-nowrap">Faculty</th>
                      <th className="py-3.5 px-6 text-center whitespace-nowrap">Courses</th>
                      <th className="py-3.5 px-6 text-end whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700/70">
                    {filteredDepts.length > 0 ? (
                      pagination.items.map((dept) => (
                        <tr key={dept.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="py-4 px-6 font-bold text-brand-600 dark:text-brand-400">
                          {dept.code}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-semibold text-gray-800 dark:text-gray-100 block">
                            {dept.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{dept.description || 'No description'}</span>
                        </td>
                        <td className="py-4 px-6 text-center font-semibold">
                          {dept.students_count || 0}
                        </td>
                        <td className="py-4 px-6 text-center font-semibold">
                          {dept.teachers_count || 0}
                        </td>
                        <td className="py-4 px-6 text-center font-semibold">
                          {dept.courses_count || 0}
                        </td>
                        <td className="py-4 px-6 text-end">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEdit(dept)}
                              className="text-xs font-semibold text-brand-500 hover:text-brand-600 px-2.5 py-1 bg-brand-50 dark:bg-brand-500/10 rounded-md transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              disabled={deleting}
                              onClick={() => handleDelete(dept.id)}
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
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        No departments found.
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

      {/* Modal */}
      {isModalOpen && (
        <Modal isOpen={isModalOpen} onClose={() => { if (!saving) setIsModalOpen(false); }} ariaLabel={t("upgrade.editRecord")} className="max-w-2xl p-6 sm:p-8" showCloseButton={!saving}>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white/90 mb-4 pe-12">
              {editingDept ? 'Edit Department' : 'Add New Department'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {feedback}
              <div>
                <Label htmlFor="field-Admin-DepartmentList-1">Department Code <span className="text-error-500">*</span></Label>
                <Input id="field-Admin-DepartmentList-1"
                  placeholder="e.g. CSE, EEE, BBA"
                  error={!!fieldErrors.code} hint={fieldErrors.code}
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="field-Admin-DepartmentList-2">Department Name <span className="text-error-500">*</span></Label>
                <Input id="field-Admin-DepartmentList-2"
                  placeholder="e.g. Computer Science & Engineering"
                  error={!!fieldErrors.name} hint={fieldErrors.name}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="field-Admin-DepartmentList-3">Description</Label>
                <Input id="field-Admin-DepartmentList-3"
                  placeholder="Optional notes or description"
                  error={!!fieldErrors.description} hint={fieldErrors.description}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? 'Saving...' : editingDept ? 'Save Changes' : 'Create Department'}
                </Button>
              </div>
            </form>
        </Modal>
      )}
    </>
  );
}
