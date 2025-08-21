import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    // Avoid ESLint serialization issues during Vercel builds
    ignoreDuringBuilds: true,
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
  serverExternalPackages: ['@prisma/client'],
  output: 'standalone',
  async rewrites() {
  return [
    {
      source: "/external/api/:path*",
      destination: "http://localhost:3000/api/:path*", // Forward only external API
    },
  ];
}


};

export default nextConfig;
