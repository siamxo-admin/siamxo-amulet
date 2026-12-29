import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
};

export default withSentryConfig(nextConfig, {
  org: "siamxo",
  project: "siamxo-web",

  // Auth token used to upload source maps in CI/production builds (set in Vercel env, never commit)
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Upload a larger set of source maps for readable production stack traces
  widenClientFileUpload: true,

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,
});
