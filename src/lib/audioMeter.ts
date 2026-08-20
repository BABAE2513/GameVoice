/**
 * Web Audio API helper for mic activity detection and level analysis
 */

export class AudioLevelMeter {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private dataArray: Uint8Array | null = null;
  private animationFrameId: number | null = null;
  private onLevelUpdate: ((level: number, isSpeaking: boolean) => void) | null = null;
  private threshold = 20; // 0-100 threshold for speaking
  private isRunning = false;

  constructor(threshold = 20) {
    this.threshold = threshold;
  }

  public setThreshold(threshold: number) {
    this.threshold = Math.max(1, Math.min(99, threshold));
  }

  public start(stream: MediaStream, onLevelUpdate: (level: number, isSpeaking: boolean) => void) {
    this.stop();

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      this.audioContext = new AudioCtx();
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
      }
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.4;

      this.microphone = this.audioContext.createMediaStreamSource(stream);
      this.microphone.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);
      this.onLevelUpdate = onLevelUpdate;
      this.isRunning = true;

      this.tick();
    } catch (err) {
      console.warn('AudioLevelMeter initialization warning:', err);
    }
  }

  private tick = () => {
    if (!this.isRunning || !this.analyser || !this.dataArray) return;

    this.analyser.getByteFrequencyData(this.dataArray);

    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
    }
    const average = sum / this.dataArray.length;
    // Map average (0-255) to 0-100 percentage
    const level = Math.min(100, Math.round((average / 128) * 100));
    const isSpeaking = level >= this.threshold;

    if (this.onLevelUpdate) {
      this.onLevelUpdate(level, isSpeaking);
    }

    this.animationFrameId = requestAnimationFrame(this.tick);
  };

  public stop() {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.microphone) {
      try {
        this.microphone.disconnect();
      } catch {}
      this.microphone = null;
    }
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {}
      this.analyser = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {}
      this.audioContext = null;
    }
    this.dataArray = null;
    this.onLevelUpdate = null;
  }
}
