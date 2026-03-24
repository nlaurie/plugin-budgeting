import type { PluginBootstrap } from '@assetview/sdk/contracts';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { BudgetingPlugin } from './plugin.js';
import './autoload.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageJsonPath = join(__dirname, '../package.json');

const plugin = new BudgetingPlugin({ packageJsonPath });

export default {
  getInfo: () => plugin.toInfo(),
  getObject: () => plugin,
} satisfies PluginBootstrap;
