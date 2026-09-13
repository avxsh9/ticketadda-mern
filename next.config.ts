import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Allow all local network devices (mobiles, tablets, laptops) to connect to dev server
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '192.168.1.37',
    '192.168.1.*',
    '192.168.*.*',
    '10.*.*.*',
  ],
};


export default nextConfig;
