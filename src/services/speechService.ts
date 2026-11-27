import { logger } from './logger';

// Web Speech API interface declarations for TypeScript
interface IWindowSpeechRecognition extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export class SpeechAudioEngine {
  private recognition: any = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphoneStream: MediaStream | null = null;
  private animationFrameId: number | null = null;
  
  private isListening: boolean = false;
  private silenceTimer: any = null;
  private pendingInterim: string = '';
  private lastConfirmedSentence: string = '';

  private onInterimCallback: ((text: string) => void) | null = null;
  private onSegmentConfirmedCallback: ((text: string) => void) | null = null;
  private onAudioLevelCallback: ((level: number, frequencies: number[]) => void) | null = null;
  private onErrorCallback: ((error: string) => void) | null = null;
  private onStatusChangeCallback: ((isListening: boolean) => void) | null = null;

  constructor() {
    this.initRecognition();
  }

  public isSpeechSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as IWindowSpeechRecognition;
    return !!(win.SpeechRecognition || win.webkitSpeechRecognition);
  }

  private initRecognition() {
    if (typeof window === 'undefined') return;
    const win = window as unknown as IWindowSpeechRecognition;
    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      logger.warn('SpeechAudioEngine', 'SpeechRecognition API not available in current browser engine.');
      return;
    }

    try {
      this.recognition = new SpeechRecognitionClass();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
      this.recognition.maxAlternatives = 1;

      this.recognition.onstart = () => {
        logger.info('SpeechAudioEngine', 'Speech recognition engine started');
        this.isListening = true;
        this.onStatusChangeCallback?.(true);
      };

      this.recognition.onresult = (event: any) => {
        let interimStr = '';
        let finalStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalStr += transcript;
          } else {
            interimStr += transcript;
          }
        }

        if (interimStr) {
          this.pendingInterim = interimStr.trim();
          this.onInterimCallback?.(this.pendingInterim);

          // Anti-thrashing pause debouncer:
          // If the educator finishes speaking a phrase and pauses for 500ms without an isFinal event,
          // treat the interim segment as confirmed so the diagram updates fluidly without wait.
          if (this.silenceTimer) clearTimeout(this.silenceTimer);
          this.silenceTimer = setTimeout(() => {
            if (this.pendingInterim && this.pendingInterim !== this.lastConfirmedSentence) {
              const toConfirm = this.pendingInterim;
              this.pendingInterim = '';
              this.lastConfirmedSentence = toConfirm;
              logger.debug('SpeechAudioEngine', 'Confirmed segment via pause debouncer', { text: toConfirm });
              this.onSegmentConfirmedCallback?.(toConfirm);
            }
          }, 650);
        }

        if (finalStr.trim()) {
          if (this.silenceTimer) clearTimeout(this.silenceTimer);
          const cleaned = finalStr.trim();
          this.pendingInterim = '';
          this.lastConfirmedSentence = cleaned;
          logger.debug('SpeechAudioEngine', 'Confirmed segment via final speech result', { text: cleaned });
          this.onSegmentConfirmedCallback?.(cleaned);
        }
      };

      this.recognition.onerror = (event: any) => {
        if (event.error === 'no-speech') {
          // Normal during pauses
          return;
        }
        logger.warn('SpeechAudioEngine', `Speech recognition notification: ${event.error}`);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          this.onErrorCallback?.('Microphone access denied. You can still use the Voice Simulator or type directly!');
          this.stop();
        }
      };

      this.recognition.onend = () => {
        // Auto-restart if we are still meant to be listening (prevents Chrome auto-timeout)
        if (this.isListening) {
          try {
            this.recognition.start();
          } catch {
            // Already started or busy
          }
        } else {
          this.onStatusChangeCallback?.(false);
        }
      };
    } catch (e: unknown) {
      logger.error('SpeechAudioEngine', 'Failed to initialize speech recognition', e);
    }
  }

  public async startMicrophone(): Promise<boolean> {
    if (this.isListening) return true;

    // 1. Start audio visualizer via MediaStream & Web Audio API safely
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        this.microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.audioContext = new AudioCtx();
          if (this.audioContext.state === 'suspended') {
            await this.audioContext.resume();
          }
          const source = this.audioContext.createMediaStreamSource(this.microphoneStream);
          this.analyser = this.audioContext.createAnalyser();
          this.analyser.fftSize = 64;
          source.connect(this.analyser);

          this.startAudioMeterLoop();
        }
      }
    } catch (err: unknown) {
      logger.warn('SpeechAudioEngine', 'Microphone audio stream could not be started for visualizer', err);
      // Fallback: speech recognition might still work or simulator can be used
    }

    // 2. Start speech recognition safely
    if (this.recognition) {
      try {
        this.isListening = true;
        this.recognition.start();
        return true;
      } catch (err: unknown) {
        logger.warn('SpeechAudioEngine', 'Speech recognition start notice', err);
        return false;
      }
    } else {
      this.onErrorCallback?.('Speech recognition is not natively supported in this browser. Please use Chrome or Edge, or enjoy our built-in Voice Simulator!');
      return false;
    }
  }

  public stop() {
    this.isListening = false;
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }

    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
    }

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.microphoneStream) {
      try {
        this.microphoneStream.getTracks().forEach((track) => track.stop());
      } catch {}
      this.microphoneStream = null;
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {}
      this.audioContext = null;
    }

    this.onStatusChangeCallback?.(false);
    this.onAudioLevelCallback?.(0, [0, 0, 0, 0, 0, 0, 0, 0]);
  }

  private startAudioMeterLoop() {
    if (!this.analyser) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const update = () => {
      if (!this.isListening || !this.analyser) return;

      try {
        this.analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        const bands: number[] = [];
        const bandSize = Math.max(1, Math.floor(bufferLength / 8));

        for (let i = 0; i < 8; i++) {
          let bandSum = 0;
          for (let j = 0; j < bandSize; j++) {
            const idx = i * bandSize + j;
            if (idx < bufferLength) {
              bandSum += dataArray[idx];
            }
          }
          const bandAvg = bandSum / bandSize;
          bands.push(Math.round((bandAvg / 255) * 100));
          sum += bandAvg;
        }

        const average = Math.round((sum / 8 / 255) * 100);
        this.onAudioLevelCallback?.(average, bands);
      } catch (err) {
        logger.warn('SpeechAudioEngine', 'Audio meter loop error', err);
      }

      this.animationFrameId = requestAnimationFrame(update);
    };

    this.animationFrameId = requestAnimationFrame(update);
  }

  public setCallbacks(callbacks: {
    onInterim?: (text: string) => void;
    onSegmentConfirmed?: (text: string) => void;
    onAudioLevel?: (level: number, frequencies: number[]) => void;
    onError?: (error: string) => void;
    onStatusChange?: (isListening: boolean) => void;
  }) {
    if (callbacks.onInterim) this.onInterimCallback = callbacks.onInterim;
    if (callbacks.onSegmentConfirmed) this.onSegmentConfirmedCallback = callbacks.onSegmentConfirmed;
    if (callbacks.onAudioLevel) this.onAudioLevelCallback = callbacks.onAudioLevel;
    if (callbacks.onError) this.onErrorCallback = callbacks.onError;
    if (callbacks.onStatusChange) this.onStatusChangeCallback = callbacks.onStatusChange;
  }
}

export const speechEngine = new SpeechAudioEngine();
