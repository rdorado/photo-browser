import React from 'react';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'active';
export type ButtonSize = 'sm' | 'md' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

const VARIANT_MAP: Record<ButtonVariant, string> = {
  primary: styles.variantPrimary,
  secondary: styles.variantSecondary,
  ghost: styles.variantGhost,
  success: styles.variantSuccess,
  active: styles.variantActive,
};

const SIZE_MAP: Record<ButtonSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  icon: styles.sizeIcon,
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`${styles.button} ${VARIANT_MAP[variant]} ${SIZE_MAP[size]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
};
