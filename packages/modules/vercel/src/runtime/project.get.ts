import { useRuntimeConfig } from '#imports';
import { eventHandler, setHeader } from 'h3';

import type { ModuleOptions } from '../module';

export default eventHandler(async (event) => {
  const { projectId, orgId } = useRuntimeConfig(event).dlVercel as ModuleOptions;
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  // Build Vercel project config
  return JSON.stringify({
    projectId,
    orgId,
  });
});
