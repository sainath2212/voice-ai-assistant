'use client';

import { useState, useEffect } from 'react';
import { PipelineMetrics } from '@/utils/pipeline-manager';

interface PerformanceMonitorProps {
  metrics: PipelineMetrics;
  className?: string;
}

export default function PerformanceMonitor({ metrics, className = '' }: PerformanceMonitorProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatTime = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(1)}%`;
  };

  const getPerformanceGrade = (totalTime: number): string => {
    if (totalTime < 2000) return 'A';
    if (totalTime < 4000) return 'B';
    if (totalTime < 6000) return 'C';
    return 'D';
  };

  const getGradeColor = (grade: string): string => {
    switch (grade) {
      case 'A': return 'text-green-600';
      case 'B': return 'text-blue-600';
      case 'C': return 'text-yellow-600';
      case 'D': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const performanceGrade = getPerformanceGrade(metrics.totalPipelineTime);

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900">Performance Metrics</h3>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`text-2xl font-bold ${getGradeColor(performanceGrade)}`}>
              {performanceGrade}
            </span>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="p-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {formatTime(metrics.totalPipelineTime)}
            </div>
            <div className="text-sm text-gray-600">Total Time</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {formatPercentage(metrics.transcriptionAccuracy)}
            </div>
            <div className="text-sm text-gray-600">Accuracy</div>
          </div>
        </div>
      </div>

      {/* Detailed Metrics */}
      {isExpanded && (
        <div className="p-4 border-t bg-gray-50">
          <div className="space-y-3">
            {/* Timing Breakdown */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Timing Breakdown</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Transcription</span>
                  <span className="font-medium">{formatTime(metrics.transcriptionTime)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>AI Processing</span>
                  <span className="font-medium">{formatTime(metrics.aiResponseTime)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>TTS Synthesis</span>
                  <span className="font-medium">{formatTime(metrics.ttsSynthesisTime)}</span>
                </div>
              </div>
            </div>

            {/* Quality Metrics */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Quality Metrics</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Audio Quality</span>
                  <span className="font-medium">{formatPercentage(metrics.audioQuality)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Transcription Accuracy</span>
                  <span className="font-medium">{formatPercentage(metrics.transcriptionAccuracy)}</span>
                </div>
              </div>
            </div>

            {/* Performance Indicators */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Performance Indicators</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Overall Performance</span>
                  <div className="flex items-center space-x-1">
                    <div className={`w-3 h-3 rounded-full ${
                      performanceGrade === 'A' ? 'bg-green-500' :
                      performanceGrade === 'B' ? 'bg-blue-500' :
                      performanceGrade === 'C' ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                    <span className="text-sm font-medium">{performanceGrade}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Response Speed</span>
                  <span className={`text-sm font-medium ${
                    metrics.totalPipelineTime < 3000 ? 'text-green-600' :
                    metrics.totalPipelineTime < 5000 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {metrics.totalPipelineTime < 3000 ? 'Fast' :
                     metrics.totalPipelineTime < 5000 ? 'Normal' : 'Slow'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 