import { useSessionDraft } from '@/hooks/useSessionDraft';
import { useAuth } from '@/context/AuthContext';
import { apiError } from '@/utils/apiError';
import { useTranslation } from 'react-i18next';
import { useFeedback } from '@/hooks/useFeedback';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import Select from '@/components/form/Select';
import { courseService } from '@/services/course.service';
import { examService } from '@/services/exam.service';
import { questionService } from '@/services/question.service';
import type { Course, ExamType, QuestionType, QuestionDifficulty } from '@/types/exam.types';

interface TemporaryQuestion {
  question_text: string;
  type: QuestionType;
  marks: number;
  difficulty: QuestionDifficulty;
  options: { option_text: string; is_correct: boolean }[];
}

export default function ExamCreate() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const draftKey = 'suems-exam-draft-' + user?.id;
  const [createdId, setCreatedId] = useState<number | null>(() => {
    try { const saved = Number(sessionStorage.getItem(draftKey + '-created')); return saved > 0 ? saved : null; } catch { return null; }
  });
  const { notify, feedback, } = useFeedback();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [courses, setCourses] = useState<Course[]>([]);
  const [saving, setSaving] = useState(false);

  // Step 1: Exam Info
  const [examInfo, setExamInfo, infoStored] = useSessionDraft(draftKey + "-info", () => ({
    course_id: '',
    title: '',
    type: 'midterm' as ExamType,
    total_marks: '50',
    pass_marks: '20',
    duration_minutes: '60',
    scheduled_at: new Date(Date.now() + 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
  }));

  // Step 2: Questions
  const [questions, setQuestions, questionsStored] = useSessionDraft<TemporaryQuestion[]>(draftKey + "-questions", [
    {
      question_text: '',
      type: 'mcq',
      marks: 5,
      difficulty: 'medium',
      options: [
        { option_text: '', is_correct: true },
        { option_text: '', is_correct: false },
        { option_text: '', is_correct: false },
        { option_text: '', is_correct: false },
      ],
    },
  ]);

  useEffect(() => {
    courseService.getAll().then((data) => {
      setCourses(data);
      if (data.length > 0) {
        setExamInfo((prev) => ({ ...prev, course_id: prev.course_id || String(data[0].id) }));
      }
    }).catch(() => notify(t("upgrade.loadError")));
  }, [notify, setExamInfo, t]);

  const handleAddQuestion = (type: QuestionType = 'mcq') => {
    if (type === 'mcq') {
      setQuestions([
        ...questions,
        {
          question_text: '',
          type: 'mcq',
          marks: 5,
          difficulty: 'medium',
          options: [
            { option_text: '', is_correct: true },
            { option_text: '', is_correct: false },
            { option_text: '', is_correct: false },
            { option_text: '', is_correct: false },
          ],
        },
      ]);
    } else if (type === 'true_false') {
      setQuestions([
        ...questions,
        {
          question_text: '',
          type: 'true_false',
          marks: 2,
          difficulty: 'easy',
          options: [
            { option_text: 'True', is_correct: true },
            { option_text: 'False', is_correct: false },
          ],
        },
      ]);
    } else {
      setQuestions([
        ...questions,
        {
          question_text: '',
          type: 'written',
          marks: 10,
          difficulty: 'hard',
          options: [],
        },
      ]);
    }
  };

  const handleRemoveQuestion = (index: number) => {
    setQuestions(questions.filter((_, idx) => idx !== index));
  };

  const validDetails = () => !!examInfo.course_id && !!examInfo.title.trim() && Number.isInteger(Number(examInfo.total_marks)) && Number(examInfo.total_marks) > 0 && Number(examInfo.pass_marks) >= 1 && Number(examInfo.pass_marks) <= Number(examInfo.total_marks) && Number.isInteger(Number(examInfo.duration_minutes)) && Number(examInfo.duration_minutes) >= 1 && Number(examInfo.duration_minutes) <= 300 && Number.isFinite(new Date(examInfo.scheduled_at).getTime());
  const questionMarks = questions.reduce((sum, question) => sum + Number(question.marks), 0);
  const validQuestions = () => questions.length > 0 && questionMarks === Number(examInfo.total_marks) && questions.every(question => question.question_text.trim() && Number.isFinite(Number(question.marks)) && Number(question.marks) > 0 && (question.type === 'written' || (question.options.length >= 2 && question.options.every(option => option.option_text.trim()) && question.options.filter(option => option.is_correct).length === 1)));

  const handleFinalSubmit = async (publishImmediately: boolean = false) => {
    if (saving) return;
    if (createdId) { navigate('/teacher/exams/' + createdId + '/questions', { state: { partial: true } }); return; }
    if (!validDetails()) { notify(t('upgrade.detailsInvalid')); setStep(1); return; }
    if (!validQuestions()) { notify(t('upgrade.questionsInvalid')); setStep(2); return; }
    let created: number | null = null;
    setSaving(true);
    try {
      // 1. Create Exam
      const exam = await examService.create({
        course_id: Number(examInfo.course_id),
        title: examInfo.title,
        type: examInfo.type,
        total_marks: Number(examInfo.total_marks),
        pass_marks: Number(examInfo.pass_marks),
        duration_minutes: Number(examInfo.duration_minutes),
        scheduled_at: examInfo.scheduled_at,
      });

      created = exam.id;
      setCreatedId(exam.id);
      try { sessionStorage.setItem(draftKey + '-created', String(exam.id)); } catch { /* In-memory duplicate protection remains active. */ }
      // 2. Create Questions
      for (const q of questions) {
        if (q.question_text.trim()) {
          await questionService.create({
            exam_id: exam.id,
            question_text: q.question_text,
            type: q.type,
            marks: q.marks,
            difficulty: q.difficulty,
            options: q.type !== 'written' ? q.options : undefined,
          });
        }
      }

      // 3. Publish if requested
      if (publishImmediately) {
        await examService.publish(exam.id);
      }

      try {
        sessionStorage.removeItem(draftKey + '-info');
        sessionStorage.removeItem(draftKey + '-questions');
        sessionStorage.removeItem(draftKey + '-created');
      } catch { /* The server save succeeded; storage cleanup must not report it as a failed save. */ }
      navigate(`/teacher/exams/${exam.id}/questions`);
    } catch (err: unknown) {
      if (created) { navigate('/teacher/exams/' + created + '/questions', { state: { partial: true } }); }
      else notify(apiError(err, t('upgrade.loadError')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageMeta
        title="Create Examination | University Exam System"
        description="Multi-step examination creation wizard for faculty members"
      />
      <PageBreadCrumb pageTitle="Schedule New Examination" />
      {feedback}
      <div role="status" className="mb-5 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-800 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-200"><p>{t(infoStored && questionsStored ? 'upgrade.draftSaved' : 'upgrade.draftError')}</p><p className="mt-1 font-semibold">{t('upgrade.summary', { count: questions.length, marks: questionMarks, total: examInfo.total_marks })}</p></div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Wizard Steps Navigation */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex items-center justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                step >= 1 ? 'bg-brand-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
              }`}
            >
              1
            </span>
            <span className={`text-sm font-semibold ${step >= 1 ? 'text-gray-800 dark:text-white' : 'text-gray-400'}`}>
              Exam Details
            </span>
          </div>
          <div className="h-0.5 flex-1 mx-4 bg-gray-100 dark:bg-gray-700" />
          <div className="flex items-center gap-3">
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                step >= 2 ? 'bg-brand-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
              }`}
            >
              2
            </span>
            <span className={`text-sm font-semibold ${step >= 2 ? 'text-gray-800 dark:text-white' : 'text-gray-400'}`}>
              Question Bank
            </span>
          </div>
          <div className="h-0.5 flex-1 mx-4 bg-gray-100 dark:bg-gray-700" />
          <div className="flex items-center gap-3">
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                step >= 3 ? 'bg-brand-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
              }`}
            >
              3
            </span>
            <span className={`text-sm font-semibold ${step >= 3 ? 'text-gray-800 dark:text-white' : 'text-gray-400'}`}>
              Review & Schedule
            </span>
          </div>
        </div>

        {/* STEP 1: Exam Info */}
        {step === 1 && (
          <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-5">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white/90">
              Step 1: Examination General Information
            </h3>

            <div>
              <Label>Academic Course <span className="text-error-500">*</span></Label>
              <Select
                options={courses.map((c) => ({
                  value: String(c.id),
                  label: `${c.code} - ${c.name} (${c.department?.code || ''})`,
                }))}
                value={examInfo.course_id}
                onChange={(val) => setExamInfo({ ...examInfo, course_id: val })}
              />
            </div>

            <div>
              <Label>Examination Title <span className="text-error-500">*</span></Label>
              <Input
                placeholder="e.g. Midterm Examination - Fall 2026"
                value={examInfo.title}
                onChange={(e) => setExamInfo({ ...examInfo, title: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Exam Type <span className="text-error-500">*</span></Label>
                <Select
                  options={[
                    { value: 'midterm', label: 'Midterm Examination' },
                    { value: 'final', label: 'Final Examination' },
                    { value: 'quiz', label: 'Class Quiz' },
                    { value: 'class_test', label: 'Class Test' },
                  ]}
                  value={examInfo.type}
                  onChange={(val) => setExamInfo({ ...examInfo, type: val as ExamType })}
                />
              </div>

              <div>
                <Label>Scheduled Date & Time <span className="text-error-500">*</span></Label>
                <Input
                  type="datetime-local"
                  value={examInfo.scheduled_at}
                  onChange={(e) => setExamInfo({ ...examInfo, scheduled_at: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label>Duration (Minutes) <span className="text-error-500">*</span></Label>
                <Input
                  type="number"
                  min="5"
                  max="300"
                  value={examInfo.duration_minutes}
                  onChange={(e) => setExamInfo({ ...examInfo, duration_minutes: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label>Total Marks <span className="text-error-500">*</span></Label>
                <Input
                  type="number"
                  min="1"
                  value={examInfo.total_marks}
                  onChange={(e) => setExamInfo({ ...examInfo, total_marks: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label>Pass Marks <span className="text-error-500">*</span></Label>
                <Input
                  type="number"
                  min="1"
                  value={examInfo.pass_marks}
                  onChange={(e) => setExamInfo({ ...examInfo, pass_marks: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button
                onClick={() => {
                  if (!validDetails()) {
                    notify(t("upgrade.detailsInvalid"));
                    return;
                  }
                  setStep(2);
                }}
              >
                Continue to Questions →
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: Question Setup */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-3 items-center justify-between bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <div>
                <h3 className="text-lg font-bold text-gray-800 dark:text-white/90">
                  Step 2: Add Questions ({questions.length})
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Configure MCQ with strictly automatic evaluation, True/False, or written questions
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => handleAddQuestion('mcq')}>
                  + MCQ
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleAddQuestion('true_false')}>
                  + True/False
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleAddQuestion('written')}>
                  + Written
                </Button>
              </div>
            </div>

            {questions.map((q, qIndex) => (
              <div
                key={qIndex}
                className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-brand-500 text-white font-bold text-xs flex items-center justify-center">
                      {qIndex + 1}
                    </span>
                    <span className="text-xs font-bold uppercase text-gray-500">
                      {q.type === 'mcq' ? 'Multiple Choice Question' : q.type === 'true_false' ? 'True / False' : 'Written Question'}
                    </span>
                  </div>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(qIndex)}
                      className="text-xs font-semibold text-error-500 hover:text-error-600"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div>
                  <Label>Question Prompt <span className="text-error-500">*</span></Label>
                  <textarea
                    rows={2}
                    placeholder="Enter the question text here..."
                    value={q.question_text}
                    onChange={(e) => {
                      const updated = [...questions];
                      updated[qIndex].question_text = e.target.value;
                      setQuestions(updated);
                    }}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-3 text-sm text-gray-800 dark:text-gray-100 focus:border-brand-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Marks</Label>
                    <Input
                      type="number"
                      value={String(q.marks)}
                      onChange={(e) => {
                        const updated = [...questions];
                        updated[qIndex].marks = Number(e.target.value);
                        setQuestions(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Difficulty Level</Label>
                    <Select
                      options={[
                        { value: 'easy', label: 'Easy' },
                        { value: 'medium', label: 'Medium' },
                        { value: 'hard', label: 'Hard' },
                      ]}
                      value={q.difficulty}
                      onChange={(val) => {
                        const updated = [...questions];
                        updated[qIndex].difficulty = val as QuestionDifficulty;
                        setQuestions(updated);
                      }}
                    />
                  </div>
                </div>

                {/* Options for MCQ / True False */}
                {q.type !== 'written' && (
                  <div className="space-y-2 pt-2">
                    <Label>Answer Options (Check radio for correct answer):</Label>
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-3">
                        <input
                          type="radio"
                          name={`correct_${qIndex}`}
                          checked={opt.is_correct}
                          onChange={() => {
                            const updated = [...questions];
                            updated[qIndex].options = updated[qIndex].options.map((o, idx) => ({
                              ...o,
                              is_correct: idx === optIndex,
                            }));
                            setQuestions(updated);
                          }}
                          className="w-4 h-4 text-brand-600 focus:ring-brand-500"
                        />
                        <Input
                          placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                          value={opt.option_text}
                          onChange={(e) => {
                            const updated = [...questions];
                            updated[qIndex].options[optIndex].option_text = e.target.value;
                            setQuestions(updated);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {q.type === 'true_false' && (
                  <div className="pt-2">
                    <Label>Select Correct Answer:</Label>
                    <div className="flex gap-4">
                      {q.options.map((opt, optIndex) => (
                        <label
                          key={optIndex}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl border cursor-pointer ${
                            opt.is_correct ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10 font-bold' : 'border-gray-200 dark:border-gray-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`tf_correct_${qIndex}`}
                            checked={opt.is_correct}
                            onChange={() => {
                              const updated = [...questions];
                              updated[qIndex].options = updated[qIndex].options.map((o, idx) => ({
                                ...o,
                                is_correct: idx === optIndex,
                              }));
                              setQuestions(updated);
                            }}
                          />
                          <span>{opt.option_text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            <div className="flex items-center justify-between pt-4">
              <Button variant="outline" onClick={() => setStep(1)}>
                ← Back to Details
              </Button>
              <Button onClick={() => { if (!validQuestions()) { notify(t("upgrade.questionsInvalid")); return; } setStep(3); }}>
                Review Examination →
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Review & Schedule */}
        {step === 3 && (
          <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white/90">
              Step 3: Review & Finalize
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-700/40 rounded-xl">
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400 block">Title</span>
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{examInfo.title}</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400 block">Duration</span>
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{examInfo.duration_minutes} Minutes</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400 block">Total Marks</span>
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{examInfo.total_marks} Marks</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400 block">Questions</span>
                <span className="text-sm font-bold text-brand-600 dark:text-brand-400">{questions.length} Items</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button variant="outline" onClick={() => setStep(2)}>
                ← Back to Questions
              </Button>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={() => handleFinalSubmit(false)}
                >
                  {saving ? 'Saving...' : 'Save as Draft'}
                </Button>
                <Button
                  disabled={saving}
                  onClick={() => handleFinalSubmit(true)}
                >
                  {saving ? 'Publishing...' : 'Save & Publish Immediately 🚀'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
