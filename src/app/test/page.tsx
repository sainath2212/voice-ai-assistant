'use client';

import { useState } from 'react';
import { useSpeechToText } from '@/hooks/useSpeechToText';

export default function TestPage() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const { isInitialized, isTranscribing, transcribe, error } = useSpeechToText({
    onTranscriptionComplete: async (result) => {
      setTranscript(result.text);
      await processWithAI(result.text);
    },
    onTranscriptionError: (error) => {
      console.error('Transcription error:', error);
      setTranscript('');
    },
  });

  const processWithAI = async (text: string) => {
    setIsProcessing(true);
    try {
      const response = await fetch('/api/chat-free', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: text }],
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setAiResponse(data.message);
      } else {
        setAiResponse('Sorry, I could not process your request.');
      }
    } catch (error) {
      console.error('AI processing error:', error);
      setAiResponse('Sorry, I encountered an error.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStartRecording = async () => {
    setIsRecording(true);
    setTranscript('');
    setAiResponse('');
    
    // Simulate recording (in real app, this would start actual recording)
    setTimeout(() => {
      setIsRecording(false);
      // Simulate transcription
      const testText = "Hello, how are you today?";
      setTranscript(testText);
      processWithAI(testText);
    }, 2000);
  };

  const handleStopRecording = () => {
    setIsRecording(false);
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Initializing speech recognition...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
          Voice AI Test - Free Mode
        </h1>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="text-center mb-6">
            <button
              onClick={isRecording ? handleStopRecording : handleStartRecording}
              disabled={isTranscribing || isProcessing}
              className={`w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-lg transition-all duration-300 ${
                isRecording
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                  : 'bg-blue-500 hover:bg-blue-600'
              } ${(isTranscribing || isProcessing) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isRecording ? '⏹️' : '🎤'}
            </button>
            <p className="mt-4 text-gray-600">
              {isRecording ? 'Recording...' : 'Click to start recording'}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-600">Error: {error}</p>
            </div>
          )}

          {transcript && (
            <div className="mb-4">
              <h3 className="font-semibold text-gray-700 mb-2">You said:</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-800">{transcript}</p>
              </div>
            </div>
          )}

          {isProcessing && (
            <div className="text-center mb-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Processing with AI...</p>
            </div>
          )}

          {aiResponse && (
            <div className="mb-4">
              <h3 className="font-semibold text-gray-700 mb-2">AI Response:</h3>
              <div className="bg-blue-50 rounded-lg p-4">
                <p className="text-gray-800">{aiResponse}</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-semibold text-green-800 mb-2">✅ Free Mode Active</h3>
          <p className="text-green-700 text-sm">
            This app is now using the free AI service. No API costs, no quota limits!
          </p>
        </div>
      </div>
    </div>
  );
} 