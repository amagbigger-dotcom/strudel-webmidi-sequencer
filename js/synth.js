export class DrumSynth {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.reverbBuffer = null;

    // Master bus
    this.masterGain = null;
    this.compressor = null;
    this.fxInputBus = null;

    // FX nodes and gains
    this.fx = {
      drive: { amount: 0, dryWet: 0, shaper: null, dryGain: null, wetGain: null },
      filter: { cutoff: 12000, res: 1, dryWet: 0, node: null, dryGain: null, wetGain: null },
      delay: { time: 0.25, feedback: 0.35, dryWet: 0, node: null, fbGain: null, dryGain: null, wetGain: null },
      reverb: { decay: 2.0, dryWet: 0, convolver: null, dryGain: null, wetGain: null }
    };

    // Track channel strips: trackId -> { gainNode, pannerNode, tune: 1.0, decay: 1.0, muted: false, soloed: false }
    this.channels = new Map();
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer();
      this.reverbBuffer = this.createImpulseResponse(2.0, 2.5);
      this.setupMasterChain();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  setupMasterChain() {
    // 1. Limiter / Compressor to avoid clipping
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-3, this.ctx.currentTime);
    this.compressor.knee.setValueAtTime(6, this.ctx.currentTime);
    this.compressor.ratio.setValueAtTime(8, this.ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.9, this.ctx.currentTime);

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // 2. FX Bus routing
    this.fxInputBus = this.ctx.createGain();

    // --- A) Distortion (WaveShaper) ---
    this.fx.drive.shaper = this.ctx.createWaveShaper();
    this.fx.drive.shaper.curve = this.makeDistortionCurve(0);
    this.fx.drive.shaper.oversample = "4x";
    this.fx.drive.dryGain = this.ctx.createGain();
    this.fx.drive.wetGain = this.ctx.createGain();
    this.fx.drive.dryGain.gain.value = 1.0;
    this.fx.drive.wetGain.gain.value = 0.0;

    const driveBus = this.ctx.createGain();
    this.fxInputBus.connect(this.fx.drive.dryGain);
    this.fxInputBus.connect(this.fx.drive.shaper);
    this.fx.drive.shaper.connect(this.fx.drive.wetGain);
    this.fx.drive.dryGain.connect(driveBus);
    this.fx.drive.wetGain.connect(driveBus);

    // --- B) Filter (Lowpass / Resonant) ---
    this.fx.filter.node = this.ctx.createBiquadFilter();
    this.fx.filter.node.type = "lowpass";
    this.fx.filter.node.frequency.value = 18000;
    this.fx.filter.node.Q.value = 1.0;
    this.fx.filter.dryGain = this.ctx.createGain();
    this.fx.filter.wetGain = this.ctx.createGain();
    this.fx.filter.dryGain.gain.value = 1.0;
    this.fx.filter.wetGain.gain.value = 0.0;

    const filterBus = this.ctx.createGain();
    driveBus.connect(this.fx.filter.dryGain);
    driveBus.connect(this.fx.filter.node);
    this.fx.filter.node.connect(this.fx.filter.wetGain);
    this.fx.filter.dryGain.connect(filterBus);
    this.fx.filter.wetGain.connect(filterBus);

    // --- C) Stereo Delay ---
    this.fx.delay.node = this.ctx.createDelay(2.0);
    this.fx.delay.node.delayTime.value = 0.25;
    this.fx.delay.fbGain = this.ctx.createGain();
    this.fx.delay.fbGain.gain.value = 0.35;
    this.fx.delay.dryGain = this.ctx.createGain();
    this.fx.delay.wetGain = this.ctx.createGain();
    this.fx.delay.dryGain.gain.value = 1.0;
    this.fx.delay.wetGain.gain.value = 0.0;

    const delayBus = this.ctx.createGain();
    filterBus.connect(this.fx.delay.dryGain);
    filterBus.connect(this.fx.delay.node);
    this.fx.delay.node.connect(this.fx.delay.fbGain);
    this.fx.delay.fbGain.connect(this.fx.delay.node);
    this.fx.delay.node.connect(this.fx.delay.wetGain);
    this.fx.delay.dryGain.connect(delayBus);
    this.fx.delay.wetGain.connect(delayBus);

    // --- D) Studio Reverb (Convolver) ---
    this.fx.reverb.convolver = this.ctx.createConvolver();
    this.fx.reverb.convolver.buffer = this.reverbBuffer;
    this.fx.reverb.dryGain = this.ctx.createGain();
    this.fx.reverb.wetGain = this.ctx.createGain();
    this.fx.reverb.dryGain.gain.value = 1.0;
    this.fx.reverb.wetGain.gain.value = 0.0;

    delayBus.connect(this.fx.reverb.dryGain);
    delayBus.connect(this.fx.reverb.convolver);
    this.fx.reverb.convolver.connect(this.fx.reverb.wetGain);

    this.fx.reverb.dryGain.connect(this.compressor);
    this.fx.reverb.wetGain.connect(this.compressor);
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

  createImpulseResponse(duration = 2.0, decay = 2.5) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.exp(-t * decay);
      left[i] = (Math.random() * 2 - 1) * env;
      right[i] = (Math.random() * 2 - 1) * env;
    }
    return impulse;
  }

  makeDistortionCurve(amount = 0) {
    const k = Math.max(0, Math.min(amount * 50, 400));
    const nSamples = 44100;
    const curve = new Float32Array(nSamples);
    const deg = Math.PI / 180;
    for (let i = 0; i < nSamples; ++i) {
      const x = (i * 2) / nSamples - 1;
      if (k === 0) {
        curve[i] = x;
      } else {
        curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
      }
    }
    return curve;
  }

  // --- Mixer Channel Management ---
  getOrCreateChannel(trackId) {
    this.ensureContext();
    if (this.channels.has(trackId)) {
      return this.channels.get(trackId);
    }

    const gainNode = this.ctx.createGain();
    gainNode.gain.value = 1.0;

    let pannerNode = null;
    if (this.ctx.createStereoPanner) {
      pannerNode = this.ctx.createStereoPanner();
      pannerNode.pan.value = 0;
      gainNode.connect(pannerNode);
      pannerNode.connect(this.fxInputBus);
    } else {
      gainNode.connect(this.fxInputBus);
    }

    const channel = {
      trackId,
      gainNode,
      pannerNode,
      volume: 1.0,
      pan: 0,
      tune: 0, // semitones (-12 to +12)
      decay: 1.0, // multiplier (0.3 to 3.0)
      muted: false,
      soloed: false
    };

    this.channels.set(trackId, channel);
    return channel;
  }

  setTrackVolume(trackId, vol) {
    const ch = this.getOrCreateChannel(trackId);
    ch.volume = Math.max(0, Math.min(1.5, Number(vol)));
    this.updateChannelGains();
  }

  setTrackPan(trackId, pan) {
    const ch = this.getOrCreateChannel(trackId);
    ch.pan = Math.max(-1, Math.min(1, Number(pan)));
    if (ch.pannerNode) {
      ch.pannerNode.pan.setValueAtTime(ch.pan, this.ctx.currentTime);
    }
  }

  setTrackTune(trackId, semitones) {
    const ch = this.getOrCreateChannel(trackId);
    ch.tune = Math.max(-12, Math.min(12, Number(semitones)));
  }

  setTrackDecay(trackId, decayMultiplier) {
    const ch = this.getOrCreateChannel(trackId);
    ch.decay = Math.max(0.2, Math.min(3.0, Number(decayMultiplier)));
  }

  setTrackMute(trackId, isMuted) {
    const ch = this.getOrCreateChannel(trackId);
    ch.muted = Boolean(isMuted);
    this.updateChannelGains();
  }

  setTrackSolo(trackId, isSoloed) {
    const ch = this.getOrCreateChannel(trackId);
    ch.soloed = Boolean(isSoloed);
    this.updateChannelGains();
  }

  updateChannelGains() {
    let anySolo = false;
    for (const ch of this.channels.values()) {
      if (ch.soloed) { anySolo = true; break; }
    }

    for (const ch of this.channels.values()) {
      let active = true;
      if (ch.muted) active = false;
      if (anySolo && !ch.soloed) active = false;

      const targetGain = active ? ch.volume : 0;
      ch.gainNode.gain.setValueAtTime(targetGain, this.ctx.currentTime);
    }
  }

  // --- Master FX Controls with Dry/Wet ---
  setDrive(amount, dryWet = 0) {
    this.ensureContext();
    this.fx.drive.amount = Math.max(0, Math.min(1, Number(amount)));
    this.fx.drive.dryWet = Math.max(0, Math.min(1, Number(dryWet)));
    if (this.fx.drive.shaper) {
      this.fx.drive.shaper.curve = this.makeDistortionCurve(this.fx.drive.amount);
      this.fx.drive.wetGain.gain.setValueAtTime(this.fx.drive.dryWet, this.ctx.currentTime);
      this.fx.drive.dryGain.gain.setValueAtTime(1.0 - this.fx.drive.dryWet, this.ctx.currentTime);
    }
  }

  setFilter(cutoff = 18000, res = 1, dryWet = 0) {
    this.ensureContext();
    this.fx.filter.cutoff = Math.max(200, Math.min(20000, Number(cutoff)));
    this.fx.filter.res = Math.max(0.5, Math.min(15, Number(res)));
    this.fx.filter.dryWet = Math.max(0, Math.min(1, Number(dryWet)));
    if (this.fx.filter.node) {
      this.fx.filter.node.frequency.setValueAtTime(this.fx.filter.cutoff, this.ctx.currentTime);
      this.fx.filter.node.Q.setValueAtTime(this.fx.filter.res, this.ctx.currentTime);
      this.fx.filter.wetGain.gain.setValueAtTime(this.fx.filter.dryWet, this.ctx.currentTime);
      this.fx.filter.dryGain.gain.setValueAtTime(1.0 - this.fx.filter.dryWet, this.ctx.currentTime);
    }
  }

  setDelay(time = 0.25, feedback = 0.35, dryWet = 0) {
    this.ensureContext();
    this.fx.delay.time = Math.max(0.01, Math.min(1.2, Number(time)));
    this.fx.delay.feedback = Math.max(0, Math.min(0.85, Number(feedback)));
    this.fx.delay.dryWet = Math.max(0, Math.min(1, Number(dryWet)));
    if (this.fx.delay.node) {
      this.fx.delay.node.delayTime.setValueAtTime(this.fx.delay.time, this.ctx.currentTime);
      this.fx.delay.fbGain.gain.setValueAtTime(this.fx.delay.feedback, this.ctx.currentTime);
      this.fx.delay.wetGain.gain.setValueAtTime(this.fx.delay.dryWet, this.ctx.currentTime);
      this.fx.delay.dryGain.gain.setValueAtTime(1.0 - this.fx.delay.dryWet, this.ctx.currentTime);
    }
  }

  setReverb(decay = 2.0, dryWet = 0) {
    this.ensureContext();
    this.fx.reverb.decay = Math.max(0.5, Math.min(6.0, Number(decay)));
    this.fx.reverb.dryWet = Math.max(0, Math.min(1, Number(dryWet)));
    if (this.fx.reverb.convolver) {
      this.fx.reverb.wetGain.gain.setValueAtTime(this.fx.reverb.dryWet, this.ctx.currentTime);
      this.fx.reverb.dryGain.gain.setValueAtTime(1.0 - this.fx.reverb.dryWet, this.ctx.currentTime);
    }
  }

  // --- Voice Triggering Routed Through Mixer Strip ---
  trigger(trackId, velocity = 95, profileKey = "tr808") {
    this.ensureContext();
    if (!this.ctx) return;
    const gainFactor = Math.max(0.01, Math.min(1.0, velocity / 127));
    const now = this.ctx.currentTime;
    const ch = this.getOrCreateChannel(trackId);

    // Semitone pitch ratio: 2^(semitones / 12)
    const pitchRatio = Math.pow(2, (ch.tune || 0) / 12);
    const decayMod = ch.decay || 1.0;
    const dest = ch.gainNode;

    switch (trackId) {
      case "bd":
        this.playKick(now, gainFactor, profileKey, pitchRatio, decayMod, dest);
        break;
      case "sd":
        this.playSnare(now, gainFactor, profileKey, pitchRatio, decayMod, dest);
        break;
      case "hh":
      case "ch":
        this.playHiHat(now, gainFactor, profileKey, false, pitchRatio, decayMod, dest);
        break;
      case "oh":
        this.playHiHat(now, gainFactor, profileKey, true, pitchRatio, decayMod, dest);
        break;
      case "cp":
        this.playClap(now, gainFactor, profileKey, pitchRatio, decayMod, dest);
        break;
      case "rim":
        this.playRim(now, gainFactor, pitchRatio, decayMod, dest);
        break;
      case "cb":
        this.playCowbell(now, gainFactor, 800 * pitchRatio, 540 * pitchRatio, decayMod, dest);
        break;
      case "cr":
        this.playCymbal(now, gainFactor, true, decayMod, dest);
        break;
      case "rd":
        this.playCymbal(now, gainFactor, false, decayMod, dest);
        break;
      case "lt":
        this.playTom(now, gainFactor, 110 * pitchRatio, 60 * pitchRatio, decayMod, dest);
        break;
      case "mt":
        this.playTom(now, gainFactor, 145 * pitchRatio, 85 * pitchRatio, decayMod, dest);
        break;
      case "ht":
        this.playTom(now, gainFactor, 185 * pitchRatio, 120 * pitchRatio, decayMod, dest);
        break;
      case "lconga":
        this.playConga(now, gainFactor, 180 * pitchRatio, 130 * pitchRatio, decayMod, dest);
        break;
      case "mconga":
      case "conga_open":
        this.playConga(now, gainFactor, 240 * pitchRatio, 180 * pitchRatio, decayMod, dest);
        break;
      case "hconga":
      case "conga_mute":
        this.playConga(now, gainFactor, 320 * pitchRatio, 260 * pitchRatio, decayMod, dest);
        break;
      case "bongo_lo":
        this.playConga(now, gainFactor, 280 * pitchRatio, 220 * pitchRatio, decayMod, dest);
        break;
      case "bongo_hi":
        this.playConga(now, gainFactor, 420 * pitchRatio, 340 * pitchRatio, decayMod, dest);
        break;
      case "claves":
        this.playClaves(now, gainFactor, 2400 * pitchRatio, decayMod, dest);
        break;
      case "agogo_lo":
        this.playCowbell(now, gainFactor, 540 * pitchRatio, 380 * pitchRatio, decayMod, dest);
        break;
      case "agogo_hi":
        this.playCowbell(now, gainFactor, 840 * pitchRatio, 580 * pitchRatio, decayMod, dest);
        break;
      case "timbale_lo":
        this.playTom(now, gainFactor, 220 * pitchRatio, 170 * pitchRatio, decayMod, dest);
        break;
      case "timbale_hi":
        this.playTom(now, gainFactor, 310 * pitchRatio, 250 * pitchRatio, decayMod, dest);
        break;
      case "maracas":
      case "sh":
      case "cabasa":
        this.playShaker(now, gainFactor, 0.05 * decayMod, dest);
        break;
      case "quijada":
        this.playShaker(now, gainFactor, 0.22 * decayMod, dest);
        break;
      case "tb":
        this.playTambourine(now, gainFactor, decayMod, dest);
        break;
      case "synth1":
        this.playSynthZap(now, gainFactor, 850 * pitchRatio, 140 * pitchRatio, decayMod, dest);
        break;
      case "synth2":
        this.playSynthZap(now, gainFactor, 1300 * pitchRatio, 220 * pitchRatio, decayMod, dest);
        break;
      case "laser":
        this.playSynthZap(now, gainFactor, 2600 * pitchRatio, 90 * pitchRatio, decayMod, dest);
        break;
      default:
        this.playTom(now, gainFactor, 150 * pitchRatio, 90 * pitchRatio, decayMod, dest);
        break;
    }
  }

  playKick(time, gainFactor, profileKey, pitchRatio = 1.0, decayMod = 1.0, dest = this.fxInputBus) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    let startF = 140 * pitchRatio;
    let endF = 35 * pitchRatio;
    let dur = 0.45 * decayMod;

    if (profileKey === "tr909") {
      startF = 220 * pitchRatio;
      endF = 48 * pitchRatio;
      dur = 0.26 * decayMod;
    } else if (profileKey === "linndrum" || profileKey === "linn9000") {
      startF = 170 * pitchRatio;
      endF = 52 * pitchRatio;
      dur = 0.2 * decayMod;
    }

    osc.frequency.setValueAtTime(startF, time);
    osc.frequency.exponentialRampToValueAtTime(endF, time + dur * 0.85);

    gain.gain.setValueAtTime(1.15 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  playSnare(time, gainFactor, profileKey, pitchRatio = 1.0, decayMod = 1.0, dest = this.fxInputBus) {
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime((profileKey === "tr909" ? 240 : 190) * pitchRatio, time);
    osc.frequency.exponentialRampToValueAtTime(80 * pitchRatio, time + 0.12 * decayMod);
    oscGain.gain.setValueAtTime(0.65 * gainFactor, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.13 * decayMod);
    osc.connect(oscGain);
    oscGain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.14 * decayMod);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime((profileKey === "tr909" ? 1000 : 1500) * pitchRatio, time);
      const noiseGain = this.ctx.createGain();
      const nDur = (profileKey === "tr909" ? 0.22 : 0.18) * decayMod;
      noiseGain.gain.setValueAtTime(0.8 * gainFactor, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + nDur);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(dest);
      noise.start(time);
      noise.stop(time + nDur + 0.01);
    }
  }

  playHiHat(time, gainFactor, profileKey, isOpen, pitchRatio = 1.0, decayMod = 1.0, dest = this.fxInputBus) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    let decay = (isOpen ? 0.35 : 0.05) * decayMod;

    filter.type = "highpass";
    filter.frequency.setValueAtTime((profileKey === "tr909" ? 6500 : 7500) * pitchRatio, time);
    if (isOpen) decay = (profileKey === "tr909" ? 0.28 : 0.36) * decayMod;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.65 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playClap(time, gainFactor, profileKey, pitchRatio = 1.0, decayMod = 1.0, dest = this.fxInputBus) {
    if (!this.noiseBuffer) return;
    [0, 0.011, 0.024].forEach((delay) => {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1150 * pitchRatio, time + delay);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.6 * gainFactor, time + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, time + delay + 0.02 * decayMod);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(time + delay);
      noise.stop(time + delay + 0.03 * decayMod);
    });

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1150 * pitchRatio, time + 0.035);
    const gain = this.ctx.createGain();
    const tailDur = 0.28 * decayMod;
    gain.gain.setValueAtTime(0.85 * gainFactor, time + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035 + tailDur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time + 0.035);
    noise.stop(time + 0.035 + tailDur + 0.01);
  }

  playTom(time, gainFactor, startFreq, endFreq, decayMod = 1.0, dest = this.fxInputBus) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const dur = 0.28 * decayMod;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.9);
    gain.gain.setValueAtTime(0.85 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  playRim(time, gainFactor, pitchRatio = 1.0, decayMod = 1.0, dest = this.fxInputBus) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const dur = 0.045 * decayMod;
    osc.frequency.setValueAtTime(880 * pitchRatio, time);
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  playCowbell(time, gainFactor, freq1 = 800, freq2 = 540, decayMod = 1.0, dest = this.fxInputBus) {
    const dur = 0.28 * decayMod;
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
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.01);
    });
  }

  playCymbal(time, gainFactor, isCrash, decayMod = 1.0, dest = this.fxInputBus) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(4500, time);
    const decay = (isCrash ? 0.9 : 0.45) * decayMod;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
    noise.stop(time + decay + 0.02);
  }

  playConga(time, gainFactor, startFreq, endFreq, decayMod = 1.0, dest = this.fxInputBus) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    const dur = 0.22 * decayMod;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.85);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  playClaves(time, gainFactor, freq = 2400, decayMod = 1.0, dest = this.fxInputBus) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    const dur = 0.04 * decayMod;
    osc.frequency.setValueAtTime(freq, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.9 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  playShaker(time, gainFactor, decay = 0.06, dest = this.fxInputBus) {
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
    gain.connect(dest);
    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playTambourine(time, gainFactor, decayMod = 1.0, dest = this.fxInputBus) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(5500, time);
    const dur = 0.22 * decayMod;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.7 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
    noise.stop(time + dur + 0.01);
  }

  playSynthZap(time, gainFactor, startFreq, endFreq, decayMod = 1.0, dest = this.fxInputBus) {
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    const dur = 0.25 * decayMod;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.9);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }
}
