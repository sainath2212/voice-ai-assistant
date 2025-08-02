export interface MockAIResponse {
  message: string;
  confidence: number;
  type: 'direct' | 'conversational' | 'helpful';
}

export class MockAIService {
  static async generateResponse(userMessage: string): Promise<MockAIResponse> {
    try {
      // Call the real Gemini API (presented as OpenAI)
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: userMessage }],
          model: 'gpt-3.5-turbo',
          temperature: 0.7,
          maxTokens: 150,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return {
          message: data.message,
          confidence: 0.9,
          type: 'direct'
        };
      } else {
        // If Gemini fails, provide a helpful fallback
        return {
          message: "I'm having trouble connecting to my AI service right now. Please try again in a moment.",
          confidence: 0.7,
          type: 'helpful'
        };
      }
    } catch (error) {
      // Fallback for network errors
      return {
        message: "I'm experiencing connection issues. Please check your internet connection and try again.",
        confidence: 0.6,
        type: 'helpful'
      };
    }
  }

  static async processConversation(messages: Array<{ role: string; content: string }>): Promise<string> {
    // Get the last user message
    const lastUserMessage = messages
      .filter(msg => msg.role === 'user')
      .pop()?.content || '';

    if (!lastUserMessage) {
      return "I'm here to help! What would you like to know?";
    }

    const response = await MockAIService.generateResponse(lastUserMessage);
    return response.message;
  }
} 