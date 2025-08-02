import { NextRequest, NextResponse } from 'next/server';
import { MockAIService } from '@/utils/mock-ai';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
}

export interface ChatResponse {
  message: string;
  source: 'mock-ai';
  confidence?: number;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Parse request body
    const body: ChatRequest = await request.json();
    const { messages } = body;

    // Validate input
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    console.log('Processing request with Mock AI:', messages);

    // Use Mock AI Service
    const response = await MockAIService.processConversation(messages);

    console.log('Mock AI response:', response);

    const chatResponse: ChatResponse = {
      message: response,
      source: 'mock-ai',
      confidence: 0.8
    };

    return NextResponse.json(chatResponse);

  } catch (error) {
    console.error('Mock AI error:', error);
    
    return NextResponse.json(
      { 
        error: 'Mock AI service error. Please try again.',
        fallback: 'I\'m having trouble processing your request right now. Please try again.'
      },
      { status: 500 }
    );
  }
} 