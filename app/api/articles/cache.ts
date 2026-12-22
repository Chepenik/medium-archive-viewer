// The archive only changes with a deploy, which also clears the CDN cache.
export const API_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800',
};
