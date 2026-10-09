import React from 'react';
import type { Question } from '../../types/exam.types';

interface QuestionNavigatorProps {
  questions: Question[];
  currentQuestionIndex: number;
  answeredQuestionIds: number[];
  onSelectQuestion: (index: number) => void;
}

const QuestionNavigator: React.FC<QuestionNavigatorProps> = ({
  questions,
  currentQuestionIndex,
  answeredQuestionIds,
  onSelectQuestion,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-gray-800 dark:text-white/90 text-sm">Question Palette</h4>
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {answeredQuestionIds.length} / {questions.length} Answered
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2.5 max-h-60 overflow-y-auto pr-1">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentQuestionIndex;
          const isAnswered = answeredQuestionIds.includes(q.id);

          let buttonClasses = 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700';
          if (isAnswered) {
            buttonClasses = 'bg-success-500 text-white border-success-500 hover:bg-success-600 shadow-xs';
          }
          if (isCurrent) {
            buttonClasses += ' ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-gray-800 font-bold';
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelectQuestion(idx)}
              className={`h-10 rounded-xl text-sm font-medium border flex items-center justify-center transition-all ${buttonClasses}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-success-500 inline-block"></span>
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-gray-300 dark:bg-gray-600 inline-block"></span>
          <span>Unanswered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full border-2 border-brand-500 inline-block"></span>
          <span>Current</span>
        </div>
      </div>
    </div>
  );
};

export default QuestionNavigator;
