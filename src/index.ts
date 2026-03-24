import path from 'path';
import type { PluginBootstrap } from '@assetview/sdk/contracts';

import { getDirname } from './_common';
import { MyPlugin } from './plugin';

// Make sure we import all auto discovered objects
import './autoload';

// Global Instance
const packageJsonPath = path.join(getDirname(import.meta.url), '../package.json');
const plugin = new MyPlugin({ packageJsonPath });

export default {
  getInfo: () => plugin.toInfo(),
  getObject: () => plugin,
} satisfies PluginBootstrap;
