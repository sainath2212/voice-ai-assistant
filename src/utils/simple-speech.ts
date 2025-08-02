// Simple speech-to-text using Web Speech API
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onend: ((this: SpeechRecognition, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

export interface SimpleSpeechResult {
  text: string;
  confidence: number;
}

export interface SimpleSpeechClientInterface {
  isAvailable(): boolean;
  transcribeBlob(audioBlob: Blob): Promise<SimpleSpeechResult>;
  start(): Promise<void>;
  stop(): void;
  destroy(): void;
}

class SimpleSpeechClient implements SimpleSpeechClientInterface {
  private recognition: SpeechRecognition | null = null;
  private isListening = false;
  private timeoutId: NodeJS.Timeout | null = null;
  private isSupported: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
      if (this.isSupported) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const SpeechRecognitionConstructor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        this.recognition = new SpeechRecognitionConstructor();
        this.setupRecognition();
      }
    }
  }

  isAvailable(): boolean {
    return this.isSupported;
  }

  private setupRecognition() {
    if (!this.recognition) return;

    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      console.log('Speech recognition started');
      this.isListening = true;
      
      // Set a longer timeout (30 seconds)
      this.timeoutId = setTimeout(() => {
        if (this.isListening) {
          console.log('Speech recognition timeout - stopping');
          this.stop();
        }
      }, 30000);
    };

    this.recognition.onend = () => {
      console.log('Speech recognition ended');
      this.isListening = false;
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
    };

    this.recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      this.isListening = false;
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
      
      // Handle specific errors
      switch (event.error) {
        case 'aborted':
          console.log('Speech recognition was aborted');
          break;
        case 'no-speech':
          console.log('No speech detected');
          break;
        case 'audio-capture':
          console.log('Audio capture error');
          break;
        default:
          console.log('Unknown speech recognition error');
      }
    };

    this.recognition.onresult = (event) => {
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        }
      }

      // Clear timeout on successful result
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }

      if (finalTranscript) {
        console.log('Final transcript:', finalTranscript);
        // You can emit an event or call a callback here
      }
    };
  }

  async transcribeBlob(audioBlob: Blob): Promise<SimpleSpeechResult> {
    if (!this.isSupported) {
      throw new Error('Speech recognition not supported in this browser');
    }

    return new Promise((resolve, reject) => {
      try {
        // Create audio element to play the blob
        const audio = new Audio();
        const url = URL.createObjectURL(audioBlob);
        audio.src = url;

        // Use Web Speech API for transcription
        if (!this.recognition) {
          URL.revokeObjectURL(url);
          reject(new Error('Speech recognition not available'));
          return;
        }

        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';

        // Add timeout to prevent hanging
        const timeout = setTimeout(() => {
          if (this.recognition) {
            this.recognition.stop();
          }
          URL.revokeObjectURL(url);
          reject(new Error('Speech recognition timeout'));
        }, 10000); // 10 second timeout

        this.recognition.onresult = (event: SpeechRecognitionEvent) => {
          clearTimeout(timeout);
          const transcript = event.results[0][0].transcript;
          const confidence = event.results[0][0].confidence;
          
          URL.revokeObjectURL(url);
          resolve({ text: transcript, confidence });
        };

        this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          clearTimeout(timeout);
          URL.revokeObjectURL(url);
          
          // Handle specific error types
          if (event.error === 'aborted') {
            reject(new Error('Speech recognition was interrupted. Please try again.'));
          } else if (event.error === 'no-speech') {
            reject(new Error('No speech detected. Please speak clearly and try again.'));
          } else if (event.error === 'audio-capture') {
            reject(new Error('Audio capture failed. Please check your microphone permissions.'));
          } else {
            reject(new Error(`Speech recognition error: ${event.error}`));
          }
        };

        this.recognition.onend = () => {
          clearTimeout(timeout);
          URL.revokeObjectURL(url);
        };

        // Start recognition
        this.recognition.start();
        
        // Play the audio
        audio.play();
      } catch (error) {
        reject(new Error(`Failed to transcribe audio: ${error}`));
      }
    });
  }

  start(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.recognition) {
        reject(new Error('Speech recognition not available'));
        return;
      }

      if (this.isListening) {
        resolve();
        return;
      }

      try {
        this.recognition.start();
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  stop(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
    
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  destroy(): void {
    this.stop();
    this.recognition = null;
  }
}

// Export a function that returns the client
export function getSimpleSpeechClient(): SimpleSpeechClientInterface {
  if (typeof window === 'undefined') {
    // Return a dummy client for server-side rendering
    return {
      isAvailable: () => false,
      transcribeBlob: () => Promise.reject(new Error('Not available on server')),
      start: () => Promise.resolve(),
      stop: () => {},
      destroy: () => {},
    };
  }
  
  return new SimpleSpeechClient();
} 