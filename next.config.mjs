/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: '/lasik-surgery/',
        destination: '/service/lasik-surgery/',
        permanent: true,
      },
      {
        source: '/lasik-surger/',
        destination: '/service/lasik-surgery/',
        permanent: true,
      },
      {
        source: '/category/:slug/',
        destination: '/blog/',
        permanent: true,
      },
      {
        source: '/service/:slug/index.html/',
        destination: '/service/:slug/',
        permanent: true,
      },
      {
        source: '/service/:slug/index.html',
        destination: '/service/:slug/',
        permanent: true,
      },
      {
        source: '/blog/:slug/',
        destination: '/:slug/',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/submit-inquiry.php',
        destination: '/api/submit-inquiry/',
      },
      {
        source: '/api/submit-inquiry.php/',
        destination: '/api/submit-inquiry/',
      },
    ];
  },
};

export default nextConfig;
