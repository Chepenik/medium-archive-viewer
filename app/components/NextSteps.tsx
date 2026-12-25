import { PODCAST, PROJECTS } from '../../lib/site';

// binmucker.com/blog is a second copy of these same posts.
const projects = PROJECTS.filter(({ name }) => name !== 'Blog');

/** Where to go after reading: the podcast, the feed, and Conor's other projects. */
export function NextSteps() {
  const button = 'px-4 py-2.5 rounded-lg text-base font-medium transition-colors';
  return (
    <section aria-label="More from Conor" className="p-6 bg-bg-secondary rounded-lg border-l-4 border-accent">
      <h2 className="font-heading text-xl">More from Conor</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={PODCAST.url} className={`${button} bg-accent text-bg hover:bg-accent-hover`}>
          Listen to {PODCAST.name}
        </a>
        <a href="/rss.xml" className={`${button} bg-bg-tertiary text-text hover:bg-border`}>
          Follow by RSS
        </a>
      </div>
      <p className="mt-4 text-base text-text-secondary">
        He also makes{' '}
        {projects.map(({ name, url }, i) => (
          <span key={url}>
            {i > 0 && (i === projects.length - 1 ? ' and ' : ', ')}
            <a href={url} className="underline underline-offset-4 decoration-border hover:text-accent transition-colors">
              {name}
            </a>
          </span>
        ))}
        .
      </p>
    </section>
  );
}
