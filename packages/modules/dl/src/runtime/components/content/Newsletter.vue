<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['grid', 'grid-cols-12', 'mb-20'],
  container: [
    'u-space-p/2',
    'u-border-color',
    'u-background-color',
    'border',
    'u-border-radius',
    'col-span-12',
    'md:col-span-8',
    'md:col-start-3',
  ],
  form: ['grid', 'grid-cols-12', 'items-center', 'justify-center', 'gap-2', 'w-full'],
  fieldset: ['col-span-9', 'items-center'],
  input: ['w-full', 'pl-12', 'border-0', 'outline-0'],
  button: ['u-space-px', 'u-space-m/2', 'col-span-3', 'justify-center', 'h-12', 'md:min-w-[7.5rem]'],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useAppConfig,
  useAsyncData,
  useComponentUi,
  useContentGuard,
  useToast,
  utilBooleanString,
  utilCastItem,
  utilWindowWidth,
} from '#imports';
import { reactive, useTemplateRef } from 'vue';

import type { AppConfig, DeepNonNullable, StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlNewsletter';
      /**
       * Enables lazy loading of the component.
       */
      lazy: StringifiedBoolean;
      /**
       * Button label.
       */
      buttonLabel: string;
      /**s
       * Inout placeholder.
       */
      inputPlaceholder: string;
      /**
       * Whether to disable submission action, for presentational reasons.
       */
      disabled: StringifiedBoolean;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlNewsletter',
    lazy: true,
    buttonLabel: 'Subscribe',
    inputPlaceholder: 'Add your email address ...',
    ui,
  },
);

const { dl } = utilCastItem<DeepNonNullable<AppConfig>>(useAppConfig());
const { resolvePropsUi } = useComponentUi();
const toast = useToast();

useContentGuard(!dl.adapters?.newsletter, {
  message:
    'Newsletter adapter is not configured. If you want to use DlNewsletter component please configure the adapter (dl.adapters) in the app.config.ts file.',
  source: props._name,
});

const formRef = useTemplateRef<HTMLFormElement>('formRef');
const model = reactive({
  email: '',
  loading: false,
});

/**
 * Handles form submission.
 *
 * @param payload - The form submission payload.
 * @returns The newsletter adapter response or refuses the submission if the form template Ref doesn't exist.
 */
async function handleSubmit(): Promise<void> {
  const form = formRef.value;
  if (form) {
    model.loading = true;
    // Show native validation messages
    if ('checkValidity' in form && !form.checkValidity()) {
      form.reportValidity();
    }
    if (utilBooleanString(props.disabled)) return;

    const { status, error, data } = await dl.adapters.newsletter(
      {
        email: model.email,
      },
      useAsyncData,
    );
    model.loading = false;
    if (error.value || status.value === 'error' || utilCastItem<{ error: unknown }>(data.value)?.error) {
      toast.add({
        title: 'Oops!',
        description: 'Something went wrong. Please try again later.',
        icon: 'lucide:x-circle',
        color: 'error',
        close: false,
      });
      return;
    }
    model.email = '';
    toast.add({
      title: 'Awesome!',
      description: 'You have been subscribed.',
      icon: 'lucide:check-circle',
      color: 'success',
      close: false,
    });
  }
}
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <div :class="['dl-newsletter', $ui.base]" aria-label="DlNewsletter">
      <div :class="$ui.container.base">
        <NuxtForm id="newsletter-email-form" ref="formRef" :class="$ui.form.base" :state="model" @submit="handleSubmit">
          <NuxtFormField name="newsletter-email" :class="$ui.fieldset.base">
            <NuxtInput
              id="newsletter-email"
              v-model="model.email"
              :ui="{ root: 'w-full', base: [$ui.input.base] }"
              :placeholder="inputPlaceholder"
              aria-required="true"
              leading-icon="lucide:mail"
              maxlength="300"
              minlength="5"
              required
              size="xl"
              type="email"
              variant="ghost"
            />
          </NuxtFormField>
          <NuxtButton
            :class="$ui.button.base"
            :loading="model.loading"
            :aria-label="buttonLabel"
            for="newsletter-email"
            loading-icon="lucide:circle-dot-dashed"
            size="xl"
            type="submit"
            variant="subtle"
          >
            <span :class="{ 'sr-only': !utilWindowWidth(720) || model.loading }" class="truncate">
              {{ model.loading ? 'loading' : buttonLabel }}
            </span>
            <template v-if="!utilWindowWidth(720)">
              <Icon aria-hidden="true" class="h-4" name="lucide:send" />
            </template>
          </NuxtButton>
        </NuxtForm>
      </div>
    </div>
  </DlWrapper>
</template>

<style lang="css" scoped>
.dl-newsletter:deep(input) {
  @apply bg-transparent;
}
</style>
