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
    const bufferSize = this.ctx.sampleRate * 2.0;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  trigger(trackId, velocity = 95, profileKey = "tr808") {
    this.ensureContext();
    if (!this.ctx) return;
    const gainFactor = Math.max(0.1, velocity / 127);
    const now = this.ctx.currentTime;

    switch (trackId) {
      case "bd":
        this.playKick(now, gainFactor, profileKey);
        break;
      case "sd":
        this.playSnare(now, gainFactor, profileKey);
        break;
      case "hh":
      case "ch":
        this.playHiHat(now, gainFactor, profileKey, false);
        break;
      case "oh":
        this.playHiHat(now, gainFactor, profileKey, true);
        break;
      case "cp":
        this.playClap(now, gainFactor, profileKey);
        break;
      case "rim":
        this.playRim(now, gainFactor, profileKey);
        break;
      case "cb":
        this.playCowbell(now, gainFactor, 800, 540);
        break;
      case "cr":
        this.playCymbal(now, gainFactor, true);
        break;
      case "rd":
        this.playCymbal(now, gainFactor, false);
        break;
      case "lt":
        this.playTom(now, gainFactor, profileKey, 110, 60);
        break;
      case "mt":
        this.playTom(now, gainFactor, profileKey, 145, 85);
        break;
      case "ht":
        this.playTom(now, gainFactor, profileKey, 185, 120);
        break;
      case "lconga":
        this.playConga(now, gainFactor, 180, 130);
        break;
      case "mconga":
      case "conga_open":
        this.playConga(now, gainFactor, 240, 180);
        break;
      case "hconga":
      case "conga_mute":
        this.playConga(now, gainFactor, 320, 260);
        break;
      case "bongo_lo":
        this.playConga(now, gainFactor, 280, 220);
        break;
      case "bongo_hi":
        this.playConga(now, gainFactor, 420, 340);
        break;
      case "claves":
        this.playClaves(now, gainFactor, 2400);
        break;
      case "agogo_lo":
        this.playCowbell(now, gainFactor, 540, 380);
        break;
      case "agogo_hi":
        this.playCowbell(now, gainFactor, 840, 580);
        break;
      case "timbale_lo":
        this.playTom(now, gainFactor, profileKey, 220, 170);
        break;
      case "timbale_hi":
        this.playTom(now, gainFactor, profileKey, 310, 250);
        break;
      case "maracas":
      case "sh":
      case "cabasa":
        this.playShaker(now, gainFactor, 0.05);
        break;
      case "quijada":
        this.playShaker(now, gainFactor, 0.22);
        break;
      case "tb":
        this.playTambourine(now, gainFactor);
        break;
      case "synth1":
        this.playSynthZap(now, gainFactor, 850, 140);
        break;
      case "synth2":
        this.playSynthZap(now, gainFactor, 1300, 220);
        break;
      case "laser":
        this.playSynthZap(now, gainFactor, 2600, 90);
        break;
      default:
        this.playTom(now, gainFactor, profileKey, 150, 90);
        break;
    }
  }

  playKick(time, gainFactor, profileKey) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (profileKey === "tr808") {
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(35, time + 0.45);
      gain.gain.setValueAtTime(1.1 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.55);
      osc.start(time);
      osc.stop(time + 0.56);
    } else if (profileKey === "tr909") {
      osc.frequency.setValueAtTime(220, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.22);
      gain.gain.setValueAtTime(1.2 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      osc.start(time);
      osc.stop(time + 0.29);
    } else if (profileKey === "linndrum" || profileKey === "linn9000") {
      osc.frequency.setValueAtTime(170, time);
      osc.frequency.exponentialRampToValueAtTime(52, time + 0.18);
      gain.gain.setValueAtTime(1.0 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
      osc.start(time);
      osc.stop(time + 0.23);
    } else {
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.25);
      gain.gain.setValueAtTime(0.95 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      osc.start(time);
      osc.stop(time + 0.29);
    }

    osc.connect(gain);
    gain.connect(this.ctx.destination);
  }

  playSnare(time, gainFactor, profileKey) {
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(profileKey === "tr909" ? 240 : 190, time);
    osc.frequency.exponentialRampToValueAtTime(80, time + 0.12);
    oscGain.gain.setValueAtTime(0.65 * gainFactor, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.14);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(profileKey === "tr909" ? 1000 : 1500, time);
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.8 * gainFactor, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + (profileKey === "tr909" ? 0.22 : 0.18));
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(time);
      noise.stop(time + 0.23);
    }
  }

  playHiHat(time, gainFactor, profileKey, isOpen) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    let decay = isOpen ? 0.35 : 0.05;

    filter.type = "highpass";
    filter.frequency.setValueAtTime(profileKey === "tr909" ? 6500 : 7500, time);
    if (isOpen) decay = profileKey === "tr909" ? 0.28 : 0.36;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.65 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playClap(time, gainFactor) {
    if (!this.noiseBuffer) return;
    [0, 0.011, 0.024].forEach((delay) => {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1150, time + delay);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.6 * gainFactor, time + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, time + delay + 0.02);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(time + delay);
      noise.stop(time + delay + 0.03);
    });

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1150, time + 0.035);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85 * gainFactor, time + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(time + 0.035);
    noise.stop(time + 0.29);
  }

  playTom(time, gainFactor, profileKey, startFreq, endFreq) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.26);
    gain.gain.setValueAtTime(0.8 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.29);
  }

  playRim(time, gainFactor) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(880, time);
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  playCowbell(time, gainFactor, freq1 = 800, freq2 = 540) {
    [freq1, freq2].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, time);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(freq, time);
      filter.Q.setValueAtTime(4, time);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.4 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.29);
    });
  }

  playCymbal(time, gainFactor, isCrash) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(4500, time);
    const decay = isCrash ? 0.9 : 0.45;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(time);
    noise.stop(time + decay + 0.05);
  }

  playConga(time, gainFactor, startFreq, endFreq) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.18);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.23);
  }

  playClaves(time, gainFactor, freq = 2400) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.9 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  playShaker(time, gainFactor, decay = 0.06) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(6000, time);
    filter.Q.setValueAtTime(1.5, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.6 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playTambourine(time, gainFactor) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(5500, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.7 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(time);
    noise.stop(time + 0.23);
  }

  playSynthZap(time, gainFactor, startFreq, endFreq) {
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.25);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.27);
  }
}
