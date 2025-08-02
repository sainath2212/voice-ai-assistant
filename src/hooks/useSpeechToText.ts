import { useState, useCallback, useEffect } from 'react';
import { whisperClient, WhisperResult } from '@/utils/whisper-client';
import { getSimpleSpeechClient, SimpleSpeechResult } from '@/utils/simple-speech';

export interface UseSpeechToTextOptions {
  onTranscriptionStart?: () => void;
  onTranscriptionComplete?: (result: WhisperResult | SimpleSpeechResult) => void;
  onTranscriptionError?: (error: string) => void;
  onInitializationComplete?: () => void;
  onInitializationError?: (error: string) => void;
}

export interface UseSpeechToTextReturn {
  isInitialized: boolean;
  isTranscribing: boolean;
  transcript: string;
  error: string | null;
  initialize: () => Promise<void>;
  transcribe: (audioBlob: Blob) => Promise<WhisperResult | SimpleSpeechResult | null>;
  clearTranscript: () => void;
}

export function useSpeechToText(options: UseSpeechToTextOptions = {}): UseSpeechToTextReturn {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const initialize = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      
      // Try simple speech first (more reliable)
      const simpleSpeechClient = getSimpleSpeechClient();
      if (simpleSpeechClient.isAvailable()) {
        console.log('Simple speech recognition available');
        setIsInitialized(true);
        options.onInitializationComplete?.();
        return;
      }
      
      // Try to initialize Whisper as fallback
      try {
        console.log('Trying Whisper initialization...');
        await whisperClient.initialize();
        setIsInitialized(true);
        options.onInitializationComplete?.();
      } catch (whisperError) {
        console.log('Whisper initialization failed:', whisperError);
        throw new Error('No speech recognition available');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Initialization failed';
      console.error('Speech recognition initialization failed:', errorMessage);
      setError(errorMessage);
      options.onInitializationError?.(errorMessage);
    }
  }, [options.onInitializationComplete, options.onInitializationError]);

  const transcribe = useCallback(async (audioBlob: Blob): Promise<WhisperResult | SimpleSpeechResult | null> => {
    if (!isInitialized) {
      const errorMessage = 'Speech recognition not initialized';
      setError(errorMessage);
      options.onTranscriptionError?.(errorMessage);
      return null;
    }

    try {
      setError(null);
      setIsTranscribing(true);
      options.onTranscriptionStart?.();

      // Try simple speech first (more reliable)
      const simpleSpeechClient = getSimpleSpeechClient();
      if (simpleSpeechClient.isAvailable()) {
        try {
          console.log('Using simple speech for transcription');
          const simpleResult = await simpleSpeechClient.transcribeBlob(audioBlob);
          setTranscript(simpleResult.text);
          options.onTranscriptionComplete?.(simpleResult);
          return simpleResult;
        } catch (simpleError) {
          console.log('Simple speech transcription failed:', simpleError);
          // Fall through to Whisper
        }
      }
      
      // Try Whisper as fallback
      try {
        console.log('Using Whisper for transcription');
        const result = await whisperClient.transcribeBlob(audioBlob);
        setTranscript(result.text);
        options.onTranscriptionComplete?.(result);
        return result;
      } catch (whisperError) {
        console.log('Whisper transcription failed:', whisperError);
        throw new Error('All speech recognition methods failed');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Transcription failed';
      setError(errorMessage);
      options.onTranscriptionError?.(errorMessage);
      return null;
    } finally {
      setIsTranscribing(false);
    }
  }, [isInitialized, options.onTranscriptionStart, options.onTranscriptionComplete, options.onTranscriptionError]);

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setError(null);
  }, []);

  // Auto-initialize on mount
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      whisperClient.destroy();
      const simpleSpeechClient = getSimpleSpeechClient();
      simpleSpeechClient.destroy();
    };
  }, []);

  return {
    isInitialized,
    isTranscribing,
    transcript,
    error,
    initialize,
    transcribe,
    clearTranscript,
  };
} 