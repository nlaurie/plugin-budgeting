import * as gulp from 'gulp';
import path from 'path';
import fs from 'fs';

import { plugins, runCmd, gulpTaskRunner } from '@assetview/gulp-assetview';

plugins.registerTasks(gulp);

const PLUGIN_PATHS = [
  'ux',
  // Add more plugin paths here
];

function getArg(name, fallback) {
  const prefix = `--${name}=`;
  // eslint-disable-next-line no-undef
  const raw = process.argv.find((arg) => arg.startsWith(prefix));
  return raw ? raw.slice(prefix.length) : fallback;
}

// ============================================================================
// Component Registration Verification
// ============================================================================

/**
 * Recursively find files matching a pattern
 */
function findFiles(dir, pattern, results = []) {
  if (!fs.existsSync(dir)) {
    return results;
  }

  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      findFiles(filePath, pattern, results);
    } else if (pattern.test(file)) {
      results.push(filePath);
    }
  }

  return results;
}

/**
 * Extract component references from a server-side ctx.ts file
 */
function extractComponentReferences(filePath, content) {
  const references = [];
  const regex = /component:\s*\{\s*id:\s*['"`]([^'"`]+)['"`](?:,\s*scope:\s*['"`]([^'"`]+)['"`])?\s*\}/g;

  let match;
  while ((match = regex.exec(content)) !== null) {
    references.push({
      id: match[1],
      scope: match[2] || undefined,
      file: filePath,
    });
  }

  return references;
}

/**
 * Check if a Vue component file has proper registration
 */
function checkVueComponentRegistration(vueFilePath, componentId, pluginPath) {
  if (!fs.existsSync(vueFilePath)) {
    return { exists: false };
  }

  const content = fs.readFileSync(vueFilePath, 'utf-8');
  const hasRegistration = /defineRegistration|registration:\s*ux1\.defineRegistration/.test(content);

  if (!hasRegistration) {
    return { exists: true, hasRegistration: false };
  }

  const hasManagedInfo = /managedInfo:/.test(content);

  // Try to extract ID - first check for literal string
  let registeredId = null;
  const literalIdMatch = content.match(/id:\s*['"`]([^'"`]+)['"`]/);

  if (literalIdMatch) {
    registeredId = literalIdMatch[1];
  } else {
    // Check for Info object reference: id: ctx.SomeInfo.id
    const infoIdMatch = content.match(/id:\s*ctx\.(\w+)\.id/);
    if (infoIdMatch && pluginPath) {
      const srcPath = path.join(pluginPath, 'src');
      const ctxFiles = findFiles(srcPath, /\.ctx\.ts$/);

      for (const ctxFile of ctxFiles) {
        const ctxContent = fs.readFileSync(ctxFile, 'utf-8');
        const infoExportPattern = new RegExp(
          `export\\s+const\\s+${infoIdMatch[1]}[^}]+id:\\s*['"\`]([^'"\`]+)['"\`]`,
          's'
        );
        const infoMatch = ctxContent.match(infoExportPattern);

        if (infoMatch) {
          registeredId = infoMatch[1];
          break;
        }
      }
    }
  }

  const idMatches = registeredId === componentId;

  return {
    exists: true,
    hasRegistration: true,
    hasManagedInfo,
    registeredId,
    idMatches,
  };
}

/**
 * Find Vue component file by ID
 */
function findVueComponent(pluginPath, componentId) {
  const uxPath = path.join(pluginPath, 'ux', 'src');

  if (!fs.existsSync(uxPath)) {
    return null;
  }

  const vueFiles = findFiles(uxPath, /\.vue$/);

  for (const vueFile of vueFiles) {
    const content = fs.readFileSync(vueFile, 'utf-8');

    // Check for literal string ID: id: 'component-id'
    const literalIdMatch = content.match(/id:\s*['"`]([^'"`]+)['"`]/);
    if (literalIdMatch && literalIdMatch[1] === componentId) {
      return vueFile;
    }

    // Check for Info object reference: id: ctx.SomeInfo.id
    // Extract the Info object name and check if it matches the component ID
    const infoIdMatch = content.match(/id:\s*ctx\.(\w+)\.id/);
    if (infoIdMatch) {
      // Read the corresponding .ctx.ts file to get the actual ID
      const srcPath = path.join(pluginPath, 'src');
      const ctxFiles = findFiles(srcPath, /\.ctx\.ts$/);

      for (const ctxFile of ctxFiles) {
        const ctxContent = fs.readFileSync(ctxFile, 'utf-8');
        // Look for export const SomeInfo with id: 'component-id'
        const infoExportPattern = new RegExp(
          `export\\s+const\\s+${infoIdMatch[1]}[^}]+id:\\s*['"\`]([^'"\`]+)['"\`]`,
          's'
        );
        const infoMatch = ctxContent.match(infoExportPattern);

        if (infoMatch && infoMatch[1] === componentId) {
          return vueFile;
        }
      }
    }
  }

  return null;
}

