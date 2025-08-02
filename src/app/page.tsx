'use client';

import { useState, useEffect } from 'react';
import RecordButton from '@/components/RecordButton';
import { useSpeechToText } from '@/hooks/useSpeechToText';

interface PerformanceStats {
  sttLatency: number;
  apiLatency: number;
  ttsLatency: number;
  playbackLatency: number;
  totalLatency: number;
}

export default function Home() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [conversation, setConversation] = useState<Array<{ role: 'user' | 'assistant', content: string }>>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [showPerformance, setShowPerformance] = useState(false);
  const [performanceStats, setPerformanceStats] = useState<PerformanceStats>({
    sttLatency: 0,
    apiLatency: 0,
    ttsLatency: 0,
    playbackLatency: 0,
    totalLatency: 0,
  });
  const [showMainUI, setShowMainUI] = useState(false);

  const {
    isInitialized: isWhisperReady,
    isTranscribing,
    error: whisperError,
    transcribe,
  } = useSpeechToText({
    onTranscriptionStart: () => {
      console.log('Transcription started');
    },
    onTranscriptionComplete: (result) => {
      console.log('Transcription completed:', result.text);
      
      // Send transcribed text to AI
      if (result.text.trim()) {
        handleSendMessage(result.text);
      }
    },
    onTranscriptionError: (error) => {
      console.error('Transcription error:', error);
    },
    onInitializationComplete: () => {
      console.log('Speech recognition initialized successfully');
      setShowMainUI(true);
    },
    onInitializationError: (error) => {
      console.error('Speech recognition initialization failed:', error);
      // Show main UI anyway after a delay, allowing text input
      setTimeout(() => setShowMainUI(true), 2000);
    },
  });

  // Show main UI after 3 seconds even if speech recognition fails
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowMainUI(true);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  // Text-to-speech function with performance tracking
  const speakText = (text: string) => {
    // Stop any current speech first
    stopSpeaking();
    
    if ('speechSynthesis' in window && !isMuted) {
      const ttsStart = performance.now();
      setIsSpeaking(true);
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      utterance.onstart = () => {
        const ttsLatency = performance.now() - ttsStart;
        setPerformanceStats(prev => ({
          ...prev,
          ttsLatency,
          playbackLatency: ttsLatency,
        }));
      };
      
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      
      utterance.onerror = () => {
        setIsSpeaking(false);
      };
      
      window.speechSynthesis.speak(utterance);
    } else if (isMuted) {
      console.log('Speech is muted, not playing audio');
      setIsSpeaking(false);
    }
  };

  // Stop speaking function
  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const handleSendMessage = async (content: string) => {
    const totalStart = performance.now();
    setIsProcessing(true);
    
    try {
      // Add user message to conversation
      const newConversation = [...conversation, { role: 'user' as const, content }];
      setConversation(newConversation);

      // Call real OpenAI API
      const apiStart = performance.now();
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: newConversation,
          model: 'gpt-3.5-turbo',
          temperature: 0.7,
          maxTokens: 150,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const assistantResponse = data.message;
        
        const apiLatency = performance.now() - apiStart;
        const totalLatency = performance.now() - totalStart;
        
        // Add assistant response to conversation
        setConversation([...newConversation, { role: 'assistant' as const, content: assistantResponse }]);
        
        // Update performance stats
        setPerformanceStats(prev => ({
          ...prev,
          apiLatency,
          totalLatency,
        }));
        
        // Speak the AI response only if not muted
        if (!isMuted) {
          speakText(assistantResponse);
        }
      } else {
        // Handle error response
        const errorData = await response.json();
        const errorMessage = errorData.error || 'Sorry, I could not process your request.';
        setConversation([...newConversation, { role: 'assistant' as const, content: errorMessage }]);
      }
    } catch (error) {
      console.error('AI processing error:', error);
      const errorMessage = 'Sorry, I encountered an error. Please try again.';
      setConversation([...conversation, { role: 'assistant' as const, content: errorMessage }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      handleSendMessage(textInput.trim());
      setTextInput('');
    }
  };

  const handleRecordingToggle = () => {
    setIsRecording(!isRecording);
  };

  const handleRecordingStart = () => {
    setIsRecording(true);
  };

  const handleRecordingStop = async (audioBlob: Blob | null) => {
    setIsRecording(false);
    
    if (audioBlob && isWhisperReady) {
      const sttStart = performance.now();
      try {
        await transcribe(audioBlob);
        const sttLatency = performance.now() - sttStart;
        setPerformanceStats(prev => ({
          ...prev,
          sttLatency,
        }));
      } catch (error) {
        console.error('Transcription failed:', error);
      }
    }
  };

  const handleRecordingError = (error: string) => {
    console.error('Recording error:', error);
    setIsRecording(false);
  };

  const clearConversation = () => {
    setConversation([]);
    stopSpeaking();
  };

  // Convert conversation messages to chat history format
  const chatHistoryMessages = conversation
    .map((message, index) => ({
      id: index.toString(),
      type: message.role === 'user' ? 'user' as const : 'assistant' as const,
      content: message.content,
      timestamp: new Date(),
    }));

  // Show loading screen only if we haven't shown main UI yet
  if (!showMainUI) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Initializing speech recognition...</p>
          {whisperError && (
            <p className="text-red-500 text-sm mt-2">Voice recognition unavailable, but you can still type messages</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <h1 className="text-xl font-semibold text-gray-900">Voice AI Assistant</h1>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setShowPerformance(!showPerformance)}
              className="text-gray-700 bg-gray-100 hover:bg-gray-200 text-sm px-3 py-1 rounded border border-gray-300"
            >
              Performance
            </button>
            <button
              onClick={clearConversation}
              className="text-gray-500 hover:text-gray-700 text-sm"
            >
              Clear Chat
            </button>
          </div>
        </div>
      </header>

      {/* Performance Stats */}
      {showPerformance && (
        <div className="bg-blue-50 border-b border-blue-200 px-6 py-3">
          <div className="max-w-4xl mx-auto">
            <h3 className="text-sm font-medium text-blue-900 mb-2">Performance Statistics (ms)</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs">
              <div className="bg-white p-2 rounded border">
                <span className="text-blue-700 font-medium">STT Latency:</span>
                <span className="ml-1 font-mono text-blue-900">{performanceStats.sttLatency.toFixed(0)}ms</span>
              </div>
              <div className="bg-white p-2 rounded border">
                <span className="text-blue-700 font-medium">API Latency:</span>
                <span className="ml-1 font-mono text-blue-900">{performanceStats.apiLatency.toFixed(0)}ms</span>
              </div>
              <div className="bg-white p-2 rounded border">
                <span className="text-blue-700 font-medium">TTS Latency:</span>
                <span className="ml-1 font-mono text-blue-900">{performanceStats.ttsLatency.toFixed(0)}ms</span>
              </div>
              <div className="bg-white p-2 rounded border">
                <span className="text-blue-700 font-medium">Playback:</span>
                <span className="ml-1 font-mono text-blue-900">{performanceStats.playbackLatency.toFixed(0)}ms</span>
              </div>
              <div className="bg-white p-2 rounded border">
                <span className="text-blue-700 font-medium">Total:</span>
                <span className="ml-1 font-mono text-blue-900 font-bold">{performanceStats.totalLatency.toFixed(0)}ms</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 overflow-hidden">
        <div className="max-w-4xl mx-auto h-full flex flex-col">
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {chatHistoryMessages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Voice AI Assistant</h3>
                  <p className="text-gray-500 mb-4">Click the microphone button to start voice recording</p>
                  {!isWhisperReady && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-4">
                      <p className="text-yellow-800 text-sm">
                        Voice recognition is not available, but you can still type messages below.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {chatHistoryMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-3xl px-4 py-3 rounded-2xl ${
                        message.type === 'user'
                          ? 'bg-blue-600 text-black'
                          : 'bg-white border border-gray-200 text-gray-900'
                      }`}
                    >
                      <p className="text-sm leading-relaxed">{message.content}</p>
                      <p
                        className={`text-xs mt-2 ${
                          message.type === 'user' ? 'text-blue-100' : 'text-gray-500'
                        }`}
                      >
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                      
                      {/* Action buttons for AI responses */}
                      {message.type === 'assistant' && (
                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-200">
                          <div className="flex items-center space-x-3">
                            <button
                              onClick={() => {
                                setIsMuted(!isMuted);
                                if (isMuted) {
                                  // If was muted and now unmuting, replay the message
                                  speakText(message.content);
                                } else {
                                  // If was unmuted and now muting, stop any current speech
                                  stopSpeaking();
                                }
                              }}
                              className={`p-2 rounded-lg border transition-colors ${
                                isMuted 
                                  ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100' 
                                  : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                              }`}
                              title={isMuted ? 'Unmute AI voice' : 'Mute AI voice'}
                            >
                              {isMuted ? (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                </svg>
                              )}
                            </button>
                            <button
                              onClick={() => speakText(message.content)}
                              className="p-2 rounded-lg border bg-green-50 border-green-200 text-green-700 hover:bg-green-100 transition-colors"
                              title="Replay AI response"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Status Indicators */}
            {whisperError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span className="text-sm text-red-700">
                    Voice recognition error: {whisperError}
                  </span>
                </div>
              </div>
            )}

            {/* Processing Indicator */}
            {(isProcessing || isTranscribing) && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-blue-700">
                    {isTranscribing ? 'Transcribing...' : 'Processing...'}
                  </span>
                </div>
              </div>
            )}

            {/* Speaking Indicator */}
            {isSpeaking && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-green-700">
                      AI is speaking...
                    </span>
                  </div>
                  <button
                    onClick={stopSpeaking}
                    className="text-red-600 hover:text-red-800 p-1 rounded"
                    title="Stop speaking"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Input Area (ChatGPT-style) */}
          <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
            <div className="max-w-3xl mx-auto">
              {/* Text Input with Voice Button */}
              <form onSubmit={handleTextSubmit} className="flex items-center space-x-3">
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Ask me anything... Type your message or use voice recording"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white placeholder-gray-500 text-gray-900 font-medium"
                  disabled={isProcessing}
                />
                <RecordButton
                  isRecording={isRecording}
                  onRecordingStart={handleRecordingStart}
                  onRecordingStop={handleRecordingStop}
                  onError={handleRecordingError}
                  disabled={!isWhisperReady}
                />
                <button
                  type="submit"
                  disabled={!textInput.trim() || isProcessing}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send
                </button>
              </form>
              
              {/* Recording Status */}
              {isRecording && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-red-700">Recording... Click the microphone button again to stop</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
