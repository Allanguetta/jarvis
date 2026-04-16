import type { NextConfig } from 'next';
import path from 'path';

const exerciseEngineSrc = path.resolve(__dirname, '../exercise-engine/src');

const nextConfig: NextConfig = {
  transpilePackages: ['@jarvis/shared', '@studyforge/exercise-engine'],
  webpack: (config) => {
    // Alias the package to its source directory
    config.resolve.alias = {
      ...config.resolve.alias,
      '@studyforge/exercise-engine': exerciseEngineSrc,
    };

    // Allow webpack to resolve .js imports to .ts/.tsx files
    // (exercise-engine uses ESM .js extension convention in TS source)
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.ts', '.tsx', '.js'],
    };

    return config;
  },
};

export default nextConfig;
