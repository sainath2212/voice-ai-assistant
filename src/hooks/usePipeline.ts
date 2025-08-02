import { useState, useCallback, useEffect } from 'react';
import { pipelineManager, PipelineState, PipelineMetrics } from '@/utils/pipeline-manager';

export interface UsePipelineOptions {
  onStateChange?: (state: PipelineState) => void;
  onMetricsUpdate?: (metrics: PipelineMetrics) => void;
  onError?: (error: string) => void;
  onComplete?: (response: string) => void;
}

export interface UsePipelineReturn {
  state: PipelineState;
  metrics: PipelineMetrics;
  startPipeline: (audioBlob: Blob) => Promise<string>;
  resetPipeline: () => void;
  isProcessing: boolean;
  error: string | null;
}

export function usePipeline(options: UsePipelineOptions = {}): UsePipelineReturn {
  const [state, setState] = useState<PipelineState>({
    isRecording: false,
    isTranscribing: false,
    isAIProcessing: false,
    isTTSProcessing: false,
    isPlaying: false,
    currentStep: 'idle',
    error: null,
    progress: 0,
  });

  const [metrics, setMetrics] = useState<PipelineMetrics>({
    recordingDuration: 0,
    transcriptionTime: 0,
    aiResponseTime: 0,
    ttsSynthesisTime: 0,
    totalPipelineTime: 0,
    audioQuality: 0,
    transcriptionAccuracy: 0,
  });

  const [error, setError] = useState<string | null>(null);

  // Initialize pipeline manager with callbacks
  useEffect(() => {
    pipelineManager.reset();
    
    // Set up pipeline manager callbacks
    pipelineManager['options'].onStateChange = (newState: PipelineState) => {
      setState(newState);
      options.onStateChange?.(newState);
    };

    pipelineManager['options'].onMetricsUpdate = (newMetrics: PipelineMetrics) => {
      setMetrics(newMetrics);
      options.onMetricsUpdate?.(newMetrics);
    };

    pipelineManager['options'].onError = (errorMessage: string) => {
      setError(errorMessage);
      options.onError?.(errorMessage);
    };

    return () => {
      // Cleanup
      pipelineManager.reset();
    };
  }, [options.onStateChange, options.onMetricsUpdate, options.onError]);

  const startPipeline = useCallback(async (audioBlob: Blob): Promise<string> => {
    try {
      setError(null);
      const response = await pipelineManager.startPipeline(audioBlob);
      options.onComplete?.(response);
      return response;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Pipeline failed';
      setError(errorMessage);
      options.onError?.(errorMessage);
      throw err;
    }
  }, [options.onComplete, options.onError]);

  const resetPipeline = useCallback(() => {
    pipelineManager.reset();
    setError(null);
  }, []);

  const isProcessing = state.currentStep !== 'idle';

  return {
    state,
    metrics,
    startPipeline,
    resetPipeline,
    isProcessing,
    error,
  };
} 