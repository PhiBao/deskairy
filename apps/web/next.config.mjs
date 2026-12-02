/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/core", "@workspace/sources", "@workspace/verify"],
  reactStrictMode: true
};
export default nextConfig;
