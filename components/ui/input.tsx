'use client';

import {
  type FC,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  useState,
} from 'react';
import { Eye, EyeOff } from '@untitledui/icons';
import { cx } from './cx';

// ── Size styles ─────────────────────────────────────────────────────────────
const inputSizes = {
  sm: {
    root: 'px-3 py-2 text-sm',
    icon: 'left-3 size-4',
    trailingIcon: 'right-3 size-4',
  },
  md: {
    root: 'px-3.5 py-2.5 text-sm',
    icon: 'left-3.5 size-4',
    trailingIcon: 'right-3.5 size-4',
  },
  lg: {
    root: 'px-3.5 py-3 text-[15px]',
    icon: 'left-3.5 size-5',
    trailingIcon: 'right-3.5 size-5',
  },
} as const;

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  hint?: ReactNode;
  size?: keyof typeof inputSizes;
  icon?: FC<HTMLAttributes<SVGElement>>;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  wrapperClassName?: string;
  inputClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

export const Input = ({
  label,
  hint,
  size = 'md',
  icon: Icon,
  isInvalid,
  isDisabled,
  isRequired,
  wrapperClassName,
  inputClassName,
  className,
  type = 'text',
  ref,
  ...props
}: InputProps) => {
  const [showPassword, setShowPassword] = useState(false);

  const hasIcon = !!Icon;
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;

  const sizes = inputSizes[size];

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
        {/* Leading icon */}
        {Icon && (
          <Icon
            className={cx(
              'pointer-events-none absolute text-gray-400',
              sizes.icon,
            )}
          />
        )}

        <input
          ref={ref}
          type={resolvedType}
          disabled={isDisabled}
          required={isRequired}
          className={cx(
            'w-full bg-transparent text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed',
            sizes.root,
            hasIcon && (size === 'lg' ? 'pl-10' : 'pl-9'),
            isPassword && 'pr-10',
            inputClassName,
          )}
          {...props}
        />

        {/* Password toggle */}
        {isPassword && (
          <button
            type="button"
            aria-label="Toggle password visibility"
            onClick={() => setShowPassword((v) => !v)}
            className={cx(
              'absolute flex cursor-pointer items-center justify-center text-gray-400 hover:text-gray-600 focus:outline-none',
              sizes.trailingIcon,
            )}
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        )}
      </div>

      {hint && (
        <p className={cx('text-sm', isInvalid ? 'text-red-500' : 'text-gray-500')}>
          {hint}
        </p>
      )}
    </div>
  );
};

Input.displayName = 'Input';
