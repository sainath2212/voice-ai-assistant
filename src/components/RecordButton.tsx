'use client';

import { useState, useRef, useEffect } from 'react';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';

interface RecordButtonProps {
  isRecording: boolean;
  onToggle?: () => void;
  onRecordingStart?: () => void;
  onRecordingStop?: (audioBlob: Blob | null) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
}

export default function RecordButton({ 
  isRecording, 
  onToggle,
  onRecordingStart,
  onRecordingStop,
  onError,
  disabled = false
}: RecordButtonProps) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const {
    startRecording,
    stopRecording,
    error,
    requestPermission,
  } = useAudioRecorder({
    onRecordingStart,
    onRecordingStop,
    onError,
  });

  // Request permission on component mount
  useEffect(() => {
    const checkPermission = async () => {
      const permission = await requestPermission();
      setHasPermission(permission);
    };
    checkPermission();
  }, [requestPermission]);

  // Handle permission errors
  useEffect(() => {
    if (error) {
      console.error('Recording error:', error);
    }
  }, [error]);

  const handleClick = async () => {
    if (!hasPermission) {
      const permission = await requestPermission();
      setHasPermission(permission);
      if (!permission) return;
    }

    if (isRecording) {
      await stopRecording();
    } else {
      await startRecording();
    }
    onToggle?.();
  };

  const isActive = isRecording;

  return (
    <button
      ref={buttonRef}
      className={`
        relative w-8 h-10 rounded-lg transition-all duration-200 ease-in-out
        focus:outline-none focus:ring-2 focus:ring-blue-300
        ${isActive
          ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/50'
          : 'bg-blue-500 hover:bg-blue-600'
        }
        ${!hasPermission || disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
      onClick={handleClick}
      disabled={!hasPermission || disabled}
      aria-label={isRecording ? 'Stop recording' : 'Start recording'}
    >
      {/* Microphone Icon */}
      <div className="absolute inset-0 flex items-center justify-center">
        {isActive ? (
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
            <rect x="6" y="6" width="12" height="12" />
          </svg>
        ) : (
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
            <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
          </svg>
        )}
      </div>
      {/* Recording Animation */}
      {isActive && (
        <div className="absolute inset-0 rounded-lg border-2 border-red-400 animate-ping" />
      )}
    </button>
  );
} 