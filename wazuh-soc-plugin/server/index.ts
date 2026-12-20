import { PluginInitializerContext } from '../../../src/core/server';
import { SocInvestigationsServerPlugin } from './plugin';

export function plugin(
  initializerContext: PluginInitializerContext,
): SocInvestigationsServerPlugin {
  return new SocInvestigationsServerPlugin(initializerContext);
}
