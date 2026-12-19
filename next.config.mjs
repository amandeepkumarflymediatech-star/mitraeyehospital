/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  htmlLimitedBots: /./,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/assets/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value:
              'autoplay=(self "https://www.youtube.com" "https://www.youtube-nocookie.com"), encrypted-media=(self "https://www.youtube.com" "https://www.youtube-nocookie.com"), picture-in-picture=(self "https://www.youtube.com" "https://www.youtube-nocookie.com")',
          },
        ],
      },
    ];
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
