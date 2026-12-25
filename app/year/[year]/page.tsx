import type { Metadata } from 'next';
import Link from 'next/link';
import { NextSteps } from '../../components/NextSteps';
import { PostGroups, groupPosts } from '../../components/PostGroups';
import { SiteFooter } from '../../components/SiteFooter';
import { SiteNav } from '../../components/SiteNav';
import { getAllMeta, getYears } from '../../../lib/archive';
import { RSS_ALTERNATE, SITE_URL, breadcrumbs, formatDay, jsonLd } from '../../../lib/site';

type Props = { params: Promise<{ year: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getYears().map((year) => ({ year }));
}

const postsOf = (year: string) => getAllMeta().filter(({ day }) => day.startsWith(year));

const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });

function describe(year: string) {
  const posts = postsOf(year);
  return `Everything Conor Chepenik wrote in ${year}, by month: ${posts.length} posts from ${formatDay(posts[posts.length - 1].day, 'long')} to ${formatDay(posts[0].day, 'long')}.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  const title = `${year}: ${postsOf(year).length} posts by Conor Chepenik`;
  const url = `${SITE_URL}/year/${year}`;
  return {
    title,
    description: describe(year),
    alternates: { canonical: url, types: RSS_ALTERNATE },
    openGraph: { type: 'website', url, title, description: describe(year) },
  };
}

export default async function YearPage({ params }: Props) {
  const { year } = await params;
  const years = getYears();
  const at = years.indexOf(year);
  const steps = [years[at + 1], years[at - 1]].filter(Boolean);
  return (
    <div className="min-h-screen bg-bg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([[year, `${SITE_URL}/year/${year}`]])) }}
      />
      <SiteNav />
      <main className="max-w-3xl mx-auto px-6 pt-12">
        <h1 className="font-heading text-4xl sm:text-5xl">{year}</h1>
        <p className="mt-4 mb-8 text-lg text-text-secondary">{describe(year)}</p>
        <PostGroups groups={groupPosts(postsOf(year), ({ day }) => day.slice(0, 7), monthName)} />
        <nav aria-label="Other years" className="flex justify-between gap-6">
          {steps.map((step) => (
            <Link key={step} href={`/year/${step}`} prefetch={false} className="text-accent hover:text-accent-hover">
              {step}
            </Link>
          ))}
        </nav>
        <div className="mt-14">
          <NextSteps />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
