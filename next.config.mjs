/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The chatbot reads posts, projects and the CV at request time.
  outputFileTracingIncludes: { "/api/chat": ["./content/**/*"] },
  async redirects() {
    return [
      { source: "/blog", destination: "/?tab=blog", permanent: false },
      { source: "/projects", destination: "/?tab=projects", permanent: false },
      { source: "/about", destination: "/?tab=about", permanent: false },
    ];
  },
};
export default nextConfig;
