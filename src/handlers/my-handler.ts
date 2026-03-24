import * as av from '@assetview/sdk';
import * as ctx from './my-handler.ctx.js';

@av.RegisterInfo(ctx.PluginUUID, ctx.BudgetingHandlerInfo.uuid)
export class BudgetingHandler extends av.BaseAssetHandler<void, ctx.InstanceConfig> {
  constructor() {
    super(ctx.BudgetingHandlerInfo);
  }

  onInit(): void {
    // const router = this.context.myRegistry.api.createRpcRouter<ctx.BudgetingHandlerRpcMethods>();

    // TODO: register RPC methods
    // router.call('getData', async (req) => {
    //   return { result: null };
    // });
  }
}
