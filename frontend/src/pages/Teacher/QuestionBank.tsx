import LoadError from '@/components/common/LoadError';
import { useLocation } from 'react-router';
import { Modal } from '@/components/ui/modal';
import { apiError } from '@/utils/apiError';
import { useFeedback } from '@/hooks/useFeedback';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import Select from '@/components/form/Select';
import { examService } from '@/services/exam.service';
import { questionService } from '@/services/question.service';
import type { Exam, Question, QuestionType, QuestionDifficulty } from '@/types/exam.types';
import Badge from '@/components/ui/badge/Badge';

export default function QuestionBank() {
  const { t } = useTranslation();
  const { notify, confirm, feedback, clearFeedback } = useFeedback();
  const { id } = useParams<{ id: string }>();
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const location = useLocation();
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState<QuestionType>('mcq');
  const [marks, setMarks] = useState('5');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('medium');
  const [options, setOptions] = useState([
    { option_text: '', is_correct: true },
    { option_text: '', is_correct: false },
    { option_text: '', is_correct: false },
    { option_text: '', is_correct: false },
  ]);
  const [saving, setSaving] = useState(false);

  const fetchExamAndQuestions = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const examData = await examService.getById(Number(id));
      setExam(examData);
      const qData = await questionService.getByExam(Number(id));
      setQuestions(qData);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamAndQuestions();
  }, [id]);

  const handleOpenAdd = () => {
    clearFeedback();
    setEditingQuestion(null);
    setQuestionText('');
    setQuestionType('mcq');
    setMarks('5');
    setDifficulty('medium');
    setOptions([
      { option_text: '', is_correct: true },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
    ]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (q: Question) => {
    clearFeedback();
    setEditingQuestion(q);
    setQuestionText(q.question_text);
    setQuestionType(q.type);
    setMarks(String(q.marks));
    setDifficulty(q.difficulty);
    if (q.options && q.options.length > 0) {
      setOptions(q.options.map((o) => ({ option_text: o.option_text, is_correct: o.is_correct })));
    } else {
      setOptions([
        { option_text: '', is_correct: true },
        { option_text: '', is_correct: false },
      ]);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    clearFeedback();
    if (!id) return;
    if (!questionText.trim() || !Number.isFinite(Number(marks)) || Number(marks) <= 0 || (questionType !== 'written' && (options.some(option => !option.option_text.trim()) || options.filter(option => option.is_correct).length !== 1))) {
      notify(t('upgrade.questionInvalid')); return;
    }
    setSaving(true);
    try {
      const payload: any = {
        exam_id: Number(id),
        question_text: questionText,
        type: questionType,
        marks: Number(marks),
        difficulty,
        options: questionType !== 'written' ? options : undefined,
      };

      if (editingQuestion) {
        await questionService.update(editingQuestion.id, payload);
      } else {
        await questionService.create(payload);
      }
      setIsModalOpen(false);
      notify(t('upgrade.saveSuccess'), 'success');
      fetchExamAndQuestions();
    } catch (err: unknown) {
      notify(apiError(err, 'Error saving question'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (questionId: number) => {
    if (!(await confirm('Delete this question?'))) return;
    try {
      await questionService.delete(questionId);
      fetchExamAndQuestions();
    } catch (err: unknown) {
      notify(apiError(err, 'Error deleting question'));
    }
  };

  if (loadError) return <LoadError />;
  return (
    <>
      <PageMeta
        title={`Question Bank: ${exam?.title || 'Exam'} | University Exam System`}
        description="Manage examination questions, MCQ options, and answer keys"
      />
      <PageBreadCrumb pageTitle="Question Bank" />
      {location.state?.partial && <p role="alert" className="mb-5 rounded-xl bg-warning-50 p-4 text-warning-800 dark:bg-warning-950 dark:text-warning-200">{t("upgrade.draftPartial")}</p>}
      {feedback}

      <div className="space-y-6">
        {/* Exam Header Card */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-brand-500 uppercase">{exam?.course?.code}</span>
              <span className="text-gray-300">•</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{exam?.type} Exam</span>
            </div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white/90">
              {exam?.title}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/teacher/exams">
              <Button variant="outline" size="sm">← Back to Exams</Button>
            </Link>
            <Button size="sm" onClick={handleOpenAdd}>+ Add Question</Button>
          </div>
        </div>

        {/* Questions List */}
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <span className="text-sm text-gray-400">Loading questions...</span>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.length > 0 ? (
              questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-brand-500 text-white font-bold text-xs flex items-center justify-center">
                        Q{idx + 1}
                      </span>
                      <span className="text-xs font-bold uppercase text-gray-500">
                        {q.type === 'mcq' ? 'Multiple Choice' : q.type === 'true_false' ? 'True / False' : 'Written'}
                      </span>
                      <Badge
                        color={q.difficulty === 'easy' ? 'success' : q.difficulty === 'medium' ? 'warning' : 'error'}
                        size="sm"
                      >
                        {q.difficulty}
                      </Badge>
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                        ({q.marks} Marks)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(q)}
                        className="text-xs font-semibold text-brand-500 hover:text-brand-600 px-2 py-1 bg-brand-50 dark:bg-brand-500/10 rounded-md"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(q.id)}
                        className="text-xs font-semibold text-error-500 hover:text-error-600 px-2 py-1 bg-error-50 dark:bg-error-500/10 rounded-md"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <p className="text-base font-medium text-gray-800 dark:text-white/90 whitespace-pre-line">
                    {q.question_text}
                  </p>

                  {/* Options */}
                  {q.type !== 'written' && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      {q.options.map((opt, oIdx) => (
                        <div
                          key={opt.id || oIdx}
                          className={`flex items-center justify-between p-3 rounded-xl border text-sm ${
                            opt.is_correct
                              ? 'border-success-500 bg-success-50/50 dark:bg-success-500/10 text-success-700 dark:text-success-400 font-semibold'
                              : 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-700/20 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs uppercase opacity-75">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            <span>{opt.option_text}</span>
                          </div>
                          {opt.is_correct && (
                            <span className="text-xs bg-success-500 text-white px-2 py-0.5 rounded-md font-bold">
                              ✓ Correct Answer
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="bg-white dark:bg-gray-800 p-12 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 text-center text-gray-400">
                No questions in this exam yet. Click '+ Add Question' above!
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <Modal isOpen={isModalOpen} onClose={() => { if (!saving) setIsModalOpen(false); }} ariaLabel={t("upgrade.editRecord")} className="max-w-2xl" showCloseButton={!saving}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-xl w-full p-6 border border-gray-100 dark:border-gray-700 my-8">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white/90 mb-4">
              {editingQuestion ? 'Edit Question' : 'Add New Question'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {feedback}
              <div>
                <Label htmlFor="field-Teacher-QuestionBank-1">Question Type</Label>
                <Select id="field-Teacher-QuestionBank-1"
                  options={[
                    { value: 'mcq', label: 'Multiple Choice (MCQ)' },
                    { value: 'true_false', label: 'True / False' },
                    { value: 'written', label: 'Written / Descriptive' },
                  ]}
                  value={questionType}
                  onChange={(val: any) => {
                    setQuestionType(val);
                    if (val === 'true_false') {
                      setOptions([
                        { option_text: 'True', is_correct: true },
                        { option_text: 'False', is_correct: false },
                      ]);
                    }
                  }}
                />
              </div>

              <div>
                <Label htmlFor="field-Teacher-QuestionBank-2">Question Text <span className="text-error-500">*</span></Label>
                <textarea
                  rows={3}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Enter the complete question here..."
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-3 text-sm text-gray-800 dark:text-gray-100 focus:border-brand-500 focus:outline-hidden"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Marks</Label>
                  <Input id="field-Teacher-QuestionBank-2"
                    type="number"
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="field-Teacher-QuestionBank-3">Difficulty</Label>
                  <Select id="field-Teacher-QuestionBank-3"
                    options={[
                      { value: 'easy', label: 'Easy' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'hard', label: 'Hard' },
                    ]}
                    value={difficulty}
                    onChange={(val: any) => setDifficulty(val)}
                  />
                </div>
              </div>

              {/* Options for MCQ */}
              {questionType === 'mcq' && (
                <div className="space-y-2 pt-2">
                  <Label>Options (Select radio for correct answer):</Label>
                  {options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="correct_option"
                        checked={opt.is_correct}
                        onChange={() => {
                          setOptions(
                            options.map((o, idx) => ({
                              ...o,
                              is_correct: idx === oIdx,
                            }))
                          );
                        }}
                        className="w-4 h-4 text-brand-600 focus:ring-brand-500"
                      />
                      <Input
                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        value={opt.option_text}
                        onChange={(e) => {
                          const updated = [...options];
                          updated[oIdx].option_text = e.target.value;
                          setOptions(updated);
                        }}
                        required
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Options for True / False */}
              {questionType === 'true_false' && (
                <div className="pt-2">
                  <Label>Correct Answer:</Label>
                  <div className="flex gap-4">
                    {options.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl border cursor-pointer ${
                          opt.is_correct
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10 font-bold'
                            : 'border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="tf_correct"
                          checked={opt.is_correct}
                          onChange={() => {
                            setOptions(
                              options.map((o, idx) => ({
                                ...o,
                                is_correct: idx === oIdx,
                              }))
                            );
                          }}
                        />
                        <span>{opt.option_text}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <Button type="button" variant="outline" size="sm" disabled={saving}
                  onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? 'Saving...' : editingQuestion ? 'Save Changes' : 'Add Question'}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </>
  );
}
