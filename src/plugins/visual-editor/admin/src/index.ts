import type { StrapiApp } from '@strapi/strapi/admin';

import { VisualEditorPanel } from './components/VisualEditorPanel';

interface ContentManagerApis {
  addEditViewSidePanel(panels: unknown[]): void;
}

export default {
  register() {},
  bootstrap(app: StrapiApp) {
    const { addEditViewSidePanel } = app.getPlugin('content-manager')
      .apis as unknown as ContentManagerApis;
    addEditViewSidePanel([VisualEditorPanel]);
  },
};
