import React from 'react';
import { sanitizeSafeUrl } from '../../lib/newsAlgorithms';

interface SafeLinkProps {
  url: string;
  className?: string;
  openInNewTab?: boolean;
  onNavigate?: (path: string) => void;
  children: React.ReactNode;
}

export function SafeLink({
  url,
  className = '',
  openInNewTab = false,
  onNavigate,
  children,
}: SafeLinkProps) {
  const safe = sanitizeSafeUrl(url);
  if (!safe) {
    return <span className={className}>{children}</span>;
  }

  const isExternal = safe.startsWith('http://') || safe.startsWith('https://');
  const isHash = safe.startsWith('#');

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isHash) return;
    if (!isExternal && !openInNewTab && onNavigate) {
      e.preventDefault();
      onNavigate(safe);
    }
  };

  return (
    <a
      href={safe}
      className={className}
      target={isExternal || openInNewTab ? '_blank' : undefined}
      rel={isExternal || openInNewTab ? 'noopener noreferrer' : undefined}
      onClick={handleClick}
    >
      {children}
    </a>
  );
}
