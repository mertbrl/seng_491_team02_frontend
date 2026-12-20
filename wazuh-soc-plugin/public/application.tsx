import React from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from '@osd/i18n/react';
import type { AppMountParameters, CoreStart } from '../../src/core/public';
import { InvestigationsApp } from './components/InvestigationsApp';

export function renderApp(
  core: CoreStart,
  { element }: AppMountParameters,
): () => void {
  core.chrome.setBreadcrumbs([{ text: 'SOC Investigations' }]);
  const root = createRoot(element);
  root.render(
    <I18nProvider>
      <InvestigationsApp core={core} />
    </I18nProvider>,
  );
  return () => root.unmount();
}
