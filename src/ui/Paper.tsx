import type { HTMLAttributes, ReactNode } from 'react';

interface PaperProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'article' | 'div';
  children: ReactNode;
}

export function Paper({ as: Tag = 'section', className = '', children, ...props }: PaperProps) {
  return (
    <Tag className={`rounded-xl border border-rule bg-paper text-ink paper-shadow ${className}`} {...props}>
      {children}
    </Tag>
  );
}
