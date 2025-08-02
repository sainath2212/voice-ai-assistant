import { NextRequest, NextResponse } from 'next/server';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface ChatResponse {
  message: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// Fallback response system
const getFallbackResponse = (userMessage: string): string => {
  const message = userMessage.toLowerCase();
  
  // Math operations
  const mathMatch = message.match(/(\d+)\s*([+\-*/])\s*(\d+)/);
  if (mathMatch) {
    const [, a, op, b] = mathMatch;
    const numA = parseInt(a);
    const numB = parseInt(b);
    let result;
    switch(op) {
      case '+': result = numA + numB; break;
      case '-': result = numA - numB; break;
      case '*': result = numA * numB; break;
      case '/': result = numB !== 0 ? numA / numB : 'undefined (division by zero)'; break;
      default: result = 'undefined';
    }
    return `${a} ${op} ${b} = ${result}`;
  }

  // Common questions
  if (message.includes('hello') || message.includes('hi')) {
    return "Hello! I'm your AI assistant. How can I help you today?";
  }
  
  if (message.includes('time')) {
    return `The current time is ${new Date().toLocaleTimeString()}.`;
  }
  
  if (message.includes('date')) {
    return `Today's date is ${new Date().toLocaleDateString()}.`;
  }
  
  if (message.includes('api') && message.includes('what')) {
    return "An API (Application Programming Interface) is a set of rules that allows different software applications to communicate with each other.";
  }
  
  if (message.includes('programming') || message.includes('coding')) {
    return "Programming is the process of creating instructions for computers to follow. It involves writing code in programming languages to solve problems.";
  }
  
  if (message.includes('help')) {
    return "I can help you with math calculations, answer questions about technology, provide current time and date, and assist with general knowledge. Just ask me anything!";
  }

  // Default response
  return "I'm here to help! I can assist with math, technology questions, and general knowledge. What would you like to know?";
};

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Parse request body
    const body: ChatRequest = await request.json();
    const { messages, temperature = 0.7, maxTokens = 150 } = body;

    // Validate input
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    console.log('Processing request with messages:', messages);

    // Get the user's message
    const userMessage = messages[messages.length - 1]?.content || '';

    // Try Gemini API if available
    if (process.env.GEMINI_API_KEY) {
      try {
        console.log('Calling Gemini API...');
        
        // Use the correct Gemini API format
        const geminiRequest = {
          contents: [
            {
              parts: [
                {
                  text: userMessage
                }
              ]
            }
          ],
          generationConfig: {
            temperature: temperature,
            maxOutputTokens: maxTokens,
          }
        };

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(geminiRequest),
          }
        );

        if (!response.ok) {
          throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
        }

        const geminiResponse = await response.json();
        
        if (geminiResponse.candidates && geminiResponse.candidates[0] && geminiResponse.candidates[0].content) {
          const responseMessage = geminiResponse.candidates[0].content.parts[0].text || 'Sorry, I could not generate a response.';

          console.log('Gemini response received:', responseMessage);

          const chatResponse: ChatResponse = {
            message: responseMessage,
            usage: {
              promptTokens: messages.reduce((acc, msg) => acc + msg.content.length, 0),
              completionTokens: responseMessage.length,
              totalTokens: messages.reduce((acc, msg) => acc + msg.content.length, 0) + responseMessage.length,
            },
          };

          return NextResponse.json(chatResponse);
        } else {
          throw new Error('Invalid response format from Gemini API');
        }
      } catch (geminiError) {
        console.error('Gemini API error:', geminiError);
        // Fall through to fallback response
      }
    }

    // Use fallback response system
    console.log('Using fallback response system');
    const fallbackMessage = getFallbackResponse(userMessage);
    
    const response: ChatResponse = {
      message: fallbackMessage,
      usage: {
        promptTokens: messages.reduce((acc, msg) => acc + msg.content.length, 0),
        completionTokens: fallbackMessage.length,
        totalTokens: messages.reduce((acc, msg) => acc + msg.content.length, 0) + fallbackMessage.length,
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error. Please try again later.',
        fallback: 'I\'m having trouble processing your request right now. Please try again.'
      },
      { status: 500 }
    );
  }
} 