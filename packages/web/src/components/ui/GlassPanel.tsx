'use client';

import { clsx } from 'clsx';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
}

export function GlassPanel({ children, className }: GlassPanelProps) {
  return (
    <div className={clsx('glass rounded-xl', className)}>
      {children}
    </div>
  );
}
