import type { HTMLAttributes, ReactNode } from 'react';

interface PaperProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'article' | 'div';
  children: ReactNode;
}

export function Paper({ as: Tag = 'section', className = '', children, ...props }: PaperProps) {
  return (
    <Tag className={`rounded-[3px] border border-line bg-paper text-ink ${className}`} {...props}>
      {children}
    </Tag>
  );
}
