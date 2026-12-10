/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.media-amazon.com' },
      { protocol: 'https', hostname: '**.flixcart.com' },
      { protocol: 'https', hostname: '**.croma.com' },
      { protocol: 'https', hostname: '**.reliancedigital.in' },
      { protocol: 'https', hostname: '**.apple.com' },
      { protocol: 'https', hostname: '**.samsung.com' },
      { protocol: 'https', hostname: '**.nike.com' },
    ],
  },
};

export default nextConfig;
