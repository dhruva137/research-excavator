import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Groq SDK uses Node.js-only features; keep it server-side only
  serverExternalPackages: ["groq-sdk"],

  // Suppress type errors during build (we handle strict typing at dev time)
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
