import type {
  AssistantOutput,
  ComarkTree,
  DatabaseInitialSchema,
  DeepLimited,
  HastNodes,
  MinimarkTreeNode,
} from '@vuehouse/dl/types';

/** Chat history meta. */
export type Meta = Pick<
  Exclude<AssistantOutput<MinimarkTreeNode | null>[number]['meta'], undefined>,
  'paths' | 'topicShift' | 'confidence' | 'contextDump' | 'digest'
>;
/** Chat history entity. */
export type ChatHistoryEntity = {
  title: string;
  /**
   * Serialized chat messages.
   *
   * @type {string as serialized ChatMessage[]}
   */
  messages: string;
  /**
   * Serialized chat session.
   *
   * @type {string as serialized AssistantSession}
   * @default undefined
   */
  session?: string;
  /**
   * Number of user turns.
   *
   * @type {number}
   * @default 0
   */
  userTurns: number;
};
/** Extracted Chat Message. */
export type ChatMessageEntity = {
  id: string;
  /** Message role. */
  role: 'user' | 'assistant';
  /**
   * Sets if the assistant message should be streamed.
   *
   * @default false
   * */
  streaming?: boolean;
  /** Assistant message meta. */
  meta?: Meta;
  /** Detects if the user turn/shifted to a new topic in the session. */
  topicShift?: boolean;
  /** Assistant message parts. */
  parts: (
    | {
        type: 'text';
        text: string;
      }
    | {
        type: 'hast';
        hast: DeepLimited<HastNodes | MinimarkTreeNode | ComarkTree['nodes']>;
      }
  )[];
};
/** Extracted Chat Message text (user prompt). */
export type ChatMessageText = Extract<ChatMessageEntity['parts'][number], { type: 'text' }>;
/** Chat context usage. */
export type ChatContextUsage = {
  /** Maximum number of follow-up questions. */
  max: number;
  current: number;
};
/** Chat request status. */
export type ChatStatus = 'submitted' | 'ready' | 'loading';
/** Reset chat configuration. */
export type ChatResetConfig = Partial<{
  /** Sets chat status. */
  status: ChatStatus;
  /** Resets current prompt. */
  resetStoredPrompt: boolean;
  /** Resets current chat. */
  resetCurrentChat: boolean;
  /** Closes chat history. */
  closeChatHistory: boolean;
}>;
/** Chat error. */
export type ChatCallout = {
  /** Callout type. */
  type: 'error' | 'info' | 'warning' | 'success';
  /** Callout scope. */
  scope:
    | 'apiError'
    | 'historyLoadingError'
    | 'historyLimit'
    | 'historyMatch'
    | 'similarPrompt'
    | 'topicShift'
    | 'lowConfidenceGuidance';
  /** Error title. */
  title: string;
  /** Error message. */
  message: string;
  /** Optional tip list shown under the message (e.g. prompt-writing guidance). */
  tips?: string[];
  /** Error actions. */
  actions: ({ label: string; action: () => void } | undefined)[] | [];
};
/** Local database schema. */
export type LocalDBSchema = {
  /** Chat history entity. */
  chat: DatabaseInitialSchema<ChatHistoryEntity>;
};
/** Stored history row. */
export type ChatHistoryRow = LocalDBSchema['chat'];
