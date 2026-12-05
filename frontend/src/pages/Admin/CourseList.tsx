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
import Select from '@/components/form/Select';
import { courseService } from '@/services/course.service';
import { departmentService } from '@/services/department.service';
import { teacherService } from '@/services/teacher.service';
import type { Course, Department, TeacherProfile } from '@/types/exam.types';

export default function CourseList() {
  const { t } = useTranslation();
  const { notify, confirm, feedback, clearFeedback } = useFeedback();
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    department_id: '',
    teacher_id: '',
    credit_hours: '3.0',
    semester: '4th',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchCourses = () => {
    setLoading(true);
    courseService.getAll({
      department_id: selectedDeptId ? Number(selectedDeptId) : undefined,
    })
      .then((data) => setCourses(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    departmentService.getAll().then((data) => setDepartments(data)).catch(() => notify(t("upgrade.loadError")));
    teacherService.getAll().then((data) => setTeachers(data)).catch(() => notify(t("upgrade.loadError")));
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [selectedDeptId]);

  const handleOpenAdd = () => {
    clearFeedback();
    setFieldErrors({});
    setEditingCourse(null);
    setFormData({
      code: '',
      name: '',
      department_id: departments[0]?.id ? String(departments[0].id) : '',
      teacher_id: '',
      credit_hours: '3.0',
      semester: '4th',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (course: Course) => {
    clearFeedback();
    setFieldErrors({});
    setEditingCourse(course);
    setFormData({
      code: course.code,
      name: course.name,
      department_id: String(course.department_id),
      teacher_id: course.teacher_id ? String(course.teacher_id) : '',
      credit_hours: String(course.credit_hours),
      semester: course.semester,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    clearFeedback();
    setFieldErrors({});
    if (!formData.code || !formData.name || !formData.department_id) return;
    setSaving(true);
    try {
      const payload: any = {
        code: formData.code.toUpperCase(),
        name: formData.name,
        department_id: Number(formData.department_id),
        teacher_id: formData.teacher_id ? Number(formData.teacher_id) : undefined,
        credit_hours: Number(formData.credit_hours),
        semester: formData.semester,
      };

      if (editingCourse) {
        await courseService.update(editingCourse.id, payload);
      } else {
        await courseService.create(payload);
      }
      setIsModalOpen(false);
      notify(t('upgrade.saveSuccess'), 'success');
      fetchCourses();
    } catch (err: unknown) {
      setFieldErrors(validationErrors(err));
      notify(apiError(err, 'Error saving course'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (deleting) return;
    setDeleting(true);
    if (!(await confirm('Are you sure you want to remove this course?'))) { setDeleting(false); return; }
    try {
      await courseService.delete(id);
      fetchCourses();
    } catch (err: unknown) {
      notify(apiError(err, 'Error deleting course'));
    } finally { setDeleting(false); }
  };

  const filteredCourses = courses.filter((c) =>
    c.code.toLowerCase().includes(search.trim().toLowerCase()) ||
    c.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const pagination = usePagination(filteredCourses, search + selectedDeptId);

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Course Management | SUEMS Admin"
        description="Manage academic curriculum, credit hours, and instructor assignments"
      />
      <PageBreadCrumb pageTitle="Course Management" />
      {feedback}

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row max-w-xl">
            <Input
              aria-label={t("upgrade.search")}
              type="text"
              placeholder="Search by course code or title..."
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
            + Add New Course
          </Button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <span className="text-sm text-gray-400">Loading courses...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                  <thead className="bg-gray-50/80 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-700/80 text-xs uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="py-3.5 px-6 whitespace-nowrap">Course Code</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Course Title</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Department</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Credit & Sem</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Assigned Instructor</th>
                      <th className="py-3.5 px-6 text-end whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700/70">
                    {filteredCourses.length > 0 ? (
                      pagination.items.map((c) => (
                        <tr key={c.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="py-4 px-6 font-bold text-brand-600 dark:text-brand-400">
                          {c.code}
                        </td>
                        <td className="py-4 px-6 font-semibold text-gray-800 dark:text-gray-100">
                          {c.name}
                        </td>
                        <td className="py-4 px-6 font-medium text-gray-700 dark:text-gray-300">
                          {c.department?.code}
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-2.5 py-1 bg-gray-100 dark:bg-gray-700 rounded-md text-xs font-semibold">
                            {c.credit_hours} Cr • {c.semester}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-sm">
                          {c.teacher?.user?.name ? (
                            <span className="text-gray-800 dark:text-gray-200 font-medium">
                              {c.teacher.user.name}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-500 dark:text-gray-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-end">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEdit(c)}
                              className="text-xs font-semibold text-brand-500 hover:text-brand-600 px-2.5 py-1 bg-brand-50 dark:bg-brand-500/10 rounded-md transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              disabled={deleting}
                              onClick={() => handleDelete(c.id)}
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
                        No courses found.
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
              {editingCourse ? 'Edit Course Details' : 'Add New Academic Course'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {feedback}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="field-Admin-CourseList-1">Course Code <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-CourseList-1"
                    placeholder="e.g. CSE2205"
                    error={!!fieldErrors.code} hint={fieldErrors.code}
                  value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="field-Admin-CourseList-2">Department <span className="text-error-500">*</span></Label>
                  <Select id="field-Admin-CourseList-2"
                    aria-label={t("upgrade.department")}
                options={departments.map((d) => ({ value: String(d.id), label: `${d.code} - ${d.name}` }))}
                    value={formData.department_id}
                    onChange={(val) => setFormData({ ...formData, department_id: val })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="field-Admin-CourseList-3">Course Title <span className="text-error-500">*</span></Label>
                <Input id="field-Admin-CourseList-3"
                  placeholder="e.g. Database Management Systems"
                  error={!!fieldErrors.name} hint={fieldErrors.name}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="field-Admin-CourseList-4">Credit Hours <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-CourseList-4"
                    type="number"
                    step="0.5"
                    placeholder="3.0"
                    error={!!fieldErrors.credit_hours} hint={fieldErrors.credit_hours}
                  value={formData.credit_hours}
                    onChange={(e) => setFormData({ ...formData, credit_hours: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="field-Admin-CourseList-5">Semester <span className="text-error-500">*</span></Label>
                  <Input id="field-Admin-CourseList-5"
                    placeholder="e.g. 4th"
                    error={!!fieldErrors.semester} hint={fieldErrors.semester}
                  value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="field-Admin-CourseList-6">Assign Instructor (Faculty Member)</Label>
                <Select id="field-Admin-CourseList-6"
                  aria-label={t("upgrade.department")}
                options={[
                    { value: '', label: 'None (Unassigned)' },
                    ...teachers.map((t) => ({ value: String(t.id), label: `${t.user?.name} (${t.department?.code || ''})` })),
                  ]}
                  value={formData.teacher_id}
                  onChange={(val) => setFormData({ ...formData, teacher_id: val })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <Button type="button" variant="outline" size="sm" disabled={saving}
                  onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? 'Saving...' : editingCourse ? 'Save Changes' : 'Create Course'}
                </Button>
              </div>
            </form>
        </Modal>
      )}
    </>
  );
}
