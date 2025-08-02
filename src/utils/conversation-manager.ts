export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface ConversationState {
  messages: ConversationMessage[];
  isProcessing: boolean;
  error: string | null;
}

interface ImportedMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

export class ConversationManager {
  private messages: ConversationMessage[] = [];
  private maxHistoryLength = 20; // Keep last 20 messages for context

  addMessage(role: 'user' | 'assistant' | 'system', content: string): string {
    const message: ConversationMessage = {
      id: Date.now().toString(),
      role,
      content,
      timestamp: new Date(),
    };

    this.messages.push(message);
    this.trimHistory();
    return message.id;
  }

  addUserMessage(content: string): string {
    return this.addMessage('user', content);
  }

  addAssistantMessage(content: string): string {
    return this.addMessage('assistant', content);
  }

  addSystemMessage(content: string): string {
    return this.addMessage('system', content);
  }

  getMessages(): ConversationMessage[] {
    return [...this.messages];
  }

  getMessagesForAPI(): Array<{ role: 'user' | 'assistant' | 'system'; content: string }> {
    return this.messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }));
  }

  getRecentMessages(count: number = 10): ConversationMessage[] {
    return this.messages.slice(-count);
  }

  clear(): void {
    this.messages = [];
  }

  removeMessage(id: string): boolean {
    const index = this.messages.findIndex(msg => msg.id === id);
    if (index !== -1) {
      this.messages.splice(index, 1);
      return true;
    }
    return false;
  }

  updateMessage(id: string, content: string): boolean {
    const message = this.messages.find(msg => msg.id === id);
    if (message) {
      message.content = content;
      return true;
    }
    return false;
  }

  getConversationSummary(): {
    totalMessages: number;
    userMessages: number;
    assistantMessages: number;
    systemMessages: number;
    lastMessageTime: Date | null;
  } {
    const userMessages = this.messages.filter(msg => msg.role === 'user').length;
    const assistantMessages = this.messages.filter(msg => msg.role === 'assistant').length;
    const systemMessages = this.messages.filter(msg => msg.role === 'system').length;
    const lastMessageTime = this.messages.length > 0 ? this.messages[this.messages.length - 1].timestamp : null;

    return {
      totalMessages: this.messages.length,
      userMessages,
      assistantMessages,
      systemMessages,
      lastMessageTime,
    };
  }

  private trimHistory(): void {
    if (this.messages.length > this.maxHistoryLength) {
      // Keep system messages and recent messages
      const systemMessages = this.messages.filter(msg => msg.role === 'system');
      const nonSystemMessages = this.messages.filter(msg => msg.role !== 'system');
      
      // Keep the most recent non-system messages
      const recentNonSystemMessages = nonSystemMessages.slice(-(this.maxHistoryLength - systemMessages.length));
      
      this.messages = [...systemMessages, ...recentNonSystemMessages];
    }
  }

  exportConversation(): string {
    return JSON.stringify({
      messages: this.messages,
      summary: this.getConversationSummary(),
      exportTime: new Date().toISOString(),
    }, null, 2);
  }

  importConversation(conversationData: string): boolean {
    try {
      const data = JSON.parse(conversationData);
      if (data.messages && Array.isArray(data.messages)) {
        this.messages = data.messages.map((msg: ImportedMessage) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to import conversation:', error);
      return false;
    }
  }
}

// Create a singleton instance
export const conversationManager = new ConversationManager(); 