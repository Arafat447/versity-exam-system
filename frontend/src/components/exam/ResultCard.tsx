import React from 'react';
import { Link } from 'react-router';
import type { Result } from '../../types/exam.types';
import GradeBadge from './GradeBadge';

interface ResultCardProps {
  result: Result;
}

const ResultCard: React.FC<ResultCardProps> = ({ result }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200/80 dark:border-gray-700/80 shadow-xs hover:shadow-md transition flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <span className="text-xs font-semibold text-brand-500 uppercase tracking-wider block mb-1">
              {result.exam?.course?.code || 'COURSE'}
            </span>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white/90 line-clamp-1">
              {result.exam?.title}
            </h3>
          </div>
          <GradeBadge grade={result.grade} status={result.status} />
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
          {result.exam?.course?.name}
        </p>

        <div className="grid grid-cols-3 gap-2 py-3 px-3.5 bg-gray-50 dark:bg-gray-700/40 rounded-xl mb-4 text-center">
          <div>
            <span className="text-xs text-gray-400 dark:text-gray-500 block">Score</span>
            <span className="text-base font-bold text-gray-800 dark:text-gray-100">
              {result.obtained_marks} / {result.total_marks}
            </span>
          </div>
          <div className="border-x border-gray-200 dark:border-gray-600/50">
            <span className="text-xs text-gray-400 dark:text-gray-500 block">Percentage</span>
            <span className="text-base font-bold text-brand-600 dark:text-brand-400">
              {result.percentage}%
            </span>
          </div>
          <div>
            <span className="text-xs text-gray-400 dark:text-gray-500 block">GPA</span>
            <span className="text-base font-bold text-gray-800 dark:text-gray-100">
              {result.grade_point.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <span className="text-xs text-gray-400 dark:text-gray-500">
          Published: {result.published_at ? new Date(result.published_at).toLocaleDateString() : 'N/A'}
        </span>
        <Link
          to={`/student/results/${result.id}`}
          className="text-xs font-semibold text-brand-500 hover:text-brand-600 transition"
        >
          Detailed Breakdown →
        </Link>
      </div>
    </div>
  );
};

export default ResultCard;
