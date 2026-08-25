import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", ".prisma/client", "pg", "pg-cloudflare"],
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "@supabase/supabase-js", "papaparse", "bcryptjs"],
  },
};

export default nextConfig;
