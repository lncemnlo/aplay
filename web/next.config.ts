import type { NextConfig } from 'next';

// The browser calls /api/... on this site; Next.js forwards it to the FastAPI server,
// so the API needs no CORS setup.
const apiUrl = process.env.APLAY_API_URL ?? 'http://localhost:8010';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
