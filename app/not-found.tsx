import Link from 'next/link';
import { SiteFooter } from './components/SiteFooter';
import { SiteNav } from './components/SiteNav';

export default function NotFound() {
  const link = 'text-accent hover:text-accent-hover underline underline-offset-4 transition-colors';
  return (
    <div className="min-h-screen bg-bg">
      <SiteNav />
      <main className="max-w-3xl mx-auto px-6 pt-16">
        <h1 className="font-heading text-4xl">Page not found</h1>
        <p className="mt-4 text-lg text-text-secondary">
          There is nothing at this address.{' '}
          <Link href="/#search" className={link}>
            Search every post
          </Link>{' '}
          or{' '}
          <Link href="/topics" className={link}>
            browse by topic and year
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
