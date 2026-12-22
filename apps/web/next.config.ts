import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Workspace packages are consumed as TypeScript source (exports -> src).
  transpilePackages: [
    "@quizzme/ui",
    "@quizzme/backend",
    "@quizzme/quiz-core",
    "@quizzme/geo-data",
    "@quizzme/quiz-flags",
    "@quizzme/quiz-map",
    "@quizzme/quiz-capitals",
    "@quizzme/quiz-cities",
  ],
};

export default withNextIntl(nextConfig);
