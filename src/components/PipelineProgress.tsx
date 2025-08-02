'use client';

import { PipelineState } from '@/utils/pipeline-manager';

interface PipelineProgressProps {
  state: PipelineState;
  className?: string;
}

const pipelineSteps = [
  { key: 'recording', label: 'Recording', icon: '🎤' },
  { key: 'transcribing', label: 'Transcribing', icon: '📝' },
  { key: 'ai-processing', label: 'AI Processing', icon: '🤖' },
  { key: 'tts-synthesizing', label: 'Synthesizing', icon: '🔊' },
  { key: 'playing', label: 'Playing', icon: '▶️' },
];

export default function PipelineProgress({ state, className = '' }: PipelineProgressProps) {
  const getCurrentStepIndex = (): number => {
    return pipelineSteps.findIndex(step => step.key === state.currentStep);
  };

  const getStepStatus = (stepKey: string): 'completed' | 'current' | 'pending' | 'error' => {
    const currentIndex = getCurrentStepIndex();
    const stepIndex = pipelineSteps.findIndex(step => step.key === stepKey);
    
    if (state.currentStep === 'error') return 'error';
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'pending';
  };

  const getStepColor = (status: 'completed' | 'current' | 'pending' | 'error'): string => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-100';
      case 'current': return 'text-blue-600 bg-blue-100';
      case 'pending': return 'text-gray-400 bg-gray-100';
      case 'error': return 'text-red-600 bg-red-100';
    }
  };

  const getStepIcon = (status: 'completed' | 'current' | 'pending' | 'error'): string => {
    switch (status) {
      case 'completed': return '✓';
      case 'current': return '⟳';
      case 'pending': return '○';
      case 'error': return '✗';
    }
  };

  if (state.currentStep === 'idle' && state.progress === 0) {
    return null;
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Processing Pipeline</h3>
        <div className="flex items-center space-x-2">
          <div className="text-sm text-gray-600">
            {state.progress}% Complete
          </div>
          {state.error && (
            <div className="text-sm text-red-600">
              Error: {state.error}
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${state.progress}%` }}
          />
        </div>
      </div>

      {/* Pipeline Steps */}
      <div className="space-y-3">
        {pipelineSteps.map((step, index) => {
          const status = getStepStatus(step.key);
          const isLast = index === pipelineSteps.length - 1;
          
          return (
            <div key={step.key} className="flex items-center">
              {/* Step Icon */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${getStepColor(status)}`}>
                {status === 'current' ? (
                  <div className="animate-spin">⟳</div>
                ) : (
                  getStepIcon(status)
                )}
              </div>
              
              {/* Step Label */}
              <div className="ml-3 flex-1">
                <div className="text-sm font-medium text-gray-900">
                  {step.label}
                </div>
                {status === 'current' && (
                  <div className="text-xs text-gray-500">
                    Processing...
                  </div>
                )}
              </div>

              {/* Step Status */}
              <div className="text-xs text-gray-500">
                {status === 'completed' && 'Done'}
                {status === 'current' && 'In Progress'}
                {status === 'pending' && 'Waiting'}
                {status === 'error' && 'Failed'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Current Status */}
      {state.currentStep !== 'idle' && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
            <span className="text-sm text-blue-700">
              {state.currentStep === 'recording' && 'Recording audio...'}
              {state.currentStep === 'transcribing' && 'Converting speech to text...'}
              {state.currentStep === 'ai-processing' && 'Processing with AI...'}
              {state.currentStep === 'tts-synthesizing' && 'Generating speech...'}
              {state.currentStep === 'playing' && 'Playing response...'}
              {state.currentStep === 'error' && 'An error occurred'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
} 