import React from 'react';
import type { Question } from '../../types/exam.types';
import MCQOption from './MCQOption';
import Badge from '../ui/badge/Badge';

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  selectedOptionId?: number | null;
  writtenAnswer?: string | null;
  onSelectOption?: (optionId: number) => void;
  onChangeWrittenAnswer?: (text: string) => void;
  disabled?: boolean;
}

const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  questionNumber,
  selectedOptionId,
  writtenAnswer = '',
  onSelectOption,
  onChangeWrittenAnswer,
  disabled = false,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 sm:p-8 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold rounded-lg text-sm">
            Q{questionNumber}
          </span>
          <span className="text-xs uppercase font-semibold text-gray-400 tracking-wider">
            {question.type === 'mcq' ? 'Multiple Choice' : question.type === 'true_false' ? 'True / False' : 'Written / Descriptive'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            color={
              question.difficulty === 'easy'
                ? 'success'
                : question.difficulty === 'medium'
                ? 'warning'
                : 'error'
            }
            size="sm"
          >
            {question.difficulty}
          </Badge>
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-md">
            {question.marks} Mark{question.marks > 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Question Text */}
      <div className="mb-6">
        <h2 className="text-base sm:text-lg font-medium text-gray-800 dark:text-white/90 leading-relaxed whitespace-pre-line">
          {question.question_text}
        </h2>
      </div>

      {/* Question Content based on type */}
      {question.type === 'mcq' || question.type === 'true_false' ? (
        <div className="space-y-3">
          {question.options?.map((option, index) => (
            <MCQOption
              key={option.id || index}
              option={option}
              index={index}
              isSelected={selectedOptionId === option.id}
              onSelect={() => onSelectOption && option.id && onSelectOption(option.id)}
              disabled={disabled}
            />
          ))}
        </div>
      ) : (
        <div>
          <label htmlFor={`written-${question.id}`} className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
            Your Written Response:
          </label>
          <textarea id={`written-${question.id}`}
            value={writtenAnswer || ''}
            onChange={(e) => onChangeWrittenAnswer && onChangeWrittenAnswer(e.target.value)}
            disabled={disabled}
            rows={7}
            placeholder="Type your answer here in detail..."
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-4 text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:border-brand-500 focus:bg-white dark:focus:bg-gray-800 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 transition"
          />
        </div>
      )}
    </div>
  );
};

export default QuestionCard;
