/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Configure page extensions to include TypeScript and JavaScript files
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],
  
  // Configure webpack
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        net: false,
        tls: false,
        dns: false,
        fs: false,
      };
    }
    return config;
  },
  
  // Configure images
  images: {
    domains: [
      'localhost',
      'res.cloudinary.com', // Cloudinary
      's3.amazonaws.com', // AWS S3
      '*.s3.amazonaws.com', // S3 with region-specific domains
    ],
    formats: ['image/avif', 'image/webp'], // Modern image formats
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  
  // Server Actions are enabled by default in Next.js 14+
};

module.exports = nextConfig;
