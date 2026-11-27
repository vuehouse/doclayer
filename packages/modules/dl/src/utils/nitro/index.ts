import { prerenderRoute } from './hooks';

import type { ModuleOptions } from '@vuehouse/dl/types';
import type { NitroHooks } from 'nitropack';

type HooksOptions = Pick<ModuleOptions, 'debug'> & { publicDir?: string };

export const hooks: (options: HooksOptions) => Partial<NitroHooks> = () => ({
  'prerender:route': prerenderRoute,
});

export { routeRules } from './routes';
