import type { Ref } from 'vue';

/** `useAsyncData` request status union. */
type AsyncDataRequestStatus = 'idle' | 'pending' | 'success' | 'error';

/** Prompt confidence. */
export type PromptConfidence = 'high' | 'medium' | 'low' | 'cref_only';
/** Remote API request payload. */
export type PromptApiRequestBody = {
  /** Context to use for the remote API request. */
  context: string;
  /** Prompt to use for the remote API request. */
  prompt: string;
};
/** Prompt API response status record. */
type PromptApiResponseStatusRecord<_Extract extends AsyncDataRequestStatus = 'success'> = {
  status: Extract<AsyncDataRequestStatus, _Extract> | Ref<Extract<AsyncDataRequestStatus, _Extract>>;
};
/** Success payload for the Prompt API. */
type SuccessData<Data extends Record<string, unknown> | undefined = undefined> = Data extends undefined
  ? { answer: string; confidence?: PromptConfidence; score?: number }
  : Data;
/** Response structure for the Prompt API. */
export type PromptApiResponse<Data extends Record<string, unknown> | undefined = undefined> = (
  | {
      /** Success data object. */
      data: PromptApiResponseStatusRecord & SuccessData<Data> & { status: 'success' };
    }
  | {
      /** Error flag; comes from the H3 Error object. */
      error: boolean;
      /** Error message. */
      message: string;
      /** Data object. */
      data: { status: 'error'; message: string };
    }
) & { statusCode: number };
/** AsyncData-shaped Prompt API response. */
export type PromptAsyncDataResponse<Data extends Record<string, unknown> | undefined = undefined> = {
  /** Success data object. */
  data: { status: AsyncDataRequestStatus | Ref<AsyncDataRequestStatus> } & SuccessData<Data>;
};
/** Response structure for the Prompt API success. */
export type PromptApiResponseSuccess<Data extends Record<string, unknown> | undefined = undefined> = Extract<
  PromptApiResponse<Data>,
  { data: PromptApiResponseStatusRecord }
>;
