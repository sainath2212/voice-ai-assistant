export interface WhisperResult {
  text: string;
  segments: Array<{
    start: number;
    end: number;
    text: string;
  }>;
}

export interface WhisperClientOptions {
  modelPath?: string;
  wasmPath?: string;
  workerPath?: string;
}

export class WhisperClient {
  private worker: Worker | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private options: Required<WhisperClientOptions>;

  constructor(options: WhisperClientOptions = {}) {
    this.options = {
      modelPath: options.modelPath || '/models/whisper-base.bin',
      wasmPath: options.wasmPath || '/models/whisper-base.wasm',
      workerPath: options.workerPath || '/workers/whisper-worker.js',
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
          const { type, data, error } = event.data;
          
          switch (type) {
            case 'initialized':
              this.isInitialized = true;
              resolve();
              break;
              
            case 'transcription':
              // Handle transcription result
              break;
              
            case 'error':
              reject(new Error(error || 'Whisper initialization failed'));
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

  async transcribe(audioBuffer: ArrayBuffer): Promise<WhisperResult> {
    if (!this.isInitialized || !this.worker) {
      throw new Error('Whisper not initialized');
    }

    return new Promise((resolve, reject) => {
      const messageHandler = (event: MessageEvent) => {
        const { type, text, segments, error } = event.data;
        
        if (type === 'transcription') {
          this.worker?.removeEventListener('message', messageHandler);
          resolve({ text, segments });
        } else if (type === 'error') {
          this.worker?.removeEventListener('message', messageHandler);
          reject(new Error(error || 'Transcription failed'));
        }
      };

      if (this.worker) {
        this.worker.addEventListener('message', messageHandler);
        this.worker.postMessage({ 
          type: 'transcribe', 
          data: { audioBuffer } 
        });
      } else {
        reject(new Error('Worker not available'));
      }
    });
  }

  async transcribeBlob(audioBlob: Blob): Promise<WhisperResult> {
    const arrayBuffer = await audioBlob.arrayBuffer();
    return this.transcribe(arrayBuffer);
  }

  async transcribeWav(wavBuffer: ArrayBuffer): Promise<WhisperResult> {
    // Convert WAV to raw PCM
    const pcmBuffer = this.wavToPcm(wavBuffer);
    return this.transcribe(pcmBuffer);
  }

  private wavToPcm(wavBuffer: ArrayBuffer): ArrayBuffer {
    const view = new DataView(wavBuffer);
    
    // Parse WAV header
    const dataOffset = 44; // Standard WAV header size
    const dataSize = view.getUint32(40, true);
    
    // Extract PCM data
    const pcmData = wavBuffer.slice(dataOffset, dataOffset + dataSize);
    return pcmData;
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
export const whisperClient = new WhisperClient(); 