import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const hasApiKey = !!process.env.OPENAI_API_KEY;
    const apiKeyLength = process.env.OPENAI_API_KEY?.length || 0;
    
    return NextResponse.json({
      hasApiKey,
      apiKeyLength,
      envVars: Object.keys(process.env).filter(key => key.includes('OPENAI')),
      message: 'Test API route working'
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Unknown error',
      hasApiKey: !!process.env.OPENAI_API_KEY
    });
  }
} 