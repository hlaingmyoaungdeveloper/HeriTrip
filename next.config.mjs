/** @type {import('next').NextConfig} */
const config = {
  // Keep builds usable on the same small machine that runs the demo database.
  experimental: { cpus: 1 }
};
export default config;
