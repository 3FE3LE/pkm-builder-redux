import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.25"],
  // Las view transitions de React funcionan en el App Router sin flag desde Next 16.3.
};

export default nextConfig;
