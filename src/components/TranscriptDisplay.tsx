'use client';

interface TranscriptDisplayProps {
  transcript: string;
  isProcessing: boolean;
  className?: string;
}

export default function TranscriptDisplay({ 
  transcript, 
  isProcessing, 
  className = '' 
}: TranscriptDisplayProps) {
  if (!transcript && !isProcessing) {
    return null;
  }

  return (
    <div className={`bg-gray-50 rounded-lg p-4 ${className}`}>
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
        <span className="text-sm font-medium text-gray-700">
          {isProcessing ? 'Processing...' : 'Transcription'}
        </span>
      </div>
      
      <div className="text-gray-900">
        {transcript || (isProcessing ? 'Converting speech to text...' : '')}
      </div>
      
      {isProcessing && (
        <div className="mt-2 flex space-x-1">
          <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" />
          <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
          <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
        </div>
      )}
    </div>
  );
} 