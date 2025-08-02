import { useState, useCallback, useEffect } from 'react';
import { audioPlayer, AudioPlayerState } from '@/utils/audio-player';
import { ttsClient } from '@/utils/tts-client';

export interface UseAudioPlaybackOptions {
  onPlayStart?: () => void;
  onPlayEnd?: () => void;
  onPlayError?: (error: string) => void;
  onTTSStart?: () => void;
  onTTSEnd?: () => void;
  onTTSError?: (error: string) => void;
}

export interface UseAudioPlaybackReturn {
  isPlaying: boolean;
  isPaused: boolean;
  isTTSProcessing: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: number;
  error: string | null;
  playText: (text: string) => Promise<void>;
  playAudioBuffer: (audioBuffer: AudioBuffer) => Promise<void>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setVolume: (volume: number) => void;
  setPlaybackRate: (rate: number) => void;
  seek: (time: number) => void;
}

export function useAudioPlayback(options: UseAudioPlaybackOptions = {}): UseAudioPlaybackReturn {
  const [state, setState] = useState<AudioPlayerState>({
    isPlaying: false,
    isPaused: false,
    currentTime: 0,
    duration: 0,
    volume: 1.0,
    playbackRate: 1.0,
  });
  const [isTTSProcessing, setIsTTSProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize audio player
  useEffect(() => {
    audioPlayer.initialize();
    
    return () => {
      audioPlayer.destroy();
    };
  }, []);

  // Update state from audio player
  useEffect(() => {
    const updateState = () => {
      setState(audioPlayer.getState());
    };

    const interval = setInterval(updateState, 100);
    return () => clearInterval(interval);
  }, []);

  const playText = useCallback(async (text: string): Promise<void> => {
    try {
      setError(null);
      setIsTTSProcessing(true);
      options.onTTSStart?.();

      // Initialize TTS if not ready
      if (!ttsClient.isReady()) {
        await ttsClient.initialize();
      }

      // Synthesize speech
      const result = await ttsClient.synthesize(text);
      
      setIsTTSProcessing(false);
      options.onTTSEnd?.();

      // Play the synthesized audio
      await audioPlayer.playArrayBuffer(result.audioBuffer);
      options.onPlayStart?.();

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to synthesize speech';
      setError(errorMessage);
      setIsTTSProcessing(false);
      options.onTTSError?.(errorMessage);
    }
  }, [options.onTTSStart, options.onTTSEnd, options.onPlayStart, options.onTTSError]);

  const playAudioBuffer = useCallback(async (audioBuffer: AudioBuffer): Promise<void> => {
    try {
      setError(null);
      await audioPlayer.playAudioBuffer(audioBuffer);
      options.onPlayStart?.();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to play audio';
      setError(errorMessage);
      options.onPlayError?.(errorMessage);
    }
  }, [options.onPlayStart, options.onPlayError]);

  const pause = useCallback(() => {
    audioPlayer.pause();
  }, []);

  const resume = useCallback(() => {
    audioPlayer.resume();
  }, []);

  const stop = useCallback(() => {
    audioPlayer.stop();
  }, []);

  const setVolume = useCallback((volume: number) => {
    audioPlayer.setVolume(volume);
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    audioPlayer.setPlaybackRate(rate);
  }, []);

  const seek = useCallback((time: number) => {
    audioPlayer.seek(time);
  }, []);

  return {
    isPlaying: state.isPlaying,
    isPaused: state.isPaused,
    isTTSProcessing,
    currentTime: state.currentTime,
    duration: state.duration,
    volume: state.volume,
    playbackRate: state.playbackRate,
    error,
    playText,
    playAudioBuffer,
    pause,
    resume,
    stop,
    setVolume,
    setPlaybackRate,
    seek,
  };
} 