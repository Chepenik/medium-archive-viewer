import type { ReactNode } from 'react';
import { SiteFooter } from './SiteFooter';
import { SiteNav } from './SiteNav';

export function PlainPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg">
      <SiteNav />
      <main className="max-w-3xl mx-auto px-6 pt-12">
        <h1 className="font-heading text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-3 text-text-secondary">Last updated {updated}</p>
        <div className="prose prose-lg prose-archive max-w-none mt-8">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
