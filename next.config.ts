import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets you open `npm run dev` from a phone on the same Wi-Fi.
  // Next.js blocks the dev JavaScript from any other origin, which makes
  // the page load but never become interactive (greeting, Continue
  // Playing, number pad... all frozen).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
};

export default nextConfig;