/**
 * Verify component registrations for the current plugin
 */
function verifyComponentRegistrations() {
  const pluginPath = process.cwd();
  const srcPath = path.join(pluginPath, 'src');

  if (!fs.existsSync(srcPath)) {
    console.log(`  ⚠️  No src/ directory found, skipping component verification`);
    return { errors: [], warnings: [] };
  }

  const errors = [];
  const warnings = [];
  const ctxFiles = findFiles(srcPath, /\.ctx\.ts$/);
  let totalChecked = 0;

  for (const ctxFile of ctxFiles) {
    const content = fs.readFileSync(ctxFile, 'utf-8');
    const references = extractComponentReferences(ctxFile, content);

    for (const ref of references) {
      totalChecked++;

      const vueFile = findVueComponent(pluginPath, ref.id);

      if (!vueFile) {
        errors.push(`Component '${ref.id}' referenced in ${path.relative(pluginPath, ctxFile)} not found`);
        continue;
      }

      const check = checkVueComponentRegistration(vueFile, ref.id, pluginPath);

      if (!check.hasRegistration) {
        errors.push(`Component '${ref.id}' at ${path.relative(pluginPath, vueFile)} missing registration`);
        continue;
      }

      if (!check.idMatches) {
        errors.push(
          `Component '${ref.id}' registration ID mismatch: expected '${ref.id}', got '${check.registeredId}'`
        );
        continue;
      }

      if (ref.scope === 'local' && !check.hasManagedInfo) {
        warnings.push(`Component '${ref.id}' has scope: 'local' but missing managedInfo`);
      }

      const isColocated = /\/(handlers|providers|features|provider-source|handlers-)\//.test(vueFile);
      if (isColocated && !ref.scope) {
        warnings.push(`Component '${ref.id}' is co-located but missing scope property`);
      }
    }
  }

  if (totalChecked > 0) {
    console.log(`  ✅ Verified ${totalChecked} component references`);
  }

  return { errors, warnings, totalChecked };
}

// Verify component registration task
gulp.task('verify-components', async () => {
  console.log('\n🔍 Verifying component registrations...');

  const result = verifyComponentRegistrations();

  if (result.errors.length > 0) {
    console.log('\n❌ Component Registration Errors:');
    result.errors.forEach((error) => console.log(`  - ${error}`));
  }

  if (result.warnings.length > 0) {
    console.log('\n⚠️  Component Registration Warnings:');
    result.warnings.forEach((warning) => console.log(`  - ${warning}`));
  }

  if (result.errors.length > 0) {
    throw new Error(`Component registration verification failed with ${result.errors.length} errors`);
  }

  if (result.errors.length === 0 && result.warnings.length === 0 && result.totalChecked > 0) {
    console.log('✅ All component registrations verified\n');
  }
});

// Run verification after copy public
// Can be enabled with --verify flag or VERIFY_COMPONENTS=true env var
const shouldVerify = getArg('verify', 'false') === 'true' || process.env.VERIFY_COMPONENTS === 'true';
if (shouldVerify) {
  gulp.task('post-build', gulp.series(plugins.pluginCopyPublic, 'verify-components'));
} else {
  gulp.task('post-build', gulp.series(plugins.pluginCopyPublic));
}

// gulp.task('version-propagate', (done) => {
//   const rootPkgPath = path.resolve('package.json');
//   const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'));
//   const newVersion = rootPkg.version;

//   for (const pluginDir of PLUGIN_PATHS) {
//     const pkgPath = path.resolve(pluginDir, 'package.json');
//     const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
//     pkg.version = newVersion;

//     fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
//     // eslint-disable-next-line no-undef
//     console.log(`✅ Updated ${pkg.name} to ${newVersion}`);
//   }

//   done();
// });

