// This is a placeholder for the Whisper WASM JavaScript wrapper
// In a real implementation, this would be the actual WASM wrapper
// Download from: https://github.com/ggerganov/whisper.cpp/releases

// Mock WhisperWASM for development
window.WhisperWASM = function(options) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        loadModel: function(modelBuffer) {
          console.log('Mock: Loading Whisper model');
        },
        transcribe: function(audioData) {
          console.log('Mock: Transcribing audio');
          return {
            text: 'Hello, this is a mock transcription.',
            segments: [
              { start: 0, end: 2, text: 'Hello, this is a mock transcription.' }
            ]
          };
        },
        free: function() {
          console.log('Mock: Freeing Whisper resources');
        }
      });
    }, 1000);
  });
}; 