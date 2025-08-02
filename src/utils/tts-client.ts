export interface TTSSynthesisResult {
  audioBuffer: ArrayBuffer;
  text: string;
}

export interface TTSClientOptions {
  modelPath?: string;
  wasmPath?: string;
  workerPath?: string;
  sampleRate?: number;
}

interface WorkerMessage {
  type: string;
  data?: unknown;
  error?: string;
  audioBuffer?: ArrayBuffer;
  text?: string;
}

export class TTSClient {
  private worker: Worker | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private options: Required<TTSClientOptions>;

  constructor(options: TTSClientOptions = {}) {
    this.options = {
      modelPath: options.modelPath || '/models/piper-en.bin',
      wasmPath: options.wasmPath || '/models/piper-tts.wasm',
      workerPath: options.workerPath || '/workers/tts-worker.js',
      sampleRate: options.sampleRate || 22050,
    };
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      try {
        this.worker = new Worker(this.options.workerPath);
        
        this.worker.onmessage = (event) => {
          const { type, error } = event.data as WorkerMessage;
          
          switch (type) {
            case 'initialized':
              this.isInitialized = true;
              resolve();
              break;
              
            case 'synthesis':
              // Handle synthesis result
              break;
              
            case 'error':
              reject(new Error(error || 'TTS initialization failed'));
              break;
          }
        };

        this.worker.onerror = (error) => {
          reject(new Error(`Worker error: ${error.message}`));
        };

        // Initialize the worker
        this.worker.postMessage({ type: 'init' });
        
      } catch (error) {
        reject(new Error(`Failed to create worker: ${error}`));
      }
    });

    return this.initPromise;
  }

  async synthesize(text: string): Promise<TTSSynthesisResult> {
    if (!this.isInitialized || !this.worker) {
      throw new Error('TTS not initialized');
    }

    return new Promise((resolve, reject) => {
      const messageHandler = (event: MessageEvent) => {
        const { type, audioBuffer, text: synthesizedText, error } = event.data as WorkerMessage;
        
        if (type === 'synthesis') {
          this.worker?.removeEventListener('message', messageHandler);
          if (audioBuffer && synthesizedText) {
            resolve({ audioBuffer, text: synthesizedText });
          } else {
            reject(new Error('Invalid synthesis result'));
          }
        } else if (type === 'error') {
          this.worker?.removeEventListener('message', messageHandler);
          reject(new Error(error || 'Synthesis failed'));
        }
      };

      if (this.worker) {
        this.worker.addEventListener('message', messageHandler);
        this.worker.postMessage({ 
          type: 'synthesize', 
          data: { text } 
        });
      } else {
        reject(new Error('Worker not available'));
      }
    });
  }

  async synthesizeToAudioBuffer(text: string): Promise<AudioBuffer> {
    const result = await this.synthesize(text);
    
    // Convert ArrayBuffer to AudioBuffer
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioContext.decodeAudioData(result.audioBuffer);
    
    return audioBuffer;
  }

  destroy(): void {
    if (this.worker) {
      this.worker.postMessage({ type: 'stop' });
      this.worker.terminate();
      this.worker = null;
    }
    this.isInitialized = false;
    this.initPromise = null;
  }

  isReady(): boolean {
    return this.isInitialized;
  }
}

// Create a singleton instance
export const ttsClient = new TTSClient(); 