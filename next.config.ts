import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@nestjs/common",
    "@nestjs/core",
    "@prisma/adapter-pg",
    "pg",
    "sharp",
    "cloudinary",
    "nodemailer",
    "@node-rs/argon2",
  ],
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
