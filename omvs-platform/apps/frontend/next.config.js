/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      { protocol: 'http',  hostname: 'localhost' },
      { protocol: 'http',  hostname: 'minio' },
      { protocol: 'https', hostname: process.env.DOMAIN || 'localhost' },
    ],
  },
  // En développement uniquement : proxy /api/* vers NestJS local.
  // En production, Nginx fait le routing directement.
  ...(process.env.NODE_ENV !== 'production' && {
    async rewrites() {
      return [
        {
          source: '/api/:path*',
          destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/:path*`,
        },
      ];
    },
  }),
};

module.exports = nextConfig;
