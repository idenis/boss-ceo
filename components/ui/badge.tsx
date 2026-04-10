import { type FC, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';

// ── Color palettes ────────────────────────────────────────────────────────────
export const badgeColors = {
  gray:    { root: 'bg-gray-50 text-gray-600 ring-gray-200',       dot: 'bg-gray-400' },
  brand:   { root: 'bg-teal-50 text-teal-700 ring-teal-200',       dot: 'bg-teal-500' },
  teal:    { root: 'bg-[#5DCAA5]/10 text-[#0F8A8A] ring-[#5DCAA5]/30', dot: 'bg-[#5DCAA5]' },
  success: { root: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  warning: { root: 'bg-amber-50 text-amber-700 ring-amber-200',    dot: 'bg-amber-500' },
  error:   { root: 'bg-red-50 text-red-700 ring-red-200',          dot: 'bg-red-500' },
  purple:  { root: 'bg-purple-50 text-purple-700 ring-purple-200', dot: 'bg-purple-500' },
  blue:    { root: 'bg-blue-50 text-blue-700 ring-blue-200',       dot: 'bg-blue-500' },
  pink:    { root: 'bg-pink-50 text-pink-700 ring-pink-200',       dot: 'bg-pink-500' },
  orange:  { root: 'bg-orange-50 text-orange-700 ring-orange-200', dot: 'bg-orange-500' },
  violet:  { root: 'bg-violet-50 text-violet-700 ring-violet-200', dot: 'bg-violet-500' },
} as const;

export type BadgeColor = keyof typeof badgeColors;

// ── Size styles ───────────────────────────────────────────────────────────────
const pillSizes = {
  sm: 'py-0.5 px-2 text-xs font-medium',
  md: 'py-0.5 px-2.5 text-sm font-medium',
  lg: 'py-1 px-3 text-sm font-medium',
} as const;

const badgeSizes = {
  sm: 'py-0.5 px-1.5 text-xs font-medium',
  md: 'py-0.5 px-2 text-sm font-medium',
  lg: 'py-1 px-2.5 text-sm font-medium',
} as const;

export type BadgeSize = keyof typeof pillSizes;
export type BadgeShape = 'pill' | 'badge';

// ── Base Badge ────────────────────────────────────────────────────────────────
export interface BadgeProps {
  color?: BadgeColor;
  size?: BadgeSize;
  shape?: BadgeShape;
  children: ReactNode;
  className?: string;
}

export const Badge = ({
  color = 'gray',
  size = 'md',
  shape = 'pill',
  children,
  className,
}: BadgeProps) => {
  const colorStyle = badgeColors[color];
  const sizeStyle = shape === 'pill' ? pillSizes[size] : badgeSizes[size];
  const shapeClass = shape === 'pill' ? 'rounded-full' : 'rounded-md';

  return (
    <span
      className={cx(
        'inline-flex items-center whitespace-nowrap ring-1 ring-inset',
        shapeClass,
        sizeStyle,
        colorStyle.root,
        className,
      )}
    >
      {children}
    </span>
  );
};

// ── Badge with Dot ────────────────────────────────────────────────────────────
export interface BadgeWithDotProps extends BadgeProps {}

export const BadgeWithDot = ({
  color = 'gray',
  size = 'md',
  shape = 'pill',
  children,
  className,
}: BadgeWithDotProps) => {
  const colorStyle = badgeColors[color];
  const shapeClass = shape === 'pill' ? 'rounded-full' : 'rounded-md';

  const sizeStyle = {
    sm: shape === 'pill' ? 'gap-1 py-0.5 pl-1.5 pr-2 text-xs font-medium' : 'gap-1 py-0.5 px-1.5 text-xs font-medium',
    md: shape === 'pill' ? 'gap-1.5 py-0.5 pl-2 pr-2.5 text-sm font-medium' : 'gap-1.5 py-0.5 px-2 text-sm font-medium',
    lg: shape === 'pill' ? 'gap-1.5 py-1 pl-2.5 pr-3 text-sm font-medium' : 'gap-1.5 py-1 px-2.5 text-sm font-medium',
  }[size];

  return (
    <span
      className={cx(
        'inline-flex items-center whitespace-nowrap ring-1 ring-inset',
        shapeClass,
        sizeStyle,
        colorStyle.root,
        className,
      )}
    >
      <span className={cx('size-1.5 shrink-0 rounded-full', colorStyle.dot)} />
      {children}
    </span>
  );
};

// ── Badge with Icon ───────────────────────────────────────────────────────────
export interface BadgeWithIconProps extends BadgeProps {
  iconLeading?: FC<HTMLAttributes<SVGElement>>;
  iconTrailing?: FC<HTMLAttributes<SVGElement>>;
}

export const BadgeWithIcon = ({
  color = 'gray',
  size = 'md',
  shape = 'pill',
  iconLeading: IconLeading,
  iconTrailing: IconTrailing,
  children,
  className,
}: BadgeWithIconProps) => {
  const colorStyle = badgeColors[color];
  const shapeClass = shape === 'pill' ? 'rounded-full' : 'rounded-md';
  const sizeStyle = shape === 'pill' ? pillSizes[size] : badgeSizes[size];

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap ring-1 ring-inset',
        shapeClass,
        sizeStyle,
        colorStyle.root,
        className,
      )}
    >
      {IconLeading && <IconLeading className="size-3 stroke-[2.5px] shrink-0" />}
      {children}
      {IconTrailing && <IconTrailing className="size-3 stroke-[2.5px] shrink-0" />}
    </span>
  );
};
