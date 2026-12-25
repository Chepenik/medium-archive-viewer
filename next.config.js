/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable React strict mode for better development experience
  reactStrictMode: true,

  // Image optimization settings
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'miro.medium.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn-images-1.medium.com',
      },
    ],
  },

  // The API routes read the archive at runtime, so ship the JSON with them
  outputFileTracingIncludes: {
    '/api/search': ['./medium_archive_*/*.json'],
    '/api/articles': ['./medium_archive_*/*.json'],
    '/api/articles/[[]id[]]': ['./medium_archive_*/*.json'],
  },

  outputFileTracingExcludes: {
    '/*': ['./browser_captures/**/*', './*.py', './*.md', './syncMediumArchive.js'],
  },

  async redirects() {
    return [{ source: '/page/1', destination: '/', permanent: true }];
  },

  // Headers for security and caching
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      // Machine-readable copies of the posts: free to use, but only the pages belong in search results.
      ...['/api/:path*', '/archive-index.json'].map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      })),
    ];
  },
};

module.exports = nextConfig;
