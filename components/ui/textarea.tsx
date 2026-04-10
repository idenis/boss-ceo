'use client';

import { type ReactNode, type TextareaHTMLAttributes, type Ref } from 'react';
import { cx } from './cx';

const textareaSizes = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-3.5 py-2.5 text-sm',
  lg: 'px-3.5 py-3 text-[15px]',
} as const;

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
  label?: string;
  hint?: ReactNode;
  size?: keyof typeof textareaSizes;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  wrapperClassName?: string;
  textareaClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export const Textarea = ({
  label,
  hint,
  size = 'md',
  isInvalid,
  isDisabled,
  isRequired,
  wrapperClassName,
  textareaClassName,
  className,
  ref,
  ...props
}: TextareaProps) => {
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
          'relative flex rounded-lg bg-white ring-1 ring-inset transition-shadow duration-100',
          isInvalid
            ? 'ring-red-400 focus-within:ring-2 focus-within:ring-red-500'
            : 'ring-gray-300 focus-within:ring-2 focus-within:ring-[#0F8A8A]',
          isDisabled && 'cursor-not-allowed opacity-50',
          className,
        )}
      >
        <textarea
          ref={ref}
          disabled={isDisabled}
          required={isRequired}
          className={cx(
            'w-full bg-transparent text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed resize-y',
            textareaSizes[size],
            textareaClassName,
          )}
          {...props}
        />
      </div>

      {hint && (
        <p className={cx('text-sm', isInvalid ? 'text-red-500' : 'text-gray-500')}>
          {hint}
        </p>
      )}
    </div>
  );
};

Textarea.displayName = 'Textarea';