const propagateVersion = async () => {
  const rootPkgPath = path.resolve('package.json');
  const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'));
  const newVersion = rootPkg.version;

  for (const pluginDir of PLUGIN_PATHS) {
    const pkgPath = path.resolve(pluginDir, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    pkg.version = newVersion;

    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
    // eslint-disable-next-line no-undef
    console.log(`✅ Updated ${pkg.name} to ${newVersion}`);
  }
};

// ============================================================================
// Link/Unlink Tasks for Local Development
// ============================================================================

gulp.task('link', async () => {
  console.log('🔗 Linking @assetview/sdk for local development...');
  await runCmd(`pnpm link @assetview/sdk`, { suppressOutput: true });
  await runCmd(`pnpm install -r`, { suppressOutput: true });
  console.log('✅ Linked @assetview/sdk');
});

gulp.task('unlink', async () => {
  console.log('🔓 Unlinking @assetview/sdk...');

  // Check if package.json has link: dependencies
  const hasLinkDeps =
    fs.existsSync('package.json') &&
    JSON.parse(fs.readFileSync('package.json', 'utf8')).dependencies &&
    Object.values(JSON.parse(fs.readFileSync('package.json', 'utf8')).dependencies || {}).some(
      (dep) => typeof dep === 'string' && dep.startsWith('link:')
    );

  if (hasLinkDeps) {
    await runCmd(`pnpm unlink @assetview/sdk`, { suppressOutput: true });
    await runCmd(`pnpm install -r`, { suppressOutput: true });
    console.log('✅ Unlinked @assetview/sdk');
  } else {
    console.log('ℹ️  No linked packages detected, skipping unlink');
  }
});

gulp.task('clean', async () => {
  console.log('🧹 Cleaning node_modules...');
  const delTree = async (dir) => {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  await delTree('node_modules');
  await delTree('ux/node_modules');
  console.log('✅ Cleaned node_modules');
});

gulp.task('fresh', async () => {
  console.log('🔄 Fresh install (unlink + clean + install)...');

  // Remove link entries from package.json files
  const removeLinkFromPackageJson = (pkgPath) => {
    if (!fs.existsSync(pkgPath)) return;
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    let modified = false;

    if (pkg.dependencies) {
      for (const [key, value] of Object.entries(pkg.dependencies)) {
        if (typeof value === 'string' && value.startsWith('link:')) {
          delete pkg.dependencies[key];
          modified = true;
        }
      }
    }

    if (modified) {
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
    }
  };

  removeLinkFromPackageJson('package.json');
  removeLinkFromPackageJson('ux/package.json');

  // Clean
  const delTree = async (dir) => {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  await delTree('node_modules');
  await delTree('ux/node_modules');

  // Reinstall
  await runCmd(`pnpm install`, { quiet: false });
  console.log('✅ Fresh install complete');
});

gulp.task('upgrade', async () => {
  console.log('⬆️  Upgrading @assetview packages...');
  await runCmd(`ncu -u @assetview/eslint-config @assetview/gulp-assetview @assetview/sdk && pnpm install -q`, {
    quiet: false,
  });
  await runCmd(`cd ux && ncu -u @assetview/eslint-config @assetview/gulp-assetview @assetview/sdk && pnpm install -q`, {
    quiet: false,
  });
  console.log('✅ Upgraded @assetview packages');
});

gulp.task('upgrade-vue', async () => {
  console.log('⬆️  Upgrading Vue packages...');
  await runCmd(`cd ux && ncu -u vue @vueuse/core && pnpm install -q`, { quiet: false });
  console.log('✅ Upgraded Vue packages');
});

gulp.task('upgrade-build', async () => {
  console.log('⬆️  Upgrading build tools...');
  await runCmd(
    `ncu -u vite vite-plugin-externals vite-tsconfig-paths @vitejs/plugin-vue vitest rollup-plugin-visualizer && pnpm install -q`,
    { quiet: false }
  );
  await runCmd(`cd ux && ncu -u vue-tsc && pnpm install -q`, { quiet: false });
  console.log('✅ Upgraded build tools');
});

gulp.task('upgrade-common', async () => {
  console.log('⬆️  Upgrading common dependencies and files...');

  // Copy common files from plugin-tools
  const pluginToolsCommon = path.resolve(process.cwd(), '../plugin-tools/common');
  if (fs.existsSync(pluginToolsCommon)) {
    await runCmd(`cp -r ${pluginToolsCommon}/. .`, { quiet: true });
    console.log('📁 Copied common files from plugin-tools');
  }

  // Upgrade common npm packages
  await runCmd(`ncu -u @types/node @types/luxon luxon axios big.js p-queue && pnpm install -q`, { quiet: false });
  await runCmd(`cd ux && ncu -u @types/luxon luxon axios big.js p-queue && pnpm install -q`, { quiet: false });
  console.log('✅ Upgraded common dependencies');
});

gulp.task('version', async () => {
  const bumpType = getArg('type', 'patch');
  const pushEnabled = getArg('push', 'false') == 'true'; // default false

  if (!['patch', 'minor', 'major'].includes(bumpType)) {
    // eslint-disable-next-line no-undef
    console.error(`❌ Invalid version type: ${bumpType}`);
    // eslint-disable-next-line no-undef
    process.exit(1);
  }

  // eslint-disable-next-line no-undef
  console.log(`🔧 Bumping version with type: ${bumpType}`);

  // 1. Bump root version
  await runCmd(`pnpm version ${bumpType} --no-git-tag-version`);
  const version = (await runCmd(`node -p "require('./package.json').version"`)).trim();

  // 2. Propagate to plugins
  await propagateVersion();

  // 4. Stage all changes and commit
  await runCmd('git add .');
  await runCmd(`git commit -m "chore: release v${version}"`);

  // 5. Create tag and push
  if (pushEnabled) {
    await runCmd(`git tag v${version}`);
    await runCmd(`git push && git push --tags`);
    console.log(`✅ Pushed v${version}`);
  } else {
    console.log(`🛑 Push suppressed (use --push=false)`);
  }
});
