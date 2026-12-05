import { useTranslation } from 'react-i18next';
import { useFeedback } from '@/hooks/useFeedback';
import { AnswerSaveQueue, type DraftAnswer, type SaveStatus } from '@/utils/answerSaveQueue';
import { examService } from '@/services/exam.service';
import { apiError } from '@/utils/apiError';
import ExamReadiness from '@/components/exam/ExamReadiness';
import LoadError from '@/components/common/LoadError';
import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import Button from '@/components/ui/button/Button';
import { attemptService } from '@/services/attempt.service';
import type { Exam, ExamAttempt } from '@/types/exam.types';
import QuestionCard from '@/components/exam/QuestionCard';
import QuestionNavigator from '@/components/exam/QuestionNavigator';
import ExamTimer from '@/components/exam/ExamTimer';
import TimeUpModal from '@/components/exam/TimeUpModal';
import GradeBadge from '@/components/exam/GradeBadge';

export default function ExamAttemptPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { confirm, feedback } = useFeedback();
  const [preview, setPreview] = useState<Exam | null>(null);
  const [startError, setStartError] = useState('');
  const [starting, setStarting] = useState(false);
  const [saveState, setSaveState] = useState<SaveStatus>('saved');
  const [submitError, setSubmitError] = useState('');
  const submitting = useRef(false);
  const [queue] = useState(() => new AnswerSaveQueue(() => Promise.reject(new Error('No active attempt'))));
  const [clock, setClock] = useState(Date.now);
  useEffect(() => { const timer = window.setInterval(() => setClock(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => queue.subscribe(setSaveState), [queue]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (queue.status !== 'saved') { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [queue]);

  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  useEffect(() => {
    if (!attempt) return;
    return queue.subscribe(status => {
      try {
        const key = 'suems-unsaved-answers-' + attempt.id;
        if (status === 'saved') sessionStorage.removeItem(key);
        else sessionStorage.setItem(key, JSON.stringify(queue.snapshot()));
      } catch { /* Saving to the server remains available if local storage is unavailable. */ }
    });
  }, [attempt, queue]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);

  // Map of answers: { [questionId: number]: { selected_option_id?: number | null; written_answer?: string | null } }
  const [answers, setAnswers] = useState<{ [qId: number]: { selected_option_id?: number | null; written_answer?: string | null } }>({});

  // Submitting / Time Up states
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState<ExamAttempt | null>(null);

  // Read-only readiness check: visiting this page does not start the timer.
  useEffect(() => {
    let active = true;
    examService.getAvailableForStudent().then(data => {
      if (active) setPreview(data.find(exam => exam.id === Number(id)) || null);
    }).catch(() => { if (active) setStartError(t('upgrade.loadError')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, t]);

  const begin = async () => {
    if (!id || starting) return;
    setStarting(true); setStartError('');
    try {
      const data = await attemptService.startAttempt(Number(id));
      queue.setWriter((question_id, answer) => attemptService.saveAnswer(data.id, { question_id, ...answer }));
      setAttempt(data);
      if (data.status !== 'in_progress') setSubmittedAttempt(data);
      const existing: Record<number, DraftAnswer> = {};
      data.answers?.forEach(answer => { existing[answer.question_id] = { selected_option_id: answer.selected_option_id, written_answer: answer.written_answer }; });
      if (data.status === 'in_progress') {
        try {
          const recovered = JSON.parse(sessionStorage.getItem('suems-unsaved-answers-' + data.id) || '{}') as Record<number, DraftAnswer>;
          for (const question of data.exam?.questions || []) {
            const answer = recovered[question.id];
            if (answer && (typeof answer.written_answer === 'string' || typeof answer.selected_option_id === 'number')) {
              existing[question.id] = answer;
              void queue.enqueue(question.id, answer);
            }
          }
        } catch { /* Existing server answers are still available. */ }
      }
      setAnswers(existing);
    } catch (error) { setStartError(apiError(error, t('upgrade.startError'))); }
    finally { setStarting(false); }
  };

  const save = (qId: number, answer: DraftAnswer) => {
    if (submitting.current || isTimeUp || !attempt || attempt.status !== 'in_progress') return;
    setAnswers(prev => ({ ...prev, [qId]: answer }));
    void queue.enqueue(qId, answer);
  };
  const handleSelectOption = (qId: number, optId: number) => save(qId, { ...answers[qId], selected_option_id: optId });
  const handleWrittenChange = (qId: number, text: string) => save(qId, { ...answers[qId], written_answer: text });

  const handleSubmitExam = async () => {
    if (!attempt || submitting.current) return;
    submitting.current = true; setIsSubmitting(true); setSubmitError('');
    try {
      await queue.flush();
      const result = await attemptService.submitAttempt(attempt.id);
      setSubmittedAttempt(result); setIsTimeUp(false);
    } catch (error) { setSubmitError(apiError(error, t('upgrade.submitError'))); }
    finally { submitting.current = false; setIsSubmitting(false); }
  };

  const handleTimeUp = () => {
    setIsTimeUp(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-sm text-gray-500">Preparing examination environment...</span>
      </div>
    );
  }

  if (!attempt && !submittedAttempt) {
    if (!preview) return <LoadError />;
    return <ExamReadiness exam={preview} busy={starting} error={startError} onBegin={begin} />;
  }

  // Submitted / Finished state
  if (submittedAttempt) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <PageMeta
          title="Exam Submitted | University Exam System"
          description="Examination submitted successfully"
        />
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 sm:p-12 text-center border border-gray-200/80 dark:border-gray-700/80 shadow-md">
          <div className="w-20 h-20 bg-success-50 dark:bg-success-500/10 text-success-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 dark:text-white/90 mb-2">
            Examination Submitted Successfully!
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
            Your answers for <strong>{attempt?.exam?.title || 'this examination'}</strong> have been recorded and sent for evaluation.
          </p>

          {/* Quick Score Card if evaluated */}
          {submittedAttempt.status === 'evaluated' && submittedAttempt.result ? (
            <div className="p-6 bg-gray-50 dark:bg-gray-700/40 rounded-2xl mb-8 max-w-sm mx-auto">
              <span className="text-xs font-semibold text-gray-400 block mb-2">Automatic Evaluation Result</span>
              <div className="text-3xl font-extrabold text-brand-600 dark:text-brand-400 mb-2">
                {submittedAttempt.result.obtained_marks} / {submittedAttempt.result.total_marks}
              </div>
              <div className="flex justify-center mb-1">
                <GradeBadge grade={submittedAttempt.result.grade} status={submittedAttempt.result.status} />
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Score: {submittedAttempt.result.percentage}%
              </span>
            </div>
          ) : (
            <div className="p-4 bg-brand-50 dark:bg-brand-500/10 rounded-2xl mb-8 text-xs text-brand-700 dark:text-brand-300">
              ℹ️ Your multiple-choice answers are auto-evaluated. Written answers are waiting for faculty grading. Results will appear once published.
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/student/results">
              <Button size="md" className="w-full sm:w-auto">
                View My Results
              </Button>
            </Link>
            <Link to="/student/exams">
              <Button variant="outline" size="md" className="w-full sm:w-auto">
                Back to Available Exams
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const questions = attempt?.exam?.questions || [];
  const currentQuestion = questions[currentIdx];
  const totalDurationSeconds = (attempt?.exam?.duration_minutes || 60) * 60;

  // Calculate elapsed time from started_at
  const startedAtTime = attempt?.started_at ? new Date(attempt.started_at).getTime() : clock;
  const elapsedSeconds = Math.max(0, Math.floor((clock - startedAtTime) / 1000));
  const remainingSeconds = Math.max(0, totalDurationSeconds - elapsedSeconds);

  const answeredQuestionIds = Object.keys(answers)
    .filter((qId) => {
      const a = answers[Number(qId)];
      return a && (a.selected_option_id !== undefined && a.selected_option_id !== null || (a.written_answer && a.written_answer.trim().length > 0));
    })
    .map(Number);

  const requestSubmit = async () => {
    if (await confirm(t('upgrade.submitConfirm', { done: answeredQuestionIds.length, total: questions.length }))) await handleSubmitExam();
  };

  return (
    <>
      {feedback}
      <PageMeta
        title={`Exam: ${attempt?.exam?.title || 'Exam'} | University Exam System`}
        description="Active online university examination session"
      />

      <div className="space-y-6">
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
          <span>{t(saveState === 'error' ? 'upgrade.saveError' : saveState === 'saving' ? 'upgrade.saving' : 'upgrade.saved')}</span>
          {saveState === 'error' && <Button variant="outline" onClick={() => { void queue.flush().catch(() => setSubmitError(t('upgrade.saveError'))); }}>{t('upgrade.retrySave')}</Button>}
          <span>{t('upgrade.progress', { done: answeredQuestionIds.length, total: questions.length })}</span>
        </div>
        {submitError && <p role="alert" className="rounded-xl bg-error-50 p-4 text-error-700 dark:bg-error-950 dark:text-error-200">{submitError}</p>}
        {/* Exam Navigation Header Bar */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4 sticky top-20 z-40">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-brand-500 uppercase">
                {attempt?.exam?.course?.code}
              </span>
              <span className="text-gray-300">•</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {questions.length} Total Questions
              </span>
            </div>
            <h1 className="text-lg font-bold text-gray-800 dark:text-white/90">
              {attempt?.exam?.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Exam Countdown Timer */}
            <ExamTimer
              remainingSeconds={remainingSeconds}
              onTimeUp={handleTimeUp}
            />

            <Button
              size="sm"
              className="bg-brand-500 hover:bg-brand-600 text-white font-semibold shadow-xs"
              onClick={requestSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Exam'}
            </Button>
          </div>
        </div>

        {/* Exam Body Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Question Display */}
          <div className="lg:col-span-2 space-y-6">
            {currentQuestion ? (
              <>
                <fieldset disabled={isSubmitting || isTimeUp}><QuestionCard
                  disabled={isSubmitting || isTimeUp}
                  question={currentQuestion}
                  questionNumber={currentIdx + 1}
                  selectedOptionId={answers[currentQuestion.id]?.selected_option_id}
                  writtenAnswer={answers[currentQuestion.id]?.written_answer}
                  onSelectOption={(optId) => handleSelectOption(currentQuestion.id, optId)}
                  onChangeWrittenAnswer={(text) => handleWrittenChange(currentQuestion.id, text)}
                /></fieldset>

                {/* Bottom Navigation Buttons */}
                <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentIdx === 0}
                    onClick={() => {
                      setCurrentIdx((prev) => Math.max(0, prev - 1));
                    }}
                  >
                    ← Previous
                  </Button>

                  <span className="text-xs font-semibold text-gray-400">
                    Question {currentIdx + 1} of {questions.length}
                  </span>

                  {currentIdx < questions.length - 1 ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setCurrentIdx((prev) => Math.min(questions.length - 1, prev + 1));
                      }}
                    >
                      Next Question →
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="bg-success-500 hover:bg-success-600 text-white"
                      onClick={requestSubmit}
                    >
                      Complete & Submit ✓
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white dark:bg-gray-800 p-12 rounded-2xl text-center text-gray-400">
                No questions found for this examination.
              </div>
            )}
          </div>

          {/* Sidebar Question Palette */}
          <div className="space-y-6">
            <QuestionNavigator
              questions={questions}
              currentQuestionIndex={currentIdx}
              answeredQuestionIds={answeredQuestionIds}
              onSelectQuestion={(idx) => {
                setCurrentIdx(idx);
              }}
            />

            {/* Exam Details Card */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200/80 dark:border-gray-700/80 shadow-xs text-xs text-gray-500 dark:text-gray-400 space-y-2">
              <h4 className="font-bold text-gray-800 dark:text-white/90 text-sm mb-3">
                Exam Instructions
              </h4>
              <p>• MCQ and True/False questions are automatically scored upon submission.</p>
              <p>• Your selections are auto-saved in real time as you answer.</p>
              <p>• When the timer reaches zero, the exam will automatically prompt for submission.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Non-dismissable Time Up Modal */}
      <TimeUpModal
        isOpen={isTimeUp}
        error={submitError}
        onSubmit={handleSubmitExam}
        isSubmitting={isSubmitting}
      />
    </>
  );
}
