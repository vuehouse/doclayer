import { hooks } from '../hooks';
import { defineDoclayerModule } from './macros';

import { default as adapterRouteTap } from './adapterRouteTap';
import { default as componentDrop } from './componentDrop';
import { default as contentPathMap } from './contentPathMap';
import { default as layoutInject } from './layoutInject';
import { default as localeResolve } from './localeResolve';
import { default as mdTransform } from './mdTransform';
import { default as mdlConfigConvert } from './mdlConfigConvert';
import { default as nitroConfigInit } from './nitroConfigInit';
import { default as nitroPluginHook } from './nitroPluginHook';
import { default as nuxtConfigInit } from './nuxtConfigInit';
import { default as publicResolve } from './publicResolve';
import { default as resourceCleanup } from './resourceCleanup';
import { default as rootPrep } from './rootPrep';
import { default as sharedComponentMap } from './sharedComponentMap';
import { default as tailwindMod } from './tailwindMod';
import { default as templateResolve } from './templateResolve';

import type { ModuleOptions } from '@vuehouse/dl/types';
import type { Nuxt } from 'nuxt/schema';

/**
 * Registers and initializes all DocLayer modules required by the application.
 *
 * @returns Promise that resolves when all modules have been set up.
 */
// TODO [next]: move these checks to modules, it's not necessary here?
export async function registerDoclayerModules(nuxtOptions: Nuxt['options'], modules: ModuleOptions['modules']) {
  // Initialize user-defined modules
  modules && modules.length !== 0 && modules.forEach(async (module) => await module(defineDoclayerModule).setup());
  // Initialize modules
  await resourceCleanup.setup();
  await templateResolve.setup();
  await componentDrop.setup();
  await layoutInject.setup();
  await contentPathMap.setup();
  await sharedComponentMap.setup();
  await localeResolve.setup();
  if (!(nuxtOptions._prepare || nuxtOptions.dev)) {
    await nitroConfigInit.setup();
    await publicResolve.setup();
  }
  if (nuxtOptions._prepare) {
    await rootPrep.setup();
    await tailwindMod.setup();
    await mdlConfigConvert.setup();
  } else {
    await nuxtConfigInit.setup();
    await nitroPluginHook.setup();
    await adapterRouteTap.setup();
    await mdTransform.setup();
  }
  // Call lifecycle hooks
  hooks.callHook('dl:modules-done');
}
