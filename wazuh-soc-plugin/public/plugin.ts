import {
  AppMountParameters,
  AppNavLinkStatus,
  CoreSetup,
  CoreStart,
  Plugin,
} from '../../../src/core/public';
import { registerSocHeaderButton } from './components/HeaderButton';

const PLUGIN_ID = 'socInvestigations';

const WAZUH_SECOPS_CATEGORY = {
  id: 'wz-category-security-operations',
  label: 'Security operations',
  order: 400,
  euiIconType: 'securityApp',
};

export class SocInvestigationsPlugin implements Plugin<{}, {}> {
  public setup(core: CoreSetup): {} {
    core.application.register({
      id: PLUGIN_ID,
      title: 'SOC Investigations',
      euiIconType: 'inspect',
      order: 90,
      category: WAZUH_SECOPS_CATEGORY,
      navLinkStatus: AppNavLinkStatus.default,
      mount: async (params: AppMountParameters) => {
        const [coreStart] = await core.getStartServices();
        const { renderApp } = await import('./application');
        return renderApp(coreStart, params);
      },
    });

    const navGroup = (core.chrome as any)?.navGroup;
    if (navGroup?.getNavGroupEnabled?.() && navGroup.addNavLinksToGroup) {
      navGroup.addNavLinksToGroup(
        { id: 'all', title: 'Analytics', description: '' },
        [{ id: PLUGIN_ID, title: 'SOC Investigations' }],
      );
    }

    return {};
  }

  public start(core: CoreStart): {} {
    registerSocHeaderButton(core);
    return {};
  }

  public stop(): void {}
}
