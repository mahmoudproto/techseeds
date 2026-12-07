/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [{ source: '/animation', destination: '/animation/index.html' }];
  },
};

export default nextConfig;
