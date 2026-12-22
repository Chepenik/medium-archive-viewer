import { PROJECTS } from '../../lib/site';

export function ProjectLinks() {
  return (
    <nav aria-label="More from Conor" className="text-center text-xs text-text-muted">
      <span>More from Conor</span>
      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
        {PROJECTS.map(({ name, url }) => (
          <li key={url}>
            <a href={url} className="hover:text-text transition-colors">
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
