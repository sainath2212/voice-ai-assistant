import { useState, useRef, useCallback, useEffect } from 'react';
import { AudioRecorder, RecordingState } from '@/utils/audio-recorder';

export interface UseAudioRecorderOptions {
  sampleRate?: number;
  channels?: number;
  bitDepth?: number;
  onRecordingStart?: () => void;
  onRecordingStop?: (audioBlob: Blob | null) => void;
  onError?: (error: string) => void;
}

export interface UseAudioRecorderReturn {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioBlob: Blob | null;
  error: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<Blob | null>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  clearRecording: () => void;
  requestPermission: () => Promise<boolean>;
}

export function useAudioRecorder(options: UseAudioRecorderOptions = {}): UseAudioRecorderReturn {
  const [state, setState] = useState<RecordingState>({
    isRecording: false,
    duration: 0,
    audioBlob: null,
    error: null,
  });

  const audioRecorderRef = useRef<AudioRecorder | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize audio recorder
  useEffect(() => {
    audioRecorderRef.current = new AudioRecorder({
      sampleRate: options.sampleRate,
      channels: options.channels,
      bitDepth: options.bitDepth,
    });

    return () => {
      if (audioRecorderRef.current) {
        audioRecorderRef.current.release();
      }
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [options.sampleRate, options.channels, options.bitDepth]);

  const updateDuration = useCallback(() => {
    if (audioRecorderRef.current && state.isRecording) {
      const duration = audioRecorderRef.current.getRecordingDuration();
      setState(prev => ({ ...prev, duration }));
    }
  }, [state.isRecording]);

  const startDurationTimer = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
    }
    durationIntervalRef.current = setInterval(updateDuration, 100);
  }, [updateDuration]);

  const stopDurationTimer = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!audioRecorderRef.current) return false;

    try {
      const hasPermission = await audioRecorderRef.current.requestPermission();
      if (!hasPermission) {
        setState(prev => ({ ...prev, error: 'Microphone permission denied' }));
        options.onError?.('Microphone permission denied');
      }
      return hasPermission;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to request microphone permission';
      setState(prev => ({ ...prev, error: errorMessage }));
      options.onError?.(errorMessage);
      return false;
    }
  }, [options.onError]);

  const startRecording = useCallback(async (): Promise<void> => {
    if (!audioRecorderRef.current) return;

    try {
      setState(prev => ({ ...prev, error: null }));
      
      const success = await audioRecorderRef.current.startRecording();
      if (success) {
        setState(prev => ({ ...prev, isRecording: true, duration: 0 }));
        startDurationTimer();
        options.onRecordingStart?.();
      } else {
        setState(prev => ({ ...prev, error: 'Failed to start recording' }));
        options.onError?.('Failed to start recording');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start recording';
      setState(prev => ({ ...prev, error: errorMessage }));
      options.onError?.(errorMessage);
    }
  }, [options.onRecordingStart, options.onError, startDurationTimer]);

  const stopRecording = useCallback(async (): Promise<Blob | null> => {
    if (!audioRecorderRef.current) return null;

    try {
      stopDurationTimer();
      const audioBlob = await audioRecorderRef.current.stopRecording();
      
      setState(prev => ({ 
        ...prev, 
        isRecording: false, 
        audioBlob,
        duration: audioRecorderRef.current?.getRecordingDuration() || 0
      }));

      options.onRecordingStop?.(audioBlob);
      return audioBlob;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to stop recording';
      setState(prev => ({ ...prev, error: errorMessage, isRecording: false }));
      options.onError?.(errorMessage);
      return null;
    }
  }, [options.onRecordingStop, options.onError, stopDurationTimer]);

  const pauseRecording = useCallback(() => {
    if (audioRecorderRef.current) {
      audioRecorderRef.current.pauseRecording();
      stopDurationTimer();
    }
  }, [stopDurationTimer]);

  const resumeRecording = useCallback(() => {
    if (audioRecorderRef.current) {
      audioRecorderRef.current.resumeRecording();
      startDurationTimer();
    }
  }, [startDurationTimer]);

  const clearRecording = useCallback(() => {
    setState({
      isRecording: false,
      duration: 0,
      audioBlob: null,
      error: null,
    });
  }, []);

  return {
    isRecording: state.isRecording,
    isPaused: audioRecorderRef.current?.isPaused() || false,
    duration: state.duration,
    audioBlob: state.audioBlob,
    error: state.error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearRecording,
    requestPermission,
  };
} 