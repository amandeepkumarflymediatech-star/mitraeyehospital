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
      {
        source: '/how-to-diagnose-myopia/',
        destination: '/how-to-diagnose-myopia-its-common-symptoms-and-its-treatment/',
        permanent: true,
      },
      {
        source: '/cataract-surgery-in-jalandhar/',
        destination: '/service/cataract-surgery/',
        permanent: true,
      },
      {
        source: '/dry-eye-syndrome-how-to-identify-and-treat-it-effectively/',
        destination: '/define-the-issue-of-dry-eyes/',
        permanent: true,
      },
      {
        source: '/frequently-asked-questions-laser-eye-surgery-lasik/',
        destination: '/service/lasik-surgery/',
        permanent: true,
      },
      {
        source: '/know-how-safe-it-is-to-get-lasik-surgery-done-after-age-of-40/',
        destination: '/service/lasik-surgery/',
        permanent: true,
      },
      {
        source: '/walking-barefoot-on-grass-in-the-morning-improve-eyesight/',
        destination: '/blog/',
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
