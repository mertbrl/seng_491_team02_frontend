import {
  CoreSetup,
  CoreStart,
  Logger,
  Plugin,
  PluginInitializerContext,
} from '../../../src/core/server';
import { registerRoutes } from './routes';

export class SocInvestigationsServerPlugin implements Plugin<{}, {}> {
  private readonly logger: Logger;

  constructor(initializerContext: PluginInitializerContext) {
    this.logger = initializerContext.logger.get();
  }

  public setup(core: CoreSetup): {} {
    const router = core.http.createRouter();
    registerRoutes(router, this.logger);
    this.logger.info('socInvestigations: server plugin initialized');
    return {};
  }

  public start(_core: CoreStart): {} {
    return {};
  }

  public stop(): void {
    this.logger.info('socInvestigations: server plugin stopped');
  }
}
