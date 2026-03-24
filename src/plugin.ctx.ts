import * as c from '@assetview/sdk/contracts';

export const PluginUUID = '5894f8cf-9071-4f81-961d-00bf8cb71009';
export const PluginID = 'com.assetview.budgeting';

export interface PluginConfiguration {
  // TODO: add configuration fields
}

export const PluginInfo: c.PluginInfo<PluginConfiguration> = {
  type: c.PluginType.ExtensionPlugin,
  uuid: PluginUUID,
  id: PluginID,
  label: '', // auto-extracted from assetview.label in package.json
  securityInfo: { description: 'Budgeting' },
  configurationInfo: {
    default: { data: {} },
    uxInfo: {
      editor: {
        type: c.ConfigurationUxEditor.SchemaForm,
        schema: {},
      },
    },
  },
  uxInfo: { supports: [], routes: [] },
};
