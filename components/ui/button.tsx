'use client';

import { type ButtonHTMLAttributes, type AnchorHTMLAttributes, type FC, type ReactNode, forwardRef } from 'react';
import Link from 'next/link';
import { cx } from './cx';

// ── Size variants ────────────────────────────────────────────────────────────
const sizeStyles = {
  xs: 'gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold',
  sm: 'gap-1 rounded-lg px-3 py-2 text-sm font-semibold',
  md: 'gap-1 rounded-lg px-3.5 py-2.5 text-sm font-semibold',
  lg: 'gap-1.5 rounded-lg px-4 py-2.5 text-[15px] font-semibold',
  xl: 'gap-1.5 rounded-lg px-4.5 py-3 text-[15px] font-semibold',
} as const;

// ── Color variants (mapped to boss.ceo brand) ────────────────────────────────
const colorStyles = {
  primary:
    'bg-[#0F8A8A] text-white shadow-sm ring-1 ring-transparent ring-inset hover:brightness-110 active:scale-[0.97]',
  'primary-teal':
    'bg-[#5DCAA5] text-white shadow-sm ring-1 ring-transparent ring-inset hover:bg-[#0F8A8A] active:scale-[0.97]',
  secondary:
    'bg-white text-gray-700 shadow-sm ring-1 ring-gray-300 ring-inset hover:bg-gray-50 active:scale-[0.97]',
  tertiary:
    'text-gray-600 hover:bg-gray-100 hover:text-gray-900 active:scale-[0.97]',
  'link-color':
    'p-0 rounded text-[#0F8A8A] hover:text-[#5DCAA5] underline underline-offset-2 decoration-transparent hover:decoration-current',
  'link-gray':
    'p-0 rounded text-gray-500 hover:text-gray-900 underline underline-offset-2 decoration-transparent hover:decoration-current',
  destructive:
    'bg-red-600 text-white shadow-sm ring-1 ring-transparent ring-inset hover:bg-red-700 active:scale-[0.97]',
  'destructive-secondary':
    'bg-white text-red-600 shadow-sm ring-1 ring-red-300 ring-inset hover:bg-red-50 active:scale-[0.97]',
  'destructive-tertiary':
    'text-red-600 hover:bg-red-50 hover:text-red-700 active:scale-[0.97]',
} as const;

const baseStyles =
  'relative inline-flex items-center justify-center whitespace-nowrap outline-none cursor-pointer transition-all duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F8A8A] disabled:cursor-not-allowed disabled:opacity-50 select-none';

export type ButtonSize = keyof typeof sizeStyles;
export type ButtonColor = keyof typeof colorStyles;

interface CommonProps {
  size?: ButtonSize;
  color?: ButtonColor;
  iconLeading?: FC<{ className?: string }> | ReactNode;
  iconTrailing?: FC<{ className?: string }> | ReactNode;
  isLoading?: boolean;
  isDisabled?: boolean;
  children?: ReactNode;
  className?: string;
}

export interface ButtonProps
  extends CommonProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'children'> {}

export interface LinkButtonProps
  extends CommonProps,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'color' | 'children'> {
  href: string;
}

export type Props = ButtonProps | LinkButtonProps;

function isLinkProps(props: Props): props is LinkButtonProps {
  return 'href' in props;
}

function isFC(val: unknown): val is FC<{ className?: string }> {
  return typeof val === 'function';
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, Props>(
  (
    {
      size = 'sm',
      color = 'primary',
      children,
      className,
      iconLeading: IconLeading,
      iconTrailing: IconTrailing,
      isLoading,
      isDisabled,
      ...rest
    },
    ref,
  ) => {
    const iconOnly = (IconLeading || IconTrailing) && !children;
    const iconOnlyPadding = iconOnly ? '!p-2' : '';

    const classes = cx(
      baseStyles,
      sizeStyles[size],
      colorStyles[color],
      iconOnlyPadding,
      className,
    );

    const content = (
      <>
        {isLoading && (
          <svg
            fill="none"
            viewBox="0 0 20 20"
            className="absolute size-4 animate-spin"
          >
            <circle className="stroke-current opacity-30" cx="10" cy="10" r="8" fill="none" strokeWidth="2" />
            <circle
              className="origin-center stroke-current"
              cx="10"
              cy="10"
              r="8"
              fill="none"
              strokeWidth="2"
              strokeDasharray="12.5 50"
              strokeLinecap="round"
            />
          </svg>
        )}
        <span className={cx('inline-flex items-center gap-1', isLoading && 'invisible')}>
          {IconLeading && isFC(IconLeading) && <IconLeading className="size-4 shrink-0" />}
          {IconLeading && !isFC(IconLeading) && IconLeading}
          {children && <span className="px-0.5">{children}</span>}
          {IconTrailing && isFC(IconTrailing) && <IconTrailing className="size-4 shrink-0" />}
          {IconTrailing && !isFC(IconTrailing) && IconTrailing}
        </span>
      </>
    );

    if (isLinkProps({ ...rest, isLoading, isDisabled } as Props) && 'href' in rest) {
      const { href, ...anchorRest } = rest as Omit<LinkButtonProps, 'size' | 'color' | 'iconLeading' | 'iconTrailing' | 'isLoading' | 'isDisabled' | 'children' | 'className'>;
      const isExternal = href.startsWith('http') || href.startsWith('//');
      if (isExternal) {
        return (
          <a
            href={isDisabled ? undefined : href}
            ref={ref as React.Ref<HTMLAnchorElement>}
            className={cx(classes, isDisabled && 'pointer-events-none')}
            {...anchorRest}
          >
            {content}
          </a>
        );
      }
      return (
        <Link
          href={isDisabled ? '#' : href}
          ref={ref as React.Ref<HTMLAnchorElement>}
          className={cx(classes, isDisabled && 'pointer-events-none')}
          {...(anchorRest as object)}
        >
          {content}
        </Link>
      );
    }

    const buttonRest = rest as Omit<ButtonProps, 'size' | 'color' | 'iconLeading' | 'iconTrailing' | 'isLoading' | 'isDisabled' | 'children' | 'className'>;

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        disabled={isDisabled || isLoading}
        className={classes}
        type="button"
        {...buttonRest}
      >
        {content}
      </button>
    );
  },
);

Button.displayName = 'Button';
