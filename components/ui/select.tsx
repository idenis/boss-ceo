'use client';

import { type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from '@untitledui/icons';
import { cx } from './cx';

const sizeStyles = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-3.5 py-2.5 text-sm',
  lg: 'px-3.5 py-3 text-[15px]',
} as const;

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  hint?: ReactNode;
  size?: keyof typeof sizeStyles;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  wrapperClassName?: string;
  selectClassName?: string;
}

export const Select = ({
  label,
  hint,
  size = 'md',
  isInvalid,
  isDisabled,
  isRequired,
  wrapperClassName,
  selectClassName,
  className,
  children,
  ...props
}: SelectProps) => {
  return (
    <div className={cx('flex flex-col gap-1.5', wrapperClassName)}>
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label}
          {isRequired && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}

      <div
        className={cx(
          'relative flex items-center rounded-lg bg-white ring-1 ring-inset transition-shadow duration-100',
          isInvalid
            ? 'ring-red-400 focus-within:ring-2 focus-within:ring-red-500'
            : 'ring-gray-300 focus-within:ring-2 focus-within:ring-[#0F8A8A]',
          isDisabled && 'cursor-not-allowed opacity-50',
          className,
        )}
      >
        <select
          disabled={isDisabled}
          required={isRequired}
          className={cx(
            'w-full appearance-none bg-transparent text-gray-900 outline-none pr-9 disabled:cursor-not-allowed',
            sizeStyles[size],
            selectClassName,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 size-4 text-gray-400" />
      </div>

      {hint && (
        <p className={cx('text-sm', isInvalid ? 'text-red-500' : 'text-gray-500')}>{hint}</p>
      )}
    </div>
  );
};

Select.displayName = 'Select';
