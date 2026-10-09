import { useTranslation } from 'react-i18next';
import React from 'react';
import { Link } from 'react-router';
import type { Exam, UserRole } from '../../types/exam.types';
import StatusBadge from './StatusBadge';
import Badge from '../ui/badge/Badge';

interface ExamCardProps {
  exam: Exam;
  role?: UserRole | null;
  onActionClick?: (exam: Exam) => void;
}

const ExamCard: React.FC<ExamCardProps> = ({ exam, role }) => {
  const { t } = useTranslation();
  const isStudent = role === 'student';
  const attempt = isStudent ? exam.student_attempt || exam.attempts?.[0] : null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200/80 dark:border-gray-700/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <span className="text-xs font-semibold text-brand-500 uppercase tracking-wider block mb-1">
              {exam.course?.code || 'COURSE'}
            </span>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white/90 break-words">
              {exam.title}
            </h3>
          </div>
          <StatusBadge status={exam.status} />
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-1">
          {exam.course?.name}
        </p>

        <div className="grid grid-cols-3 gap-2 py-3 px-3.5 bg-gray-50 dark:bg-gray-700/40 rounded-xl mb-5 text-center">
          <div>
            <span className="text-xs text-gray-500 dark:text-gray-400 block">Duration</span>
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              {exam.duration_minutes}m
            </span>
          </div>
          <div className="border-x border-gray-200 dark:border-gray-600/50">
            <span className="text-xs text-gray-400 dark:text-gray-500 block">Marks</span>
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              {exam.total_marks}
            </span>
          </div>
          <div>
            <span className="text-xs text-gray-400 dark:text-gray-500 block">Pass</span>
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              {exam.pass_marks}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-5">
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span>
            {new Date(exam.scheduled_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      </div>

      <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
        {isStudent ? (
          attempt?.status === 'submitted' || attempt?.status === 'evaluated' ? (
            <div className="flex items-center justify-between">
              <Badge color="success" size="sm">Completed</Badge>
              <Link
                to="/student/results"
                className="text-xs font-semibold text-brand-500 hover:text-brand-600 transition"
              >
                View Result →
              </Link>
            </div>
          ) : exam.status === 'ended' && attempt?.status !== 'in_progress' ? (
            <p className="py-3 text-sm text-gray-500 dark:text-gray-400">{t('upgrade.unavailable')}</p>
          ) : (
            <Link
              to={`/student/exams/${exam.id}/attempt`}
              className="w-full inline-flex items-center justify-center py-2.5 px-4 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-xl shadow-xs transition"
            >
              {t(attempt?.status === 'in_progress' ? 'upgrade.resume' : 'upgrade.review')}
            </Link>
          )
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to={`/teacher/exams/${exam.id}/questions`}
              className="text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-brand-500 transition py-2 px-3 bg-gray-100 dark:bg-gray-700 rounded-lg"
            >
              Questions ({exam.questions_count || 0})
            </Link>
            <Link
              to={`/teacher/exams/${exam.id}/evaluate`}
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 transition py-2 px-3 bg-brand-50 dark:bg-brand-500/10 rounded-lg"
            >
              Evaluate / Results →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExamCard;
