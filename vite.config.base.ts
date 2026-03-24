// vite.config.ts
import { defineConfig, UserConfig, LibraryFormats } from 'vite';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { builtinModules } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { deepmerge } from 'deepmerge-ts';

// Plugins
import { visualizer } from 'rollup-plugin-visualizer';

interface DefinePluginConfigOptions {
  name?: string;
  entry?: string;
  outDir?: string;
  format?: LibraryFormats;
  extension?: string;
  noExternal?: string[];
  // cssFileName?: string;
}

function shellCopyPlugin(): import('vite').Plugin {
  return {
    name: 'shell-copy',
    closeBundle() {
      execSync('cp -r public dist/public', { stdio: 'inherit' });
    },
  };
}

/**
 * Plugin to compile .assetview/templates/*.js to dist/.assetview/templates/*.json
 * Also copies existing .json files to dist/.assetview/templates/
 */
function compileTemplatesPlugin(): import('vite').Plugin {
  return {
    name: 'compile-templates',
    async closeBundle() {
      const cwd = process.cwd();
      const srcDir = path.join(cwd, '.assetview/templates');
      const distDir = path.join(cwd, 'dist/.assetview/templates');

      if (!fs.existsSync(srcDir)) {
        return;
      }

      // Ensure dist/.assetview/templates exists
      fs.mkdirSync(distDir, { recursive: true });

      const files = fs.readdirSync(srcDir);
      let compiledCount = 0;
      let copiedCount = 0;

      for (const file of files) {
        const srcPath = path.join(srcDir, file);

        // Skip directories
        if (fs.statSync(srcPath).isDirectory()) continue;

        if (file.endsWith('.ts')) {
          console.error(`[vite-config] ✗ TypeScript templates not supported: ${file}`);
          console.error(`[vite-config]   Convert to .js or pre-compile to .json`);
          throw new Error(`TypeScript template not supported: ${file}`);
        }

        if (file.endsWith('.js')) {
          // Compile .js to .json
          try {
            const fileUrl = pathToFileURL(srcPath).href;
            const module = await import(fileUrl);
            const template = module.default;

            if (!template) {
              console.warn(`[vite-config] ⚠ No default export in ${file}, skipping`);
              continue;
            }

            const jsonName = file.replace(/\.(ts|js)$/, '.json');
            const destPath = path.join(distDir, jsonName);
            fs.writeFileSync(destPath, JSON.stringify(template, null, 2));
            console.log(`[vite-config] ✓ Compiled template: ${file} → ${jsonName}`);
            compiledCount++;
          } catch (e: any) {
            console.error(`[vite-config] ✗ Failed to compile ${file}:`);
            console.error(`[vite-config]   ${e.message || e}`);
          }
        } else if (file.endsWith('.json')) {
          // Copy .json files as-is
          const destPath = path.join(distDir, file);
          fs.copyFileSync(srcPath, destPath);
          copiedCount++;
        }
      }

      if (compiledCount > 0 || copiedCount > 0) {
        console.log(
          `[vite-config] ✓ Templates: ${compiledCount} compiled, ${copiedCount} copied to dist/.assetview/templates/`
        );
      }
    },
  };
}

const isProd = process.env.NODE_ENV === 'production';
console.log(`Building Plugin for ${isProd ? 'PROD' : 'DEV'}`);

export function definePluginConfig(overrides: UserConfig = {}, options: DefinePluginConfigOptions = {}) {
  const format = options.format ?? 'es';
  const outDir = options.outDir ?? 'dist';
  const extension = options.extension ?? 'js';
  const noExternal = [
    ...(options.noExternal ?? []),
    '@assetview/core',
    '@assetview/contracts',
    '@assetview/sdk',
    '@azure/data-tables',
    'tslib',
    'luxon',
    'big.js',
    'axios',
    'p-queue',
    'lru-cache',
    'class-transformer',
    'nanoid',
    'uuid',
  ];

  const baseConfig: UserConfig = defineConfig({
    publicDir: false,
    plugins: [
      shellCopyPlugin(),
      compileTemplatesPlugin(),
      ...(isProd ? [] : [visualizer({ filename: 'stats.html', template: 'treemap' })]),
    ],
    resolve: {
      // preserveSymlinks: true, // 👈 important for bundling local monorepo packages
    },
    optimizeDeps: {
      include: [...noExternal], // ✅ force process it
    },
    ssr: {
      noExternal: [/./, ...noExternal], // ✅ bundle it for SSR
    },
    build: {
      ssr: true, // 👈 ensures no web polyfills
      target: 'node18',
      outDir,
      emptyOutDir: true,
      minify: isProd ? 'esbuild' : false,
      sourcemap: !isProd,
      lib: {
        entry: path.resolve(process.cwd(), 'src/index.ts'),
        formats: [format],
        fileName: () => `index.${extension}`,
      },
      rollupOptions: {
        external: [
          ...builtinModules,
          ...builtinModules.map((m) => `node:${m}`),
          // Optional: externals you don’t want to bundle
        ],
        output: {
          format: format,
          entryFileNames: `index.${extension}`, // 👈 produce a single file
          chunkFileNames: undefined,
          assetFileNames: undefined, // ✅ disables emitted assets (like CSS)
          manualChunks: undefined,
          inlineDynamicImports: true, // ✅ CRUCIAL: disables dynamic import splitting
        },
        treeshake: {
          moduleSideEffects: false,
        },
      },
    },
  });
  const merged = deepmerge(baseConfig, overrides);
  return defineConfig(merged);
}
