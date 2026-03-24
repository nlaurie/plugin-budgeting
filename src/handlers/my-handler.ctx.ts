import * as c from '@assetview/sdk/contracts';
import { PluginUUID } from '../plugin.ctx.js';

export { PluginUUID };

// TODO: define your instance configuration
export interface InstanceConfig {
  // e.g. apiKey?: string;
}

// TODO: define your RPC method signatures
export interface BudgetingHandlerRpcMethods {
  // e.g. getData: (req: { id: string }) => Promise<{ result: unknown }>;
}

export const BudgetingHandlerInfo: c.AssetHandlerInfo<void, InstanceConfig> = {
  uuid: '950659f7-88ff-405e-8b8f-decb3ce88184',
  type: c.AssetHandlerType.AssetHandler,
  id: 'my-handler',
  label: 'Budgeting',
  configurationInfo: {
    default: { data: {} },
    uxInfo: {
      editor: {
        type: c.ConfigurationUxEditor.SchemaForm,
        schema: {},
      },
    },
  },
  uxInfo: {
    supports: [
      { id: 'my-handler-details', scope: 'local' },
    ],
  },
};
