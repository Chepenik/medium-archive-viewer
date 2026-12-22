import type { Metadata } from 'next';
import { ArchiveList } from '../../components/ArchiveList';
import { getPageCount } from '../../../lib/archive';
import { RSS_ALTERNATE, SITE_URL } from '../../../lib/site';

type Props = { params: Promise<{ page: string }> };

// Every page is built ahead of time; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: getPageCount() - 1 }, (_, i) => ({ page: String(i + 2) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  return {
    title: `Archive, page ${page}`,
    description: `Page ${page} of ${getPageCount()} in Conor Chepenik's daily writing archive, newest first.`,
    alternates: { canonical: `${SITE_URL}/page/${page}`, types: RSS_ALTERNATE },
  };
}

export default async function ArchivePage({ params }: Props) {
  return <ArchiveList page={Number((await params).page)} />;
}
