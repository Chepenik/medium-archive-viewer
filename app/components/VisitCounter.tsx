'use client';

import { Analytics } from '@vercel/analytics/next';

/** Counts visits without cookies. What someone searched for is left out, as the privacy policy says. */
export function VisitCounter() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        url.searchParams.delete('q');
        return { ...event, url: url.toString() };
      }}
    />
  );
}
