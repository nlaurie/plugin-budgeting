import * as ux from '@assetview/sdk/ux';
import * as ctx from './index.ctx.js';
import './autoload.js';

const autoComponents = import.meta.glob('./**/*.vue', { eager: true });
ux.autoRegisterComponents(ctx.PluginUUID, autoComponents);

class BudgetingUxPlugin extends ux.BaseUxPlugin<void> {
  uuid = ctx.PluginUUID;
  id = ctx.PluginID;

  onInstall(): void {
    // Components are already registered via autoRegisterComponents above
  }
}

ux.autoInstallPlugin(new BudgetingUxPlugin());
export default BudgetingUxPlugin;
