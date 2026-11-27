/** Chat UI copy, grouped by surface so each component owns its labels. */
export const chatLabels = {
  shell: {
    title: '✨ Ask for anything',
    loadingAssistant: 'Loading AI Assistant',
    closeAssistant: 'Close Assistant',
    openAssistant: 'Chat with AI Assistant',
    emptyChatPlaceholder:
      'AI Assistant can help you find anything about the project. Just ask your question, and if the answer is not satisfying, try to clarify or be more specific.',
  },
  history: {
    chatHistory: 'Chat history',
    creationDate: 'Created at:',
    hideHistory: 'Hide chat history',
    showHistory: 'Show chat history',
    historyDeleteConfirmation: 'Do you want to delete the chat:',
    emptyHistory: 'No saved chats yet',
    fullContextTooltip: `Chat's context is full`,
    historyLimit: (limit: number, current: number) => `Store up to ${limit} chats - ${limit - current} remaining.`,
  },
  prompt: {
    placeholder: 'Let the AI Assistant answer anything',
    startNewChatTooltip: 'Start a new chat',
    similarPromptTooltip: 'Looks like this question is similar to a previous one.',
    submitPromptTooltip: 'Submit your question',
    maxContextTooltip: (max: number) =>
      `You can ask up to ${max} follow-up questions per session. Clarifying your question helps the assistant retrieve better context.`,
  },
  message: {
    sourcePathsTitle: 'You may also want to check:',
  },
  callout: {
    topicShiftTitle: 'New topic',
    lowConfidenceTitle: 'That question is hard to match',
  },
  loading: {
    loadingFromHistory: 'Loading chat from the history...',
    startingNew: 'Starting a new chat...',
    waiting: [
      'Thinking...',
      'Working on it...',
      'Preparing your answer...',
      'Gathering information...',
      'Analyzing the question...',
    ],
  },
} as const;
