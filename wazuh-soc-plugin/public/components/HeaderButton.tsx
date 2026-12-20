import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  EuiHeaderSectionItemButton,
  EuiIcon,
  EuiToolTip,
} from '@elastic/eui';
import { I18nProvider } from '@osd/i18n/react';
import type {
  CoreStart,
  ISidecarConfig,
  OverlayRef,
} from '../../../src/core/public';
import { SidecarPanel } from './SidecarPanel';

const DEFAULT_SIDECAR_WIDTH = 480;

export const SocHeaderButton: React.FC<{ core: CoreStart }> = ({ core }) => {
  const sidecarRef = useRef<OverlayRef | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const closeSidecar = useCallback(() => {
    void sidecarRef.current?.close();
  }, []);

  const openSidecar = useCallback(() => {
    if (sidecarRef.current) {
      return;
    }
    const sidecar = core.overlays.sidecar.open(
      (element: HTMLElement) => {
        element.setAttribute('data-no-focus-lock', 'true');
        const root = createRoot(element);
        root.render(
          <I18nProvider>
            <SidecarPanel core={core} onClose={closeSidecar} />
          </I18nProvider>,
        );
        return () => setTimeout(() => root.unmount());
      },
      {
        'data-test-subj': 'socInvestigationsSidecar',
        className: 'hide-for-sharing',
        classNameButton: 'osd-resetFocusState',
        config: {
          dockedMode: 'right' as ISidecarConfig['dockedMode'],
          paddingSize: DEFAULT_SIDECAR_WIDTH,
        },
      },
    );
    sidecarRef.current = sidecar;
    setIsOpen(true);
    void sidecar.onClose.then(() => {
      sidecarRef.current = null;
      setIsOpen(false);
    });
  }, [core, closeSidecar]);

  useEffect(() => closeSidecar, [closeSidecar]);

  return (
    <EuiToolTip content="SOC Investigations" position="bottom">
      <EuiHeaderSectionItemButton
        aria-label={
          isOpen
            ? 'SOC Investigations panelini kapat'
            : 'SOC Investigations panelini aç'
        }
        aria-expanded={isOpen}
        onClick={() => {
          if (sidecarRef.current) {
            closeSidecar();
          } else {
            openSidecar();
          }
        }}
        data-test-subj="socInvestigationsHeaderButton"
      >
        <EuiIcon type="inspect" size="l" />
      </EuiHeaderSectionItemButton>
    </EuiToolTip>
  );
};

export function registerSocHeaderButton(core: CoreStart): void {
  const isNewHomePageEnabled = Boolean(
    core.uiSettings.get('home:useNewHomePage'),
  );

  core.chrome.navControls[
    isNewHomePageEnabled ? 'registerLeftBottom' : 'registerRight'
  ]({
    order: 85,
    mount: (element: HTMLElement) => {
      const root = createRoot(element);
      root.render(<SocHeaderButton core={core} />);
      return () => root.unmount();
    },
  });
}
