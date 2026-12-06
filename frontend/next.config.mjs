/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // Pin the workspace root to this directory so a stray lockfile higher
    // up the tree can't be picked as the root.
    root: import.meta.dirname,
  },
  // `next dev` otherwise writes an AGENTS.md into this directory on every run.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
