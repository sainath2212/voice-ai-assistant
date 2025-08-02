import { useState, useCallback } from 'react';
import { conversationManager, ConversationMessage } from '@/utils/conversation-manager';

export interface UseOpenAIOptions {
  onResponseStart?: () => void;
  onResponseComplete?: (response: string) => void;
  onResponseError?: (error: string) => void;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface UseOpenAIReturn {
  isProcessing: boolean;
  error: string | null;
  messages: ConversationMessage[];
  sendMessage: (content: string) => Promise<string | null>;
  clearConversation: () => void;
  retryLastMessage: () => Promise<string | null>;
}

export function useOpenAI(options: UseOpenAIOptions = {}): UseOpenAIReturn {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);

  const sendMessage = useCallback(async (content: string): Promise<string | null> => {
    try {
      setError(null);
      setIsProcessing(true);
      options.onResponseStart?.();

      // Add user message to conversation
      conversationManager.addUserMessage(content);
      
      // Get conversation history for API
      const apiMessages = conversationManager.getMessagesForAPI();
      
      // Try free AI service first
      let response = await fetch('/api/chat-free', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: apiMessages,
        }),
      });

      // If free AI fails, try OpenAI as backup
      if (!response.ok) {
        console.log('Free AI failed, trying OpenAI as backup');
        response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: apiMessages,
            model: options.model || 'gpt-3.5-turbo',
            temperature: options.temperature || 0.7,
            maxTokens: options.maxTokens || 150,
          }),
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const assistantResponse = data.message;

      // Add assistant response to conversation
      conversationManager.addAssistantMessage(assistantResponse);
      
      // Update local state
      setMessages(conversationManager.getMessages());
      
      options.onResponseComplete?.(assistantResponse);
      return assistantResponse;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMessage);
      options.onResponseError?.(errorMessage);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [options.onResponseStart, options.onResponseComplete, options.onResponseError, options.model, options.temperature, options.maxTokens]);

  const retryLastMessage = useCallback(async (): Promise<string | null> => {
    const lastUserMessage = messages
      .filter(msg => msg.role === 'user')
      .pop();
    
    if (lastUserMessage) {
      return sendMessage(lastUserMessage.content);
    }
    
    return null;
  }, [messages, sendMessage]);

  const clearConversation = useCallback(() => {
    conversationManager.clear();
    setMessages([]);
    setError(null);
  }, []);

  return {
    isProcessing,
    error,
    messages,
    sendMessage,
    clearConversation,
    retryLastMessage,
  };
} 