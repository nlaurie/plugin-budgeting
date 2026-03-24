// packages/vite-config/src/index.ts
import { defineConfig, type UserConfig } from 'vite';
import path from 'path';
import fs from 'fs';
import { deepmerge } from 'deepmerge-ts';

// Plugins
import vue from '@vitejs/plugin-vue';
import viteTsconfigPaths from 'vite-tsconfig-paths';
import { viteExternalsPlugin } from 'vite-plugin-externals';
import { visualizer } from 'rollup-plugin-visualizer';
// import analyze from 'rollup-plugin-analyzer';

interface DefinePluginConfigOptions {
  name?: string;
  entry?: string;
  outDir?: string;
  format?: 'es'[];
  // cssFileName?: string;
}

const isProd = process.env.NODE_ENV === 'production';
// eslint-disable-next-line no-console
console.log(`Building Vue for ${isProd ? 'PROD' : 'DEV'}`);

const hardExternals = [
  'vue',
  '@vue/runtime-core',
  '@vue/runtime-dom',
  '@vue/compiler-dom',
  '@vue/compiler-sfc',
  '@vue/compiler-ssr',
  '@vue/server-renderer',
  '@vueuse/core',
  '@vueuse/shared',
];

export function definePluginConfig(overrides: UserConfig = {}, options: DefinePluginConfigOptions = {}) {
  const cwd = process.cwd();

  const packageJsonPath = path.resolve(cwd, 'package.json');
  const packageJson = fs.existsSync(packageJsonPath) ? JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8')) : {};

  const libraryName = options.name ?? packageJson.name?.replace('@', '').replace('/', '-') ?? 'plugin';

  const entryFile = path.resolve(cwd, options.entry ?? 'src/plugin.ts');
  const outputDir = path.resolve(cwd, options.outDir ?? '../dist/public/ux');
  const formats = options.format ?? ['es'];
  // const cssFileName = options.cssFileName ?? `${libraryName}.css`;

  const externalDeps = [...hardExternals, '@babel/runtime', 'core-js', 'crypto'];

  const baseConfig: UserConfig = {
    plugins: [
      vue(),
      viteTsconfigPaths(),
      viteExternalsPlugin({
        vue: 'Vue',
        '@vueuse/core': 'VueUse',
        axios: 'Axios',
        luxon: 'Luxon',
        'big.js': 'Big',
      }),
      !isProd ? visualizer({ filename: 'stats.html', template: 'treemap' }) : undefined,
      // !isProd ? analyze({ summaryOnly: false, limit: 20 }) : undefined, // <--- Adds output to console
    ],
    optimizeDeps: {
      exclude: externalDeps,
      include: [],
    },
    build: {
      lib: {
        entry: entryFile,
        name: libraryName,
        formats,
        fileName: (format) => `assetview-plugin-ux.${format}.js`,
      },
      cssCodeSplit: false, // Single File
      rollupOptions: {
        input: { main: entryFile },
        external: (id) => {
          if (externalDeps.includes(id)) return true;

          const match = hardExternals.includes(id) || hardExternals.some((pkg) => id.startsWith(pkg + '/'));
          if (!match && id.includes('runtime-core')) {
            console.warn(`[WARN] runtime-core unexpectedly included from: ${id}`);
          }
          return match;
        },
        output: {
          dir: outputDir,
          assetFileNames: (assetInfo) => {
            if (assetInfo.name?.endsWith('.css')) {
              return 'assetview-plugin-ux.css';
            }
            return '[name].[hash].[ext]';
          },
          exports: 'named',
          globals: {
            vue: 'Vue',
            '@vueuse/core': 'VueUse',
            axios: 'Axios',
            luxon: 'Luxon',
            'big.js': 'Big',
          },
          inlineDynamicImports: true, // Single File
        },
      },
      emptyOutDir: true,
      minify: isProd, // Optional: disable for debugging
      sourcemap: !isProd,
      commonjsOptions: { exclude: externalDeps },
    },
    resolve: {
      alias: {
        '@': path.resolve(cwd, 'src'),
        vue: 'vue', // keep Vue pointing to correct runtime
        // ⛔ these enforce dev/runtime exclusion
        '@vue/compiler-dom': '/dev/null',
        '@vue/compiler-sfc': '/dev/null',
        '@vue/compiler-ssr': '/dev/null',
      },
      extensions: ['.js', '.json', '.jsx', '.mjs', '.ts', '.tsx', '.vue'],
    },
  };

  const merged = deepmerge(baseConfig, overrides);
  return defineConfig(merged);
}
