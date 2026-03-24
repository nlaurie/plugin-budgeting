import type { App, Component, DefineComponent } from 'vue';

export function registerComponent(app: App, name: string, definition: Component | DefineComponent): void {
  if (app.component(name)) unregisterComponent(app, name); // Use Sparingly (not supported)
  app.component(name, definition);
}

export function unregisterComponent(app: App, name: string): void {
  delete app._context.components[name];
}
