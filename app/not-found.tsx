import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg">
      <div className="text-center">
        <h2 className="font-heading text-xl mb-2">Page not found</h2>
        <Link href="/" className="text-accent hover:text-accent-hover transition-colors">
          Return to archive
        </Link>
      </div>
    </div>
  );
}
