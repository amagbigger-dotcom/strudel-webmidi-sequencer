export class DrumSynth {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  createNoiseBuffer() {
    const bufferSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  trigger(trackId, velocity = 95) {
    this.ensureContext();
    if (!this.ctx) return;
    const gainFactor = Math.max(0.1, velocity / 127);
    const now = this.ctx.currentTime;

    switch (trackId) {
      case "bd": this.playKick(now, gainFactor); break;
      case "sd": this.playSnare(now, gainFactor); break;
      case "hh": this.playHiHat(now, gainFactor, 0.05); break;
      case "oh": this.playHiHat(now, gainFactor, 0.32); break;
      case "cp": this.playClap(now, gainFactor); break;
      case "lt": this.playTom(now, gainFactor, 110, 60); break;
      case "ht": this.playTom(now, gainFactor, 175, 115); break;
      case "rim": this.playRim(now, gainFactor); break;
    }
  }

  playKick(time, gainFactor) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.3);

    gain.gain.setValueAtTime(1.0 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(time);
    osc.stop(time + 0.36);
  }

  playSnare(time, gainFactor) {
    // 1. Tonal body
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(185, time);
    osc.frequency.exponentialRampToValueAtTime(80, time + 0.15);
    oscGain.gain.setValueAtTime(0.7 * gainFactor, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.16);

    // 2. Snare rattle (noise)
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1200, time);
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.8 * gainFactor, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(time);
      noise.stop(time + 0.21);
    }
  }

  playHiHat(time, gainFactor, decay) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(7000, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.6 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playClap(time, gainFactor) {
    if (!this.noiseBuffer) return;
    // 3 micro pulses + decay
    [0, 0.011, 0.024].forEach((delay) => {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, time + delay);
      filter.Q.setValueAtTime(2, time + delay);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.6 * gainFactor, time + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, time + delay + 0.02);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(time + delay);
      noise.stop(time + delay + 0.03);
    });

    // Main tail
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1100, time + 0.035);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8 * gainFactor, time + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(time + 0.035);
    noise.stop(time + 0.26);
  }

  playTom(time, gainFactor, startFreq, endFreq) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.28);
    gain.gain.setValueAtTime(0.8 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.31);
  }

  playRim(time, gainFactor) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(850, time);
    gain.gain.setValueAtTime(0.7 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }
}
