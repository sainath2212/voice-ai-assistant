interface AudioContextType {
  new (): AudioContext;
}

declare global {
  interface Window {
    webkitAudioContext?: AudioContextType;
  }
}

export interface AudioPlayerOptions {
  volume?: number;
  playbackRate?: number;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onError?: (error: string) => void;
}

export interface AudioPlayerState {
  isPlaying: boolean;
  isPaused: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: number;
}

export class AudioPlayer {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private options: Required<AudioPlayerOptions>;
  private state: AudioPlayerState;

  constructor(options: AudioPlayerOptions = {}) {
    this.options = {
      volume: options.volume || 1.0,
      playbackRate: options.playbackRate || 1.0,
      onPlay: options.onPlay || (() => {}),
      onPause: options.onPause || (() => {}),
      onEnded: options.onEnded || (() => {}),
      onError: options.onError || (() => {}),
    };

    this.state = {
      isPlaying: false,
      isPaused: false,
      currentTime: 0,
      duration: 0,
      volume: this.options.volume,
      playbackRate: this.options.playbackRate,
    };
  }

  async initialize(): Promise<void> {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContextClass();
      this.gainNode = this.audioContext.createGain();
      this.gainNode.connect(this.audioContext.destination);
      this.gainNode.gain.value = this.state.volume;
    } catch (error) {
      this.options.onError(`Failed to initialize audio context: ${error}`);
    }
  }

  async playAudioBuffer(audioBuffer: AudioBuffer): Promise<void> {
    if (!this.audioContext || !this.gainNode) {
      await this.initialize();
    }

    try {
      // Stop any currently playing audio
      this.stop();

      // Create new source node
      this.currentSource = this.audioContext!.createBufferSource();
      this.currentSource.buffer = audioBuffer;
      this.currentSource.playbackRate.value = this.state.playbackRate;

      // Connect to gain node
      this.currentSource.connect(this.gainNode!);

      // Set up event handlers
      this.currentSource.onended = () => {
        this.state.isPlaying = false;
        this.state.isPaused = false;
        this.options.onEnded();
      };

      // Start playback
      this.currentSource.start(0);
      this.state.isPlaying = true;
      this.state.isPaused = false;
      this.state.duration = audioBuffer.duration;
      this.state.currentTime = 0;

      this.options.onPlay();

    } catch (error) {
      this.options.onError(`Failed to play audio: ${error}`);
    }
  }

  async playArrayBuffer(arrayBuffer: ArrayBuffer): Promise<void> {
    try {
      const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer);
      await this.playAudioBuffer(audioBuffer);
    } catch (error) {
      this.options.onError(`Failed to decode audio: ${error}`);
    }
  }

  pause(): void {
    if (this.currentSource && this.state.isPlaying) {
      this.currentSource.stop();
      this.state.isPaused = true;
      this.state.isPlaying = false;
      this.options.onPause();
    }
  }

  resume(): void {
    if (this.state.isPaused && this.currentSource?.buffer) {
      this.playAudioBuffer(this.currentSource.buffer);
    }
  }

  stop(): void {
    if (this.currentSource) {
      this.currentSource.stop();
      this.currentSource = null;
    }
    this.state.isPlaying = false;
    this.state.isPaused = false;
    this.state.currentTime = 0;
  }

  setVolume(volume: number): void {
    this.state.volume = Math.max(0, Math.min(1, volume));
    if (this.gainNode) {
      this.gainNode.gain.value = this.state.volume;
    }
  }

  setPlaybackRate(rate: number): void {
    this.state.playbackRate = Math.max(0.1, Math.min(4, rate));
    if (this.currentSource) {
      this.currentSource.playbackRate.value = this.state.playbackRate;
    }
  }

  seek(time: number): void {
    if (this.currentSource && this.currentSource.buffer) {
      const currentTime = Math.max(0, Math.min(this.currentSource.buffer.duration, time));
      this.state.currentTime = currentTime;
      
      // Restart playback from new position
      this.stop();
      this.currentSource.start(0, currentTime);
      this.state.isPlaying = true;
      this.state.isPaused = false;
    }
  }

  getState(): AudioPlayerState {
    return { ...this.state };
  }

  isPlaying(): boolean {
    return this.state.isPlaying;
  }

  isPaused(): boolean {
    return this.state.isPaused;
  }

  destroy(): void {
    this.stop();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.gainNode = null;
  }
}

// Create a singleton instance
export const audioPlayer = new AudioPlayer(); 