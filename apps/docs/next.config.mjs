import { createMDX } from 'fumadocs-mdx/next';
import { version } from '../../registry/items.mjs';

const devHosts = (process.env.DEV_ORIGINS ?? '')
  .split(',')
  .map((host) => host.trim().toLowerCase())
  .filter(
    (host) =>
      host.length <= 253 &&
      host.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)),
  );

export default createMDX({ macro: { include: ['app/docs/source.ts'] } })({
  // The MDX loader imports computed module URLs, invisible to webpack's disk cache.
  webpack(config, { dev }) {
    if (!dev) config.cache = false;
    return config;
  },
  allowedDevOrigins: [...new Set(devHosts)],
  devIndicators: false,
  agentRules: false,
  experimental: { cpus: 4, agentUpgrade: false },
  async rewrites() {
    return [
      { source: '/local-npm/@darkmatter-ui%2Freact', destination: `/r/${version}/package.json` },
      { source: '/local-npm/@darkmatter-ui/react', destination: `/r/${version}/package.json` },
    ];
  },
});
