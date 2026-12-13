import React from 'react';

interface CheckhookLogoProps {
  variant?: 'horizontal' | 'stacked' | 'mark';
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<CheckhookLogoProps['variant']>, string> = {
  stacked: 'text-3xl sm:text-4xl',
  mark: 'text-sm sm:text-base',
  horizontal: 'text-2xl sm:text-3xl',
};

export const CheckhookLogo: React.FC<CheckhookLogoProps> = ({
  variant = 'horizontal',
  className = '',
}) => (
  <span
    className={`font-display font-extrabold uppercase tracking-tight text-[#b91c1c] select-none shrink-0 ${VARIANT_CLASSES[variant]} ${className}`.trim()}
  >
    CHECKHOOK
  </span>
);
