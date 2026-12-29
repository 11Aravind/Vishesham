import type { NextConfig } from 'next';

const config: NextConfig = {
  outputFileTracingIncludes: { '/*': ['./invites/**'] },
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  allowedDevOrigins: ['*.localhost'],
  poweredByHeader: false,
  async headers() {
    return [{ source: '/covers/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] }, { source: '/((?!frame|live).*)', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }] }];
  },
};
export default config;
