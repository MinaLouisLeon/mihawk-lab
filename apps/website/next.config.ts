import type { NextConfig } from "next";

// Static export, plain Next.js, no Nextra (D-014, D-025).
const nextConfig: NextConfig = {
  output: "export",
  transpilePackages: ["@mihawk/ui", "@mihawk/i18n"],
};

export default nextConfig;
