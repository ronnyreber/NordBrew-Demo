/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Next 16's CLI parser is not compatible with the pinned TypeScript 5.9
  // showConfig output in this self-contained demo. Use the stable compiler API
  // path; type-checking remains enabled during the production build.
  experimental: {
    useTypeScriptCli: false,
  },
};

export default nextConfig;
