import * as av from '@assetview/sdk';
import type * as c from '@assetview/sdk/contracts';
import * as ctx from './plugin.ctx.js';

export class BudgetingPlugin extends av.BasePlugin<ctx.PluginConfiguration, void> {
  constructor(options: av.PluginOptions = {}) {
    super(ctx.PluginInfo, options);
  }

  onInit(): c.MaybePromise<void> {
    // TODO: initialize plugin
  }

  onDiscover(): c.ManagedObjectInfo[] {
    return [];
  }
}
