const headers = [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }];
export default {
  reactStrictMode: false, poweredByHeader: false, devIndicators: false,
  turbopack: { root: import.meta.dirname },
  experimental: { serverActions: { bodySizeLimit: '45mb' } },
  headers: async () => [{ source: '/:path*', headers }, { source: '/fonts/:f*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }],
};
