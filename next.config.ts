import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Add your LAN IP here to reach the dev server from another device, e.g.
  // allowedDevOrigins: ["127.0.0.1", "192.168.1.x"],
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
