import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';

export function SiteNav({ width = 'max-w-3xl' }: { width?: string }) {
  const linkClass = 'text-text-secondary hover:text-text transition-colors';
  return (
    <nav aria-label="Site" className="border-b border-border sticky top-0 bg-bg/95 backdrop-blur-sm z-10">
      <div className={`${width} mx-auto px-6 h-16 flex justify-between items-center gap-4`}>
        <Link href="/" className="font-heading font-semibold text-lg text-accent hover:text-accent-hover transition-colors">
          Chep&apos;s Blog
        </Link>
        <div className="flex items-center gap-5 text-base">
          <Link href="/topics" prefetch={false} className={linkClass}>
            Topics
          </Link>
          <Link href="/#search" prefetch={false} className={linkClass}>
            Search
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
