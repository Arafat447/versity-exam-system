import React from 'react';
import type { QuestionOption } from '../../types/exam.types';

interface MCQOptionProps {
  option: QuestionOption;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

const MCQOption: React.FC<MCQOptionProps> = ({
  option,
  index,
  isSelected,
  onSelect,
  disabled = false,
}) => {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const letter = letters[index] || String(index + 1);

  return (
    <button type="button" disabled={disabled} aria-pressed={isSelected}
      onClick={() => !disabled && onSelect()}
      className={`w-full text-start flex items-center gap-3.5 p-4 rounded-xl border transition-all cursor-pointer select-none ${
        isSelected
          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10 dark:border-brand-500 shadow-xs'
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
      } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center font-semibold text-sm transition-colors ${
          isSelected
            ? 'bg-brand-500 text-white'
            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
        }`}
      >
        {letter}
      </div>

      <span className="text-sm text-gray-700 dark:text-gray-200 font-medium flex-1">
        {option.option_text}
      </span>

      <div
        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
          isSelected
            ? 'border-brand-500 bg-brand-500'
            : 'border-gray-300 dark:border-gray-600'
        }`}
      >
        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
      </div>
    </button>
  );
};

export default MCQOption;
