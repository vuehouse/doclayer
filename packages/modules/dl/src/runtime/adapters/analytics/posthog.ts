import { default as defineDoclayerAdapter } from '../../macros/defineDoclayerAdapter';

/** PostHog adapter configuration. */
type PostHogConfig = {
  token: string;
  apiHost?: string;
  defaults?: string;
  optOut?: 'development' | 'production';
  personProfiles?: 'identified_only' | 'always';
};
/** PostHog adapter context. */
type AdapterContext = { config: PostHogConfig; input: undefined };

const posthogLoader =
  '!function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="Th Mh Eh Ah Oh init dd vd rd ad md mc hd yd ed xd $d Cd Td Id Md capture getExtension fd mr ld ud calculateEventProperties Ad register register_once register_for_session unregister unregister_for_session Dd sd Pd getFeatureFlag getFeatureFlagPayload getFeatureFlagResult getAllFeatureFlags isFeatureEnabled reloadFeatureFlags updateFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSurveysLoaded onSessionId getSurveys getActiveMatchingSurveys onActiveMatchingSurveysChanged renderSurvey displaySurvey cancelPendingSurvey canRenderSurvey canRenderSurveyAsync Ld identify setPersonProperties unsetPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset Nd shutdown setIdentity clearIdentity get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException addExceptionStep captureLog startExceptionAutocapture stopExceptionAutocapture loadToolbar get_property getSessionProperty Od wd createPersonProfile setInternalOrTestUser Fd Nh Dh opt_in_capturing opt_out_capturing Lh has_opted_in_capturing has_opted_out_capturing get_explicit_consent_status is_capturing clear_opt_in_out_capturing bd debug yc Ls getPageViewId captureTraceFeedback captureTraceMetric Zh".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);';

export default defineDoclayerAdapter<AdapterContext>((adapter, { config }) => {
  const apiHost = config.apiHost ?? 'https://eu.i.posthog.com';
  const defaults = config.defaults ?? '2026-05-30';
  const personProfiles = config.personProfiles ?? 'identified_only';
  const optOut =
    config.optOut && config.optOut === 'development' ? true : config.optOut === 'production' ? false : true;
  return adapter(
    'analytics-posthog',
    async (nuxt) => {
      if (!nuxt) return;
      nuxt.head.push({
        script: [
          {
            innerHTML: `
              ${posthogLoader}
              posthog.init('${config.token}', {
                api_host: '${apiHost}',
                defaults: '${defaults}',
                person_profiles: '${personProfiles}',
                opt_out_capturing_by_default: ${optOut ?? true}
              });
            `,
          },
        ],
      });
    },
    true,
  );
});
