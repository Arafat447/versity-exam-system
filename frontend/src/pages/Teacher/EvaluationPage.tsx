import { useTranslation } from 'react-i18next';
import { apiError } from '@/utils/apiError';
import LoadError from '@/components/common/LoadError';
import { useFeedback } from '@/hooks/useFeedback';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import { examService } from '@/services/exam.service';
import { attemptService } from '@/services/attempt.service';
import { resultService } from '@/services/result.service';
import type { Exam, ExamAttempt } from '@/types/exam.types';
import GradeBadge from '@/components/exam/GradeBadge';
import Badge from '@/components/ui/badge/Badge';

export default function EvaluationPage() {
  const { t } = useTranslation();
  const { notify, confirm, feedback, } = useFeedback();
  const { id } = useParams<{ id: string }>();
  const [loadError, setLoadError] = useState(false);
  const [attemptLoading, setAttemptLoading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const requestVersion = useRef(0);
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState<ExamAttempt | null>(null);

  // Written Evaluations input state: { [questionId: number]: { marks: string; feedback: string } }
  const [writtenGrades, setWrittenGrades] = useState<{ [qId: number]: { marks: string; feedback: string } }>({});
  const [savingGrades, setSavingGrades] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const fetchExamDetails = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await examService.getById(Number(id));
      setExam(data);
      if (!selectedAttempt && data.attempts && data.attempts.length > 0) {
        // Load first attempt by default
        loadAttemptDetails(data.attempts[0].id);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const loadAttemptDetails = useCallback(async (attemptId: number) => {
    const version = ++requestVersion.current;
    setAttemptLoading(true);
    try {
      const att = await attemptService.getAttempt(attemptId);
      if (version !== requestVersion.current) return;
      setSelectedAttempt(att);
      setDirty(false);

      // Populate written grades state
      const initialGrades: Record<number, { marks: string; feedback: string }> = {};
      att.answers?.forEach((ans) => {
        if (ans.question?.type === 'written') {
          initialGrades[ans.question_id] = {
            marks: ans.marks_obtained != null ? String(ans.marks_obtained) : '',
            feedback: ans.teacher_feedback || '',
          };
        }
      });
      setWrittenGrades(initialGrades);
    } catch {
      notify(t("upgrade.loadError"));
    } finally {
      if (version === requestVersion.current) setAttemptLoading(false);
    }
  }, [notify, t]);

  useEffect(() => {
    let active = true;
    examService.getById(Number(id)).then(async data => {
      if (!active) return;
      setExam(data);
      if (data.attempts?.length) await loadAttemptDetails(data.attempts[0].id);
    }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, loadAttemptDetails]);

  const handleSaveWrittenEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAttempt || savingGrades || attemptLoading) return;
    const invalid = selectedAttempt.answers?.some(answer => answer.question?.type === 'written' && (
      !writtenGrades[answer.question_id]?.marks.trim() || !Number.isFinite(Number(writtenGrades[answer.question_id]?.marks)) || Number(writtenGrades[answer.question_id]?.marks) < 0 || Number(writtenGrades[answer.question_id]?.marks) > Number(answer.question?.marks)
    ));
    if (invalid) { notify(t('upgrade.gradeValidation')); return; }

    const evaluations = Object.entries(writtenGrades).map(([qId, val]) => ({
      question_id: Number(qId),
      marks_obtained: Number(val.marks || 0),
      feedback: val.feedback,
    }));

    setSavingGrades(true);
    try {
      await attemptService.evaluateWritten(selectedAttempt.id, evaluations);
      notify(t('upgrade.saveSuccess'), 'success');
      await loadAttemptDetails(selectedAttempt.id);
      fetchExamDetails();
    } catch (err: unknown) {
      notify(apiError(err, 'Error saving written scores'));
    } finally {
      setSavingGrades(false);
    }
  };

  const handlePublishAll = async () => {
    if (!id || !exam || publishing || savingGrades) return;
    if (!(await confirm(t('upgrade.publishPrompt', { title: exam.title, count: exam.attempts?.filter(attempt => attempt.status !== 'in_progress').length || 0 })))) return;

    setPublishing(true);
    try {
      await resultService.publishExamResults(Number(id));
      notify(t("upgrade.actionSuccess"), "success");
      fetchExamDetails();
    } catch (err: unknown) {
      notify(apiError(err, 'Error publishing results'));
    } finally {
      setPublishing(false);
    }
  };

  if (loadError) return <LoadError />;
  const pending = exam?.attempts?.filter(attempt => attempt.status === 'submitted') || [];
  const selectAttempt = async (attemptId: number) => {
    if (savingGrades) return;
    if (dirty && !(await confirm(t('upgrade.discardGrades')))) return;
    await loadAttemptDetails(attemptId);
  };
  return (
    <>
      <PageMeta
        title={`Submissions & Evaluation: ${exam?.title || 'Exam'} | University Exam System`}
        description="Grade written examination questions, view automatic MCQ scoring, and publish final class results"
      />
      <PageBreadCrumb pageTitle="Evaluation & Results Management" />
      {feedback}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-900 dark:bg-brand-950"><p className="text-sm font-medium text-brand-800 dark:text-brand-200">{t('upgrade.pending', { count: pending.length })}</p><Button variant="outline" disabled={!pending.some(item => item.id !== selectedAttempt?.id) || savingGrades || attemptLoading} onClick={() => { const next = pending.find(item => item.id !== selectedAttempt?.id); if (next) void selectAttempt(next.id); }}>{t('upgrade.nextReview')}</Button></div>

      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-brand-500 uppercase">{exam?.course?.code}</span>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white/90">
              {exam?.title}
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Total Marks: {exam?.total_marks} • Pass: {exam?.pass_marks} • Total Examinees: {exam?.attempts?.length || 0}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/teacher/exams">
              <Button variant="outline" size="sm">← Back to Exams</Button>
            </Link>
            <Link to={`/teacher/exams/${id}/results`}>
              <Button variant="outline" size="sm">📊 Grade Sheet</Button>
            </Link>
            <Button
              size="sm"
              className="bg-success-500 hover:bg-success-600 text-white font-semibold"
              onClick={handlePublishAll}
              disabled={publishing || !exam?.attempts?.length}
            >
              {publishing ? 'Publishing...' : '📢 Publish Final Results'}
            </Button>
          </div>
        </div>

        {/* Layout: Sidebar of Attempts + Main evaluation panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Submissions List */}
          <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs h-fit">
            <h3 className="font-bold text-gray-800 dark:text-white/90 text-sm mb-4">
              Student Submissions ({exam?.attempts?.length || 0})
            </h3>

            {loading ? (
              <div className="p-6 text-center text-gray-400 text-xs">Loading examinees...</div>
            ) : exam?.attempts && exam.attempts.length > 0 ? (
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {exam.attempts.map((att: ExamAttempt) => {
                  const isSelected = selectedAttempt?.id === att.id;
                  return (
                    <button type="button" disabled={savingGrades || attemptLoading}
                      aria-pressed={isSelected}
                      key={att.id}
                      onClick={() => { void selectAttempt(att.id); }}
                      className={`w-full text-start p-3.5 rounded-xl border cursor-pointer transition ${
                        isSelected
                          ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10'
                          : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-sm text-gray-800 dark:text-gray-100">
                          {att.student?.user?.name || 'Student'}
                        </span>
                        <Badge
                          color={
                            att.status === 'evaluated'
                              ? 'success'
                              : att.status === 'submitted'
                              ? 'warning'
                              : 'primary'
                          }
                          size="sm"
                        >
                          {att.status === 'evaluated' ? 'Evaluated' : 'Needs Review'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span>ID: {att.student?.student_id}</span>
                        <span className="font-bold text-brand-600 dark:text-brand-400">
                          Score: {att.total_marks_obtained || 0} / {exam?.total_marks}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-gray-500 dark:text-gray-400">
                No students have attempted this examination yet.
              </div>
            )}
          </div>

          {/* Answer Grading Details */}
          <div className="lg:col-span-2 space-y-6">
            {attemptLoading ? <p role="status" className="p-8 text-gray-600 dark:text-gray-300">{t("upgrade.loading")}</p> : selectedAttempt ? (
              <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-6">
                {/* Student Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-700">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white/90">
                      {selectedAttempt.student?.user?.name}
                    </h3>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      Student ID: {selectedAttempt.student?.student_id} • Dept: {selectedAttempt.student?.department?.code}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-end">
                      <span className="text-xs text-gray-500 dark:text-gray-400 block mb-0.5">Total Score</span>
                      <span className="text-xl font-bold text-brand-600 dark:text-brand-400">
                        {selectedAttempt.total_marks_obtained || 0} / {exam?.total_marks}
                      </span>
                    </div>
                    {selectedAttempt.result && (
                      <GradeBadge grade={selectedAttempt.result.grade} status={selectedAttempt.result.status} />
                    )}
                  </div>
                </div>

                {/* Answers list */}
                <form onSubmit={handleSaveWrittenEvaluation} className="space-y-6">
                  {selectedAttempt.answers?.map((ans, idx) => {
                    const q = ans.question;
                    const isWritten = q?.type === 'written';

                    return (
                      <div
                        key={ans.id || idx}
                        className="p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-gray-50/50 dark:bg-gray-900/30 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-brand-500 text-white font-bold text-xs flex items-center justify-center">
                              Q{idx + 1}
                            </span>
                            <span className="text-xs font-bold uppercase text-gray-400">
                              {q?.type === 'mcq' ? 'MCQ (Auto-Evaluated)' : q?.type === 'true_false' ? 'True/False (Auto)' : 'Written Question'}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                            Max {q?.marks} Marks
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                          {q?.question_text}
                        </p>

                        {/* MCQ Auto-Evaluation Display */}
                        {!isWritten ? (
                          <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-xs flex items-center justify-between">
                            <div>
                              <span className="text-gray-400 block mb-1">Student Answer:</span>
                              <span className="font-semibold text-gray-800 dark:text-gray-200">
                                {ans.selected_option_id
                                  ? q?.options?.find((o) => o.id === ans.selected_option_id)?.option_text || 'Selected Option'
                                  : 'Not Answered'}
                              </span>
                            </div>
                            <div className="text-end">
                              {ans.is_correct ? (
                                <Badge color="success" size="sm">✓ Correct (+{ans.marks_obtained} pts)</Badge>
                              ) : (
                                <Badge color="error" size="sm">✗ Incorrect (0 pts)</Badge>
                              )}
                            </div>
                          </div>
                        ) : (
                          /* Written Evaluation Form */
                          <div className="space-y-3 pt-2">
                            <div>
                              <Label>Student's Written Response:</Label>
                              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-sm text-gray-800 dark:text-gray-100 whitespace-pre-line min-h-[80px]">
                                {ans.written_answer || <span className="italic text-gray-400">No response provided by student.</span>}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <Label htmlFor={`marks-${q?.id}`}>Awarded Marks (out of {q?.marks}) <span className="text-error-500">*</span></Label>
                                <Input
                                  id={`marks-${q?.id}`}
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  max={q?.marks}
                                  placeholder="Enter score"
                                  value={writtenGrades[q!.id]?.marks || ''}
                                  onChange={(e) => {
                                    setDirty(true);
                                    setWrittenGrades({
                                      ...writtenGrades,
                                      [q!.id]: {
                                        ...writtenGrades[q!.id],
                                        marks: e.target.value,
                                      },
                                    });
                                  }}
                                  required
                                />
                              </div>

                              <div>
                                <Label htmlFor={`feedback-${q?.id}`}>Instructor Feedback (Optional)</Label>
                                <Input
                                  id={`feedback-${q?.id}`}
                                  placeholder="e.g. Well explained with diagrams"
                                  value={writtenGrades[q!.id]?.feedback || ''}
                                  onChange={(e) => {
                                    setDirty(true);
                                    setWrittenGrades({
                                      ...writtenGrades,
                                      [q!.id]: {
                                        ...writtenGrades[q!.id],
                                        feedback: e.target.value,
                                      },
                                    });
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {selectedAttempt.answers?.some((a) => a.question?.type === 'written') && (
                    <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-700">
                      <Button type="submit" size="md" disabled={savingGrades}>
                        {savingGrades ? 'Saving Scores...' : 'Save Written Evaluations & Calculate Grade'}
                      </Button>
                    </div>
                  )}
                </form>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 p-12 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 text-center text-gray-400">
                Select a student submission from the left panel to review answers.
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
