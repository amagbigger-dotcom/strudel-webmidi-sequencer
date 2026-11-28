import { TEMPO_SYNC_DIVISIONS, DEFAULT_SYNTH_TRACKS, SYNTH_MODELS, ARP_PATTERNS, ARP_RATES, midiToFreq } from './constants.js';
import { SAMPLE_MAP } from './sample_map.js';

export class DrumSynth {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.reverbBuffer = null;
    this.bpm = 124;

    // Master Output
    this.masterBus = null;
    this.compressor = null;

    // Channels map: trackId -> Channel Object
    this.channels = new Map();
    this.strudelInitialized = false;

    // Eredeti hangminták (AudioBuffers) memóriabeli gyorsítótára
    this.sampleBuffers = new Map();
    this.loadingPromises = new Map();
  }

  getSampleUrl(strudelKey, variation = 0) {
    if (!strudelKey) return null;
    const cleanKey = strudelKey.toLowerCase().replace(/-/g, '_');
    let files = SAMPLE_MAP[cleanKey] || SAMPLE_MAP[cleanKey.replace(/_/g, '-')];
    if (!files || files.length === 0) {
      const parts = cleanKey.split('_');
      const soundType = parts[parts.length - 1];
      files = SAMPLE_MAP[soundType] || SAMPLE_MAP[`rolandtr808_${soundType}`] || SAMPLE_MAP[`rolandtr909_${soundType}`];
    }
    if (!files || files.length === 0) return null;
    const idx = Math.max(0, Math.min(files.length - 1, Number(variation) || 0));
    return files[idx];
  }

  async loadSampleBuffer(url) {
    if (!url) return null;
    if (this.sampleBuffers.has(url)) {
      return this.sampleBuffers.get(url);
    }
    if (this.loadingPromises.has(url)) {
      return this.loadingPromises.get(url);
    }
    this.ensureContext();
    if (!this.ctx) return null;

    const promise = (async () => {
      try {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const arrayBuf = await resp.arrayBuffer();
        const audioBuf = await this.ctx.decodeAudioData(arrayBuf);
        this.sampleBuffers.set(url, audioBuf);
        return audioBuf;
      } catch (err) {
        console.warn(`[DrumSynth] Nem sikerült betölteni a mintát (${url}):`, err);
        return null;
      } finally {
        this.loadingPromises.delete(url);
      }
    })();

    this.loadingPromises.set(url, promise);
    return promise;
  }

  playSample(audioBuffer, time, gainFactor, pitchRatio = 1.0, decayMod = 1.0, toneMod = 1.0, snapMod = 1.0, charMod = 1.0, attackTime = 0.003, dest = null) {
    if (!this.ctx || !audioBuffer || !dest) return;

    const source = this.ctx.createBufferSource();
    source.buffer = audioBuffer;
    const clampedPitch = Math.max(0.1, Math.min(4.0, pitchRatio));
    source.playbackRate.setValueAtTime(clampedPitch, time);
    source.playbackRate.value = clampedPitch;

    const naturalDur = audioBuffer.duration / clampedPitch;
    const effectiveDur = Math.max(0.04, naturalDur * Math.max(0.1, decayMod));
    const att = Math.max(0.001, Math.min(0.08, attackTime || 0.003));

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, time);
    gainNode.gain.linearRampToValueAtTime(Math.max(0.001, gainFactor), time + att);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + effectiveDur);

    // Tone modulation: lowpass if tone < 0.95, highshelf boost if tone > 1.05
    let toneFilter = null;
    if (toneMod < 0.95) {
      toneFilter = this.ctx.createBiquadFilter();
      toneFilter.type = "lowpass";
      const cut = Math.max(250, Math.min(18000, 16000 * Math.pow(toneMod, 2)));
      toneFilter.frequency.setValueAtTime(cut, time);
    } else if (toneMod > 1.05) {
      toneFilter = this.ctx.createBiquadFilter();
      toneFilter.type = "highshelf";
      toneFilter.frequency.setValueAtTime(3200, time);
      toneFilter.gain.setValueAtTime(Math.min(18, (toneMod - 1.0) * 14), time);
    }

    // Character modulation: subtle saturation
    let shaperNode = null;
    if (charMod > 1.05) {
      shaperNode = this.ctx.createWaveShaper();
      shaperNode.curve = this.makeDistortionCurve(Math.min(1.0, (charMod - 1.0) * 0.45));
    }

    // Wire audio chain
    let currentNode = source;
    if (shaperNode) {
      currentNode.connect(shaperNode);
      currentNode = shaperNode;
    }
    if (toneFilter) {
      currentNode.connect(toneFilter);
      currentNode = toneFilter;
    }
    currentNode.connect(gainNode);
    gainNode.connect(dest);

    // Snap modulation: transient attack click
    if (snapMod > 1.05 && this.noiseBuffer) {
      const click = this.ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const cFilter = this.ctx.createBiquadFilter();
      cFilter.type = "bandpass";
      cFilter.frequency.setValueAtTime(3500, time);
      cFilter.Q.setValueAtTime(3.0, time);

      const cGain = this.ctx.createGain();
      const clickLevel = Math.min(0.8, 0.4 * (snapMod - 1.0) * gainFactor);
      cGain.gain.setValueAtTime(clickLevel, time);
      cGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.012);

      click.connect(cFilter);
      cFilter.connect(cGain);
      cGain.connect(dest);

      click.start(time);
      click.stop(time + 0.02);
    }

    source.start(time);
    source.stop(time + effectiveDur + 0.05);
  }

  preloadActiveTracks(tracks) {
    if (!tracks || !Array.isArray(tracks)) return;
    this.ensureContext();
    for (const t of tracks) {
      if (t.type !== "synth" && t.strudelKey) {
        const url = this.getSampleUrl(t.strudelKey, t.variation || 0);
        if (url && !this.sampleBuffers.has(url)) {
          this.loadSampleBuffer(url);
        }
      }
    }
  }

  async initStrudelEngine() {
    if (this.strudelInitialized) return;
    if (window.initStrudel) {
      try {
        await window.initStrudel({
          prebake: async () => {
            if (window.strudel && window.strudel.samples) {
              await window.strudel.samples('js/tidal_drum_machines.json');
            }
          }
        });
        this.strudelInitialized = true;
        if (window.strudel && window.strudel.getAudioContext) {
          this.ctx = window.strudel.getAudioContext();
        }
      } catch (err) {
        console.warn("[StrudelEngine] Init warning:", err);
      }
    }
  }

  async auditionDrum(strudelKey, variation = 0, trackId = "drum1") {
    this.ensureContext();
    if (this.ctx && this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    const ch = this.getOrCreateChannel(trackId);
    const dest = ch ? ch.voiceInputNode : (this.masterInput || this.masterBus);
    const now = this.ctx ? this.ctx.currentTime : 0;
    const vp = ch ? ch.voiceParams : { tune: 0, decay: 1.0, tone: 1.0, snap: 1.0, character: 1.0, attack: 0.003 };
    const pitchRatio = Math.pow(2, (vp.tune || 0) / 12);
    const decayMod = Math.max(0.1, vp.decay || 1.0);
    const toneMod = Math.max(0.2, vp.tone || 1.0);
    const snapMod = Math.max(0.0, vp.snap || 1.0);
    const charMod = Math.max(0.0, vp.character !== undefined ? vp.character : 1.0);
    const attackTime = Math.max(0.001, vp.attack || 0.003);

    // 1. Eredeti stúdió minőségű WAV hangminta lejátszása
    const sampleUrl = this.getSampleUrl(strudelKey, variation);
    if (sampleUrl) {
      const buffer = await this.loadSampleBuffer(sampleUrl);
      if (buffer) {
        this.playSample(buffer, now, 1.0, pitchRatio, decayMod, toneMod, snapMod, charMod, attackTime, dest);
        return;
      }
    }

    // 2. Tartalék szintetizált hang ha a minta nem lenne elérhető
    let soundKey = "bd";
    if (strudelKey) {
      const parts = strudelKey.toLowerCase().split("_");
      soundKey = parts[parts.length - 1] || "bd";
    }

    switch (soundKey) {
      case "bd": this.playKick(now, 0.95, "tr808", pitchRatio, decayMod, toneMod, snapMod, charMod, dest); break;
      case "sd": this.playSnare(now, 0.95, "tr808", pitchRatio, decayMod, toneMod, snapMod, charMod, dest); break;
      case "hh": case "ch": this.playHiHat(now, 0.9, "tr808", false, pitchRatio, decayMod, toneMod, dest); break;
      case "oh": this.playHiHat(now, 0.9, "tr808", true, pitchRatio, decayMod, toneMod, dest); break;
      case "cp": this.playClap(now, 0.95, "tr808", pitchRatio, decayMod, toneMod, snapMod, dest); break;
      case "lt": this.playTom(now, 0.9, 110 * pitchRatio, decayMod, dest); break;
      case "ht": this.playTom(now, 0.9, 190 * pitchRatio, decayMod, dest); break;
      case "rim": this.playRim(now, 0.9, pitchRatio, decayMod, dest); break;
      case "cb": this.playCowbell(now, 0.9, 540 * pitchRatio, decayMod, dest); break;
      case "cr": case "rd": this.playCymbal(now, 0.9, soundKey === "cr", decayMod, toneMod, dest); break;
      default: this.playKick(now, 0.95, "tr808", pitchRatio, decayMod, toneMod, snapMod, charMod, dest); break;
    }
  }

  setBpm(bpm) {
    this.bpm = Math.max(40, Math.min(240, Number(bpm) || 124));
    if (!this.ctx) return;
    for (const ch of this.channels.values()) {
      if (ch.efx && ch.efx.tempoSync) {
        this.updateChannelEfxNodeParams(ch);
      }
    }
    if (this.masterChannel && this.masterChannel.efx && this.masterChannel.efx.tempoSync) {
      this.updateChannelEfxNodeParams(this.masterChannel);
    }
  }

  ensureContext() {
    if (!this.ctx) {
      if (window.strudel && window.strudel.getAudioContext) {
        this.ctx = window.strudel.getAudioContext();
      } else {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
    }

    if (!this.noiseBuffer && this.ctx) {
      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (!this.reverbBuffer && this.ctx) {
      this.reverbBuffer = this.createImpulseResponse(2.2, 2.8);
    }

    if (!this.masterInput && this.ctx) {
      // Master Limiter / Compressor
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-2, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(10, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.002, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

      // Master Insert Chain: Input -> EQ -> EFX -> Panner -> Master Fader -> Compressor -> Destination
      this.masterInput = this.ctx.createGain();

      const eqLow = this.ctx.createBiquadFilter();
      eqLow.type = "lowshelf";
      eqLow.frequency.value = 100;
      eqLow.gain.value = 0;

      const eqMid = this.ctx.createBiquadFilter();
      eqMid.type = "peaking";
      eqMid.frequency.value = 1500;
      eqMid.Q.value = 1.0;
      eqMid.gain.value = 0;

      const eqHigh = this.ctx.createBiquadFilter();
      eqHigh.type = "highshelf";
      eqHigh.frequency.value = 8000;
      eqHigh.gain.value = 0;

      this.masterInput.connect(eqLow);
      eqLow.connect(eqMid);
      eqMid.connect(eqHigh);

      const efxInput = this.ctx.createGain();
      const dryGain = this.ctx.createGain();
      const wetGain = this.ctx.createGain();
      const efxOutput = this.ctx.createGain();

      dryGain.gain.value = 1.0;
      wetGain.gain.value = 0.0;

      eqHigh.connect(efxInput);
      efxInput.connect(dryGain);
      dryGain.connect(efxOutput);
      wetGain.connect(efxOutput);

      let panner = null;
      if (this.ctx.createStereoPanner) {
        panner = this.ctx.createStereoPanner();
        panner.pan.value = 0;
        efxOutput.connect(panner);
      }

      this.masterBus = this.ctx.createGain();
      this.masterBus.gain.setValueAtTime(0.9, this.ctx.currentTime);

      if (panner) {
        panner.connect(this.masterBus);
      } else {
        efxOutput.connect(this.masterBus);
      }

      this.masterBus.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this.masterChannel = {
        trackId: "master",
        label: "Master Bus",
        voiceInputNode: this.masterInput,
        eq: { low: eqLow, mid: eqMid, high: eqHigh },
        efx: {
          type: "none",
          dryWet: 0,
          param1: 0.5,
          param2: 0.5,
          tempoSync: false,
          syncDivision: "1/8",
          input: efxInput,
          dryGain,
          wetGain,
          output: efxOutput,
          activeNodes: []
        },
        panner,
        fader: this.masterBus,
        volume: 0.9,
        pan: 0,
        muted: false,
        soloed: false
      };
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
    const k = Math.max(0, Math.min(amount * 80, 450));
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

  // --- Channel Strip Creation & Routing ---
  getOrCreateChannel(trackId) {
    this.ensureContext();
    if (trackId === "master") {
      return this.masterChannel;
    }
    if (this.channels.has(trackId)) {
      return this.channels.get(trackId);
    }

    // 1. Equalizer Nodes (3-Band)
    const eqLow = this.ctx.createBiquadFilter();
    eqLow.type = "lowshelf";
    eqLow.frequency.value = 120;
    eqLow.gain.value = 0;

    const eqMid = this.ctx.createBiquadFilter();
    eqMid.type = "peaking";
    eqMid.frequency.value = 1200;
    eqMid.Q.value = 1.2;
    eqMid.gain.value = 0;

    const eqHigh = this.ctx.createBiquadFilter();
    eqHigh.type = "highshelf";
    eqHigh.frequency.value = 6500;
    eqHigh.gain.value = 0;

    eqLow.connect(eqMid);
    eqMid.connect(eqHigh);

    // 2. Channel Insert EFX Routing
    const efxInput = this.ctx.createGain();
    const dryGain = this.ctx.createGain();
    const wetGain = this.ctx.createGain();
    const efxOutput = this.ctx.createGain();

    dryGain.gain.value = 1.0;
    wetGain.gain.value = 0.0;

    eqHigh.connect(efxInput);
    efxInput.connect(dryGain);
    dryGain.connect(efxOutput);
    wetGain.connect(efxOutput);

    // 3. Stereo Panner
    let panner = null;
    if (this.ctx.createStereoPanner) {
      panner = this.ctx.createStereoPanner();
      panner.pan.value = 0;
      efxOutput.connect(panner);
    }

    // 4. Volume Fader
    const fader = this.ctx.createGain();
    fader.gain.value = 1.0;

    if (panner) {
      panner.connect(fader);
    } else {
      efxOutput.connect(fader);
    }
    fader.connect(this.masterInput || this.masterBus);

    // 5. Szintetizátor Csatorna Lánc Végi Szűrője (Filter) és Arpeggiator
    const isSynth = trackId.startsWith("synth") || DEFAULT_SYNTH_TRACKS.some((t) => t.id === trackId);
    let voiceInputNode = eqLow;
    let filterNode = null;
    let filterDrive = null;
    const initialModelKey = trackId === "synth1" ? "acid303" : (trackId === "synth2" ? "juno" : "pluck");
    const initialModel = SYNTH_MODELS[initialModelKey] || SYNTH_MODELS.acid303;

    if (isSynth) {
      filterDrive = this.ctx.createWaveShaper();
      filterDrive.curve = this.makeDistortionCurve(initialModel.defaultDrive || 0.1);

      filterNode = this.ctx.createBiquadFilter();
      filterNode.type = initialModel.defaultFilterType || "lowpass";
      filterNode.frequency.value = initialModel.defaultCutoff || 1200;
      filterNode.Q.value = initialModel.defaultResonance || 4.0;

      filterDrive.connect(filterNode);
      filterNode.connect(eqLow);
      voiceInputNode = filterDrive;
    }

    const channel = {
      trackId,
      isSynth,
      // Audio nodes
      voiceInputNode,
      filterNode,
      filterDrive,
      eq: { low: eqLow, mid: eqMid, high: eqHigh },
      efx: {
        type: "none",
        dryWet: 0,
        param1: 0.5,
        param2: 0.5,
        tempoSync: false,
        syncDivision: "1/8",
        input: efxInput,
        dryGain,
        wetGain,
        output: efxOutput,
        activeNodes: []
      },
      panner,
      fader,

      // State parameters
      volume: isSynth ? 0.85 : 1.0,
      pan: 0,
      muted: false,
      soloed: false,

      // Drum voice synthesis parameters
      voiceParams: {
        tune: 0,       // semitones (-12 .. +12)
        decay: 1.0,    // multiplier (0.1 .. 3.0)
        tone: 1.0,     // brightness/filter (0.2 .. 3.0)
        snap: 1.0,     // attack punch / noise mix (0.0 .. 2.0)
        attack: 0.003, // transient attack time (0.001 .. 0.05)
        character: 1.0 // extra body / sub / character (0.0 .. 2.0)
      },

      // Szintetizátor Modell és Paraméterek
      synthModelKey: initialModelKey,
      synthParams: { ...initialModel },

      // Szűrő (Filter a lánc végén)
      filter: {
        type: initialModel.defaultFilterType || "lowpass",
        cutoff: initialModel.defaultCutoff || 1200,
        resonance: initialModel.defaultResonance || 4.0,
        envMod: initialModel.defaultEnvMod !== undefined ? initialModel.defaultEnvMod : 0.5,
        attack: initialModel.defaultAttack || 0.01,
        decay: initialModel.defaultDecay || 0.35,
        sustain: initialModel.defaultSustain !== undefined ? initialModel.defaultSustain : 0.2,
        release: initialModel.defaultRelease || 0.25,
        drive: initialModel.defaultDrive || 0.1
      },

      // Kapcsolható és Paraméterezhető Arpeggiator
      arpeggiator: {
        enabled: false,
        rate: "1/16",
        mode: "up",
        octaves: 2,
        gate: 0.75,
        pattern: "octaves"
      }
    };

    this.channels.set(trackId, channel);
    return channel;
  }

  // --- Voice Parameter Controls ---
  setVoiceParam(trackId, paramName, value) {
    const ch = this.getOrCreateChannel(trackId);
    ch.voiceParams[paramName] = Number(value);
  }

  getVoiceParams(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    return { ...ch.voiceParams };
  }

  // --- 3-Band Equalizer Controls ---
  setChannelEq(trackId, band, gainDb, freq, q) {
    this.ensureContext();
    const ch = this.getOrCreateChannel(trackId);
    const now = this.ctx ? this.ctx.currentTime : 0;
    if (band === "low") {
      if (gainDb !== undefined && gainDb !== null) {
        if (this.ctx) {
          try {
            ch.eq.low.gain.cancelScheduledValues(now);
            ch.eq.low.gain.setValueAtTime(Number(gainDb), now);
          } catch (_) {}
        }
        ch.eq.low.gain.value = Number(gainDb);
      }
      if (freq !== undefined && freq !== null) {
        if (this.ctx) {
          try {
            ch.eq.low.frequency.cancelScheduledValues(now);
            ch.eq.low.frequency.setValueAtTime(Number(freq), now);
          } catch (_) {}
        }
        ch.eq.low.frequency.value = Number(freq);
      }
    } else if (band === "mid") {
      if (gainDb !== undefined && gainDb !== null) {
        if (this.ctx) {
          try {
            ch.eq.mid.gain.cancelScheduledValues(now);
            ch.eq.mid.gain.setValueAtTime(Number(gainDb), now);
          } catch (_) {}
        }
        ch.eq.mid.gain.value = Number(gainDb);
      }
      if (freq !== undefined && freq !== null) {
        if (this.ctx) {
          try {
            ch.eq.mid.frequency.cancelScheduledValues(now);
            ch.eq.mid.frequency.setValueAtTime(Number(freq), now);
          } catch (_) {}
        }
        ch.eq.mid.frequency.value = Number(freq);
      }
      if (q !== undefined && q !== null) {
        if (this.ctx) {
          try {
            ch.eq.mid.Q.cancelScheduledValues(now);
            ch.eq.mid.Q.setValueAtTime(Number(q), now);
          } catch (_) {}
        }
        ch.eq.mid.Q.value = Number(q);
      }
    } else if (band === "high") {
      if (gainDb !== undefined && gainDb !== null) {
        if (this.ctx) {
          try {
            ch.eq.high.gain.cancelScheduledValues(now);
            ch.eq.high.gain.setValueAtTime(Number(gainDb), now);
          } catch (_) {}
        }
        ch.eq.high.gain.value = Number(gainDb);
      }
      if (freq !== undefined && freq !== null) {
        if (this.ctx) {
          try {
            ch.eq.high.frequency.cancelScheduledValues(now);
            ch.eq.high.frequency.setValueAtTime(Number(freq), now);
          } catch (_) {}
        }
        ch.eq.high.frequency.value = Number(freq);
      }
    }
  }

  getChannelEq(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    return {
      lowGain: ch.eq.low.gain.value,
      lowFreq: ch.eq.low.frequency.value,
      midGain: ch.eq.mid.gain.value,
      midFreq: ch.eq.mid.frequency.value,
      midQ: ch.eq.mid.Q.value,
      highGain: ch.eq.high.gain.value,
      highFreq: ch.eq.high.frequency.value
    };
  }

  // --- Channel Insert Strudel EFX Routing ---
  setChannelEfxType(trackId, type) {
    this.ensureContext();
    const ch = this.getOrCreateChannel(trackId);
    if (ch.efx.type === type) return;

    // Disconnect old effect nodes
    ch.efx.activeNodes.forEach(node => {
      try { node.disconnect(); } catch (e) {}
    });
    ch.efx.activeNodes = [];

    ch.efx.type = type;
    if (type !== "none" && ch.efx.dryWet < 0.05) {
      ch.efx.dryWet = (type === "reverb" || type === "delay") ? 0.35 : 1.0;
    }
    this.buildChannelEfxChain(ch);
  }

  setChannelEfxParams(trackId, { dryWet, param1, param2, tempoSync, syncDivision }) {
    this.ensureContext();
    const ch = this.getOrCreateChannel(trackId);
    if (dryWet !== undefined) ch.efx.dryWet = Math.max(0, Math.min(1, Number(dryWet)));
    if (param1 !== undefined) ch.efx.param1 = Math.max(0, Math.min(1, Number(param1)));
    if (param2 !== undefined) ch.efx.param2 = Math.max(0, Math.min(1, Number(param2)));
    if (tempoSync !== undefined) ch.efx.tempoSync = Boolean(tempoSync);
    if (syncDivision !== undefined) ch.efx.syncDivision = String(syncDivision);

    // Update Dry/Wet crossfade
    const now = this.ctx ? this.ctx.currentTime : 0;
    if (this.ctx) {
      try {
        ch.efx.wetGain.gain.cancelScheduledValues(now);
        ch.efx.wetGain.gain.setValueAtTime(ch.efx.dryWet, now);
        ch.efx.dryGain.gain.cancelScheduledValues(now);
        ch.efx.dryGain.gain.setValueAtTime(1.0 - ch.efx.dryWet, now);
      } catch (_) {}
    }
    ch.efx.wetGain.gain.value = ch.efx.dryWet;
    ch.efx.dryGain.gain.value = 1.0 - ch.efx.dryWet;

    this.updateChannelEfxNodeParams(ch);
  }

  getChannelEfx(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    return {
      type: ch.efx.type,
      dryWet: ch.efx.dryWet,
      param1: ch.efx.param1,
      param2: ch.efx.param2,
      tempoSync: ch.efx.tempoSync,
      syncDivision: ch.efx.syncDivision
    };
  }

  buildChannelEfxChain(ch) {
    this.ensureContext();
    const now = this.ctx ? this.ctx.currentTime : 0;
    const type = ch.efx.type;

    if (type === "none") {
      if (this.ctx) {
        try {
          ch.efx.wetGain.gain.setValueAtTime(0, now);
          ch.efx.dryGain.gain.setValueAtTime(1, now);
        } catch (_) {}
      }
      ch.efx.wetGain.gain.value = 0;
      ch.efx.dryGain.gain.value = 1;
      return;
    }

    if (this.ctx) {
      try {
        ch.efx.wetGain.gain.setValueAtTime(ch.efx.dryWet, now);
        ch.efx.dryGain.gain.setValueAtTime(1.0 - ch.efx.dryWet, now);
      } catch (_) {}
    }
    ch.efx.wetGain.gain.value = ch.efx.dryWet;
    ch.efx.dryGain.gain.value = 1.0 - ch.efx.dryWet;

    switch (type) {
      case "lpf": {
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        ch.efx.input.connect(filter);
        filter.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [filter];
        break;
      }
      case "hpf": {
        const filter = this.ctx.createBiquadFilter();
        filter.type = "highpass";
        ch.efx.input.connect(filter);
        filter.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [filter];
        break;
      }
      case "bpf": {
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        ch.efx.input.connect(filter);
        filter.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [filter];
        break;
      }
      case "distort": {
        const shaper = this.ctx.createWaveShaper();
        shaper.oversample = "4x";
        ch.efx.input.connect(shaper);
        shaper.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [shaper];
        break;
      }
      case "delay": {
        const delay = this.ctx.createDelay(1.5);
        const fb = this.ctx.createGain();
        ch.efx.input.connect(delay);
        delay.connect(fb);
        fb.connect(delay);
        delay.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [delay, fb];
        break;
      }
      case "reverb": {
        const conv = this.ctx.createConvolver();
        conv.buffer = this.reverbBuffer;
        ch.efx.input.connect(conv);
        conv.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [conv];
        break;
      }
      case "tremolo": {
        const tremoloGain = this.ctx.createGain();
        const lfo = this.ctx.createOscillator();
        const lfoAmp = this.ctx.createGain();

        lfo.type = "sine";
        lfo.connect(lfoAmp);
        lfoAmp.connect(tremoloGain.gain);
        lfo.start(now);

        ch.efx.input.connect(tremoloGain);
        tremoloGain.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [tremoloGain, lfo, lfoAmp];
        break;
      }
      case "crush": {
        const crushShaper = this.ctx.createWaveShaper();
        ch.efx.input.connect(crushShaper);
        crushShaper.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [crushShaper];
        break;
      }
      case "flanger": {
        const delay = this.ctx.createDelay(0.05);
        delay.delayTime.setValueAtTime(0.003, now);

        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.setValueAtTime(1.2, now);
        lfoGain.gain.setValueAtTime(0.002, now);
        lfo.connect(lfoGain);
        lfoGain.connect(delay.delayTime);
        lfo.start(now);

        const fb = this.ctx.createGain();
        fb.gain.setValueAtTime(0.5, now);
        delay.connect(fb);
        fb.connect(delay);

        ch.efx.input.connect(delay);
        delay.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [delay, lfo, lfoGain, fb];
        break;
      }
      case "phaser": {
        const ap1 = this.ctx.createBiquadFilter();
        const ap2 = this.ctx.createBiquadFilter();
        ap1.type = "allpass";
        ap2.type = "allpass";
        ap1.frequency.setValueAtTime(1000, now);
        ap2.frequency.setValueAtTime(1500, now);

        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.setValueAtTime(0.8, now);
        lfoGain.gain.setValueAtTime(600, now);
        lfo.connect(lfoGain);
        lfoGain.connect(ap1.frequency);
        lfoGain.connect(ap2.frequency);
        lfo.start(now);

        ch.efx.input.connect(ap1);
        ap1.connect(ap2);
        ap2.connect(ch.efx.wetGain);
        ch.efx.activeNodes = [ap1, ap2, lfo, lfoGain];
        break;
      }
    }

    this.updateChannelEfxNodeParams(ch);
  }

  updateChannelEfxNodeParams(ch) {
    const now = this.ctx.currentTime;
    const p1 = ch.efx.param1;
    const p2 = ch.efx.param2;

    // Tempo Sync időzítés ritmusérték alapján
    let syncTimeSec = 0.25;
    if (ch.efx.tempoSync) {
      const divItem = TEMPO_SYNC_DIVISIONS.find((d) => d.id === ch.efx.syncDivision) || TEMPO_SYNC_DIVISIONS[7]; // 1/8 default
      const quarterSec = 60 / (this.bpm || 124);
      syncTimeSec = quarterSec * divItem.factor;
    }

    switch (ch.efx.type) {
      case "lpf":
        if (ch.efx.activeNodes[0]) {
          const cutoff = 100 + Math.pow(p1, 2) * 15900;
          const q = 0.5 + p2 * 11.5;
          ch.efx.activeNodes[0].frequency.setValueAtTime(cutoff, now);
          ch.efx.activeNodes[0].Q.setValueAtTime(q, now);
        }
        break;
      case "hpf":
        if (ch.efx.activeNodes[0]) {
          const cutoff = 40 + Math.pow(p1, 2) * 5960;
          const q = 0.5 + p2 * 9.5;
          ch.efx.activeNodes[0].frequency.setValueAtTime(cutoff, now);
          ch.efx.activeNodes[0].Q.setValueAtTime(q, now);
        }
        break;
      case "bpf":
        if (ch.efx.activeNodes[0]) {
          const freq = 200 + Math.pow(p1, 2) * 7800;
          const q = 0.5 + p2 * 7.5;
          ch.efx.activeNodes[0].frequency.setValueAtTime(freq, now);
          ch.efx.activeNodes[0].Q.setValueAtTime(q, now);
        }
        break;
      case "distort":
        if (ch.efx.activeNodes[0]) {
          ch.efx.activeNodes[0].curve = this.makeDistortionCurve(p1);
        }
        break;
      case "delay":
        if (ch.efx.activeNodes[0] && ch.efx.activeNodes[1]) {
          const time = ch.efx.tempoSync ? Math.min(1.45, syncTimeSec) : (0.03 + p1 * 0.77);
          const fb = p2 * 0.85;
          ch.efx.activeNodes[0].delayTime.setValueAtTime(time, now);
          ch.efx.activeNodes[1].gain.setValueAtTime(fb, now);
        }
        break;
      case "tremolo":
        if (ch.efx.activeNodes[0] && ch.efx.activeNodes[1] && ch.efx.activeNodes[2]) {
          const rate = ch.efx.tempoSync ? Math.min(25, Math.max(0.1, 1 / syncTimeSec)) : (0.5 + p1 * 15.5);
          const depth = p2 * 0.5;
          ch.efx.activeNodes[0].gain.setValueAtTime(1.0 - depth, now);
          ch.efx.activeNodes[1].frequency.setValueAtTime(rate, now);
          ch.efx.activeNodes[2].gain.setValueAtTime(depth, now);
        }
        break;
      case "crush":
        if (ch.efx.activeNodes[0]) {
          const steps = Math.max(3, Math.round(32 - p1 * 28));
          const curve = new Float32Array(1024);
          for (let i = 0; i < 1024; i++) {
            const x = (i / 1024) * 2 - 1;
            curve[i] = Math.round(x * steps) / steps;
          }
          ch.efx.activeNodes[0].curve = curve;
        }
        break;
      case "flanger":
        if (ch.efx.activeNodes[1] && ch.efx.activeNodes[3]) {
          const rate = ch.efx.tempoSync ? Math.min(12, Math.max(0.05, 1 / (syncTimeSec * 2))) : (0.1 + p1 * 7.9);
          const fb = p2 * 0.88;
          ch.efx.activeNodes[1].frequency.setValueAtTime(rate, now);
          ch.efx.activeNodes[3].gain.setValueAtTime(fb, now);
        }
        break;
      case "phaser":
        if (ch.efx.activeNodes[2] && ch.efx.activeNodes[3]) {
          const rate = ch.efx.tempoSync ? Math.min(8, Math.max(0.05, 1 / (syncTimeSec * 2))) : (0.1 + p1 * 5.9);
          const depth = 200 + p2 * 1200;
          ch.efx.activeNodes[2].frequency.setValueAtTime(rate, now);
          ch.efx.activeNodes[3].gain.setValueAtTime(depth, now);
        }
        break;
    }
  }

  getTrackVolume(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    return ch.volume;
  }

  getTrackPan(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    return ch.pan;
  }

  getTrackMute(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    return ch.muted;
  }

  getTrackSolo(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    return ch.soloed;
  }

  isAnyTrackSoloed() {
    for (const ch of this.channels.values()) {
      if (ch.soloed) return true;
    }
    return false;
  }

  // --- Mixer Fader, Pan & Mute/Solo Controls ---
  setTrackVolume(trackId, vol) {
    this.ensureContext();
    const ch = this.getOrCreateChannel(trackId);
    ch.volume = Math.max(0, Math.min(1.5, Number(vol)));
    this.updateChannelGains();
  }

  setTrackPan(trackId, pan) {
    this.ensureContext();
    const ch = this.getOrCreateChannel(trackId);
    ch.pan = Math.max(-1, Math.min(1, Number(pan)));
    if (ch.panner) {
      const now = this.ctx ? this.ctx.currentTime : 0;
      if (this.ctx) {
        try {
          ch.panner.pan.cancelScheduledValues(now);
          ch.panner.pan.setValueAtTime(ch.pan, now);
        } catch (_) {}
      }
      ch.panner.pan.value = ch.pan;
    }
  }

  setTrackMute(trackId, isMuted) {
    this.ensureContext();
    const ch = this.getOrCreateChannel(trackId);
    ch.muted = Boolean(isMuted);
    this.updateChannelGains();
  }

  setTrackSolo(trackId, isSoloed) {
    this.ensureContext();
    const ch = this.getOrCreateChannel(trackId);
    ch.soloed = Boolean(isSoloed);
    this.updateChannelGains();
  }

  updateChannelGains() {
    this.ensureContext();
    const anySolo = this.isAnyTrackSoloed();
    const now = this.ctx ? this.ctx.currentTime : 0;

    for (const ch of this.channels.values()) {
      let active = true;
      if (ch.muted) active = false;
      if (anySolo && !ch.soloed) active = false;

      const targetGain = active ? ch.volume : 0;
      if (ch.fader && ch.fader.gain) {
        if (this.ctx) {
          try {
            ch.fader.gain.cancelScheduledValues(now);
            ch.fader.gain.setValueAtTime(targetGain, now);
          } catch (_) {}
        }
        ch.fader.gain.value = targetGain;
      }
    }

    // Master bus kimeneti fader és némítás érvényesítése
    if (this.masterChannel && this.masterChannel.fader) {
      const mActive = !this.masterChannel.muted;
      const mTarget = mActive ? this.masterChannel.volume : 0;
      if (this.ctx) {
        try {
          this.masterChannel.fader.gain.cancelScheduledValues(now);
          this.masterChannel.fader.gain.setValueAtTime(mTarget, now);
        } catch (_) {}
      }
      this.masterChannel.fader.gain.value = mTarget;
    }
  }

  // --- Szintetizátor Vezérlési Metódusok ---
  setSynthModel(trackId, modelKey) {
    const ch = this.getOrCreateChannel(trackId);
    if (!ch || !ch.isSynth) return;
    if (SYNTH_MODELS[modelKey]) {
      ch.synthModelKey = modelKey;
      ch.synthParams = { ...SYNTH_MODELS[modelKey] };
      ch.filter.type = ch.synthParams.defaultFilterType || "lowpass";
      ch.filter.cutoff = ch.synthParams.defaultCutoff || 1200;
      ch.filter.resonance = ch.synthParams.defaultResonance || 4.0;
      ch.filter.envMod = ch.synthParams.defaultEnvMod !== undefined ? ch.synthParams.defaultEnvMod : 0.5;
      ch.filter.drive = ch.synthParams.defaultDrive || 0.1;
      if (ch.filterNode) {
        ch.filterNode.type = ch.filter.type;
        ch.filterNode.frequency.value = ch.filter.cutoff;
        ch.filterNode.Q.value = ch.filter.resonance;
      }
      if (ch.filterDrive) {
        ch.filterDrive.curve = this.makeDistortionCurve(ch.filter.drive);
      }
    }
  }

  setSynthParam(trackId, paramKey, val) {
    const ch = this.getOrCreateChannel(trackId);
    if (!ch || !ch.isSynth) return;
    ch.synthParams[paramKey] = val;
  }

  setArpParam(trackId, paramKey, val) {
    const ch = this.getOrCreateChannel(trackId);
    if (!ch || !ch.isSynth) return;
    ch.arpeggiator[paramKey] = val;
  }

  setFilterParam(trackId, paramKey, val) {
    const ch = this.getOrCreateChannel(trackId);
    if (!ch || !ch.isSynth) return;
    ch.filter[paramKey] = val;
    if (ch.filterNode) {
      if (paramKey === "cutoff") ch.filterNode.frequency.value = Number(val);
      if (paramKey === "resonance") ch.filterNode.Q.value = Number(val);
      if (paramKey === "type") ch.filterNode.type = val;
    }
    if (ch.filterDrive && paramKey === "drive") {
      ch.filterDrive.curve = this.makeDistortionCurve(Number(val));
    }
  }

  getSynthSettings(trackId) {
    const ch = this.getOrCreateChannel(trackId);
    if (!ch || !ch.isSynth) return null;
    return {
      modelKey: ch.synthModelKey,
      synthParams: ch.synthParams,
      arpeggiator: ch.arpeggiator,
      filter: ch.filter
    };
  }

  // --- Szintetizátor Hang Megszólaltatása Arpeggiatorral & Filterrel ---
  triggerSynth(trackId, midiNote = 60, velocity = 95, stepParams = null, delaySec = 0, stepDurationMs = 125) {
    this.ensureContext();
    if (!this.ctx) return;
    const ch = this.getOrCreateChannel(trackId);
    if (!ch || !ch.isSynth) return;
    if (ch.muted) return;
    if (this.isAnyTrackSoloed() && !ch.soloed) return;

    const arp = ch.arpeggiator;
    const audioStartTime = this.ctx.currentTime + Math.max(0, delaySec || 0);

    if (arp && arp.enabled) {
      // Arpeggiator aktív: generáljuk az arpeggiált hangok listáját
      const patternDef = ARP_PATTERNS.find((p) => p.id === arp.pattern) || ARP_PATTERNS[0];
      const intervals = patternDef.intervals || [0];
      const numOctaves = Math.max(1, Math.min(4, Number(arp.octaves) || 1));

      const arpNotes = [];
      for (let oct = 0; oct < numOctaves; oct++) {
        intervals.forEach((iv) => {
          const n = Number(midiNote) + iv + oct * 12;
          if (n >= 12 && n <= 127) arpNotes.push(n);
        });
      }

      let sequence = [...arpNotes];
      if (arp.mode === "down") {
        sequence.reverse();
      } else if (arp.mode === "updown") {
        sequence = [...sequence, ...[...sequence].reverse().slice(1, -1)];
      } else if (arp.mode === "downup") {
        const rev = [...sequence].reverse();
        sequence = [...rev, ...sequence.slice(1, -1)];
      } else if (arp.mode === "random") {
        sequence = sequence.sort(() => Math.random() - 0.5);
      }

      if (sequence.length === 0) sequence = [midiNote];

      const rateDef = ARP_RATES.find((r) => r.id === arp.rate) || ARP_RATES[2]; // 1/16
      const subStepSec = (stepDurationMs / 1000) * (rateDef.factor / 0.25);
      const noteDurSec = Math.max(0.04, subStepSec * (arp.gate || 0.75));

      if (arp.mode === "chord") {
        sequence.forEach((n) => {
          this.playSynthVoice(ch, n, velocity, stepParams, audioStartTime, noteDurSec);
        });
      } else {
        const totalSubs = Math.max(1, Math.floor((stepDurationMs / 1000) / subStepSec));
        for (let i = 0; i < totalSubs; i++) {
          const noteToPlay = sequence[i % sequence.length];
          const noteTime = audioStartTime + i * subStepSec;
          this.playSynthVoice(ch, noteToPlay, velocity, stepParams, noteTime, noteDurSec);
        }
      }
    } else {
      // Normál hang leütés arpeggiator nélkül
      const noteDurSec = Math.max(0.08, (stepDurationMs / 1000) * 0.85);
      this.playSynthVoice(ch, midiNote, velocity, stepParams, audioStartTime, noteDurSec);
    }
  }

  // --- Szintetizátor Hanggenerátor (TB-303, Juno, DX7, Chiptune, Pluck) ---
  playSynthVoice(ch, midiNote, velocity, stepParams, time, durationSec) {
    if (!this.ctx) return;
    if (ch.muted) return;
    if (this.isAnyTrackSoloed() && !ch.soloed) return;
    const gainFactor = Math.max(0.01, Math.min(1.0, velocity / 127));
    const model = ch.synthParams;
    const filter = ch.filter;

    // P-Lock felülbírálások a lépésből
    const pCutoff = (stepParams && stepParams.cutoff !== undefined) ? stepParams.cutoff : filter.cutoff;
    const pRes = (stepParams && stepParams.resonance !== undefined) ? stepParams.resonance : filter.resonance;
    const pDecay = (stepParams && stepParams.decay !== undefined) ? stepParams.decay : (model.defaultDecay || 0.3);

    const baseFreq = midiToFreq(midiNote + (model.defaultOctave || 0) * 12);
    const dest = ch.voiceInputNode;

    // 1. Szűrő (Filter a lánc végén) burkológörbe modulációja
    if (ch.filterNode) {
      ch.filterNode.type = filter.type || "lowpass";
      ch.filterNode.Q.setValueAtTime(pRes, time);
      if (ch.filterDrive) {
        ch.filterDrive.curve = this.makeDistortionCurve(filter.drive || 0.1);
      }

      const envMod = filter.envMod !== undefined ? filter.envMod : 0.5;
      const targetPeakCutoff = Math.max(20, Math.min(20000, pCutoff * Math.pow(2, envMod * 3.5)));
      const filterAttack = filter.attack || 0.01;
      const filterDecay = filter.decay || 0.3;
      const filterSustain = filter.sustain !== undefined ? filter.sustain : 0.2;
      const filterSustainCutoff = pCutoff + (targetPeakCutoff - pCutoff) * filterSustain;

      ch.filterNode.frequency.cancelScheduledValues(time);
      ch.filterNode.frequency.setValueAtTime(pCutoff, time);
      ch.filterNode.frequency.linearRampToValueAtTime(targetPeakCutoff, time + filterAttack);
      ch.filterNode.frequency.exponentialRampToValueAtTime(Math.max(20, filterSustainCutoff), time + filterAttack + filterDecay);
    }

    // 2. Hangmotor indítása a modell alapján
    switch (ch.synthModelKey) {
      case "acid303": {
        // Roland TB-303 Acid Bass
        const osc = this.ctx.createOscillator();
        osc.type = model.defaultWave || "sawtooth";
        osc.frequency.setValueAtTime(baseFreq, time);

        const vca = this.ctx.createGain();
        vca.gain.setValueAtTime(0.85 * gainFactor, time);
        vca.gain.exponentialRampToValueAtTime(0.001, time + durationSec * (pDecay / 0.28));

        osc.connect(vca);
        vca.connect(dest);
        osc.start(time);
        osc.stop(time + durationSec + 0.05);
        break;
      }
      case "juno": {
        // Roland Juno Poly Lead / Pad (Dual Osc + Sub)
        const osc1 = this.ctx.createOscillator();
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(baseFreq, time);

        const osc2 = this.ctx.createOscillator();
        osc2.type = "square";
        const detuneCents = model.defaultDetune || 8;
        osc2.frequency.setValueAtTime(baseFreq * Math.pow(2, detuneCents / 1200), time);

        const subOsc = this.ctx.createOscillator();
        subOsc.type = "square";
        subOsc.frequency.setValueAtTime(baseFreq * 0.5, time);

        const mix = this.ctx.createGain();
        mix.gain.setValueAtTime(0.55 * gainFactor, time);
        mix.gain.exponentialRampToValueAtTime(0.001, time + durationSec + 0.1);

        osc1.connect(mix);
        osc2.connect(mix);
        subOsc.connect(mix);
        mix.connect(dest);

        osc1.start(time);
        osc2.start(time);
        subOsc.start(time);
        osc1.stop(time + durationSec + 0.15);
        osc2.stop(time + durationSec + 0.15);
        subOsc.stop(time + durationSec + 0.15);
        break;
      }
      case "dx7": {
        // Yamaha DX7 FM Digital (Carrier + Modulator)
        const carrier = this.ctx.createOscillator();
        carrier.type = "sine";
        carrier.frequency.setValueAtTime(baseFreq, time);

        const modulator = this.ctx.createOscillator();
        modulator.type = "sine";
        const ratio = model.defaultFmRatio || 2.0;
        modulator.frequency.setValueAtTime(baseFreq * ratio, time);

        const modGain = this.ctx.createGain();
        const index = (model.defaultFmIndex || 35) * baseFreq * 0.05;
        modGain.gain.setValueAtTime(index, time);
        modGain.gain.exponentialRampToValueAtTime(1.0, time + durationSec * 0.8);

        modulator.connect(modGain);
        modGain.connect(carrier.frequency);

        const vca = this.ctx.createGain();
        vca.gain.setValueAtTime(0.85 * gainFactor, time);
        vca.gain.exponentialRampToValueAtTime(0.001, time + durationSec);

        carrier.connect(vca);
        vca.connect(dest);

        modulator.start(time);
        carrier.start(time);
        modulator.stop(time + durationSec + 0.05);
        carrier.stop(time + durationSec + 0.05);
        break;
      }
      case "chiptune": {
        // 8-Bit Retro Chiptune
        const osc = this.ctx.createOscillator();
        osc.type = "square";
        osc.frequency.setValueAtTime(baseFreq * 1.5, time);
        osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.015);

        const vca = this.ctx.createGain();
        vca.gain.setValueAtTime(0.7 * gainFactor, time);
        vca.gain.exponentialRampToValueAtTime(0.001, time + Math.min(durationSec, 0.25));

        osc.connect(vca);
        vca.connect(dest);
        osc.start(time);
        osc.stop(time + durationSec + 0.05);
        break;
      }
      case "pluck":
      default: {
        // Acoustic / Glass Pluck
        if (!this.noiseBuffer && this.ctx) {
          this.noiseBuffer = this.createNoiseBuffer();
        }
        const osc = this.ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(baseFreq, time);

        if (this.noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this.noiseBuffer;
          const noiseFilter = this.ctx.createBiquadFilter();
          noiseFilter.type = "bandpass";
          noiseFilter.frequency.setValueAtTime(baseFreq * 2, time);
          noiseFilter.Q.setValueAtTime(3.0, time);

          const noiseGain = this.ctx.createGain();
          noiseGain.gain.setValueAtTime(0.6 * gainFactor, time);
          noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);

          noise.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          noiseGain.connect(dest);

          noise.start(time);
          noise.stop(time + 0.03);
        }

        const vca = this.ctx.createGain();
        vca.gain.setValueAtTime(0.9 * gainFactor, time);
        const dur = Math.max(0.15, durationSec * 1.5);
        vca.gain.exponentialRampToValueAtTime(0.001, time + dur);

        osc.connect(vca);
        vca.connect(dest);

        osc.start(time);
        osc.stop(time + dur + 0.05);
        break;
      }
    }
  }

  // --- Drum Voice Triggering with Sound-Shaping Parameters & Microtiming ---
  trigger(trackId, velocity = 95, profileKey = "tr808", stepVoiceParams = null, delaySec = 0, track = null) {
    this.ensureContext();
    if (!this.ctx) return;
    const ch = this.getOrCreateChannel(trackId);
    if (!ch) return;
    if (ch.muted) return;
    if (this.isAnyTrackSoloed() && !ch.soloed) return;

    const gainFactor = Math.max(0.01, Math.min(1.0, velocity / 127));
    const now = this.ctx.currentTime + Math.max(0, delaySec || 0);

    const vp = stepVoiceParams ? { ...ch.voiceParams, ...stepVoiceParams } : ch.voiceParams;
    const pitchRatio = Math.pow(2, (vp.tune || 0) / 12);
    const decayMod = Math.max(0.1, vp.decay || 1.0);
    const toneMod = Math.max(0.2, vp.tone || 1.0);
    const snapMod = Math.max(0.0, vp.snap || 1.0);
    const charMod = Math.max(0.0, vp.character !== undefined ? vp.character : 1.0);
    const attackTime = Math.max(0.001, vp.attack || 0.003);
    const dest = ch.voiceInputNode;

    // 1. Eredeti stúdió minőségű WAV hangminta lejátszása
    const trackObj = track || (ch ? ch.trackConfig : null);
    const strudelKey = (trackObj && trackObj.strudelKey) || (ch && ch.strudelKey);
    const variation = (trackObj && typeof trackObj.variation === "number") ? trackObj.variation : ((ch && typeof ch.variation === "number") ? ch.variation : 0);

    const sampleUrl = this.getSampleUrl(strudelKey, variation);
    if (sampleUrl) {
      const buffer = this.sampleBuffers.get(sampleUrl);
      if (buffer) {
        this.playSample(buffer, now, gainFactor, pitchRatio, decayMod, toneMod, snapMod, charMod, attackTime, dest);
        return;
      } else {
        // Ha még nincs a memóriában, aszinkron betöltjük és azonnal lejátsszuk
        this.loadSampleBuffer(sampleUrl).then((buf) => {
          if (buf) {
            this.playSample(buf, this.ctx.currentTime, gainFactor, pitchRatio, decayMod, toneMod, snapMod, charMod, attackTime, dest);
          }
        });
        return;
      }
    }

    // 2. Tartalék szintetizált dobsound (ha a minta nem található)
    const soundKey = (trackObj && trackObj.sound) ? trackObj.sound : (trackId.startsWith("drum") ? (
      trackId === "drum1" ? "bd" :
      trackId === "drum2" ? "sd" :
      trackId === "drum3" ? "hh" :
      trackId === "drum4" ? "oh" :
      trackId === "drum5" ? "cp" :
      trackId === "drum6" ? "lt" :
      trackId === "drum7" ? "ht" :
      trackId === "drum8" ? "rim" :
      trackId === "drum9" ? "cb" : "cr"
    ) : trackId);

    switch (soundKey) {
      case "drum1":
      case "bd":
        this.playKick(now, gainFactor, profileKey, pitchRatio, decayMod, toneMod, snapMod, charMod, dest);
        break;
      case "drum2":
      case "sd":
        this.playSnare(now, gainFactor, profileKey, pitchRatio, decayMod, toneMod, snapMod, charMod, dest);
        break;
      case "drum3":
      case "hh":
      case "ch":
        this.playHiHat(now, gainFactor, profileKey, false, pitchRatio, decayMod, toneMod, dest);
        break;
      case "drum4":
      case "oh":
        this.playHiHat(now, gainFactor, profileKey, true, pitchRatio, decayMod, toneMod, dest);
        break;
      case "drum5":
      case "cp":
        this.playClap(now, gainFactor, profileKey, pitchRatio, decayMod, toneMod, snapMod, dest);
        break;
      case "drum6":
      case "lt":
        this.playTom(now, gainFactor, 110 * pitchRatio, decayMod, dest);
        break;
      case "drum7":
      case "ht":
        this.playTom(now, gainFactor, 190 * pitchRatio, decayMod, dest);
        break;
      case "drum8":
      case "rim":
      case "claves":
        this.playRim(now, gainFactor, pitchRatio, decayMod, dest);
        break;
      case "drum9":
      case "cb":
      case "agogo_hi":
      case "agogo_lo":
        this.playCowbell(now, gainFactor, (soundKey === "agogo_hi" ? 820 : 540) * pitchRatio, decayMod, dest);
        break;
      case "drum10":
      case "cr":
      case "rd":
        this.playCymbal(now, gainFactor, soundKey !== "rd", decayMod, toneMod, dest);
        break;
      case "mt":
        this.playTom(now, gainFactor, 150 * pitchRatio, decayMod, dest);
        break;
      case "lconga":
      case "mconga":
      case "hconga":
      case "conga_open":
      case "conga_mute":
      case "bongo_hi":
      case "bongo_lo": {
        const baseF = soundKey.includes("hi") || soundKey.includes("mute") ? 360 : 220;
        this.playConga(now, gainFactor, baseF * pitchRatio, decayMod, dest);
        break;
      }
      case "maracas":
      case "sh":
      case "cabasa":
      case "quijada":
        this.playShaker(now, gainFactor, (soundKey === "quijada" ? 0.22 : 0.06) * decayMod, dest);
        break;
      case "tb":
      case "tambourine":
        this.playTambourine(now, gainFactor, decayMod, dest);
        break;
      case "synth1":
      case "synth2":
      case "laser":
        this.playSynthZap(now, gainFactor, (soundKey === "laser" ? 2400 : 900) * pitchRatio, decayMod, dest);
        break;
      default:
        this.playTom(now, gainFactor, 140 * pitchRatio, decayMod, dest);
        break;
    }
  }

  playKick(time, gainFactor, profileKey, pitchRatio, decayMod, toneMod, snapMod, charMod = 1.0, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    let startF = 145 * pitchRatio;
    let endF = 35 * pitchRatio;
    let dur = (0.45 * decayMod) * (0.8 + charMod * 0.2);

    if (profileKey === "tr909") {
      startF = 220 * pitchRatio;
      endF = 46 * pitchRatio;
      dur = (0.28 * decayMod) * (0.8 + charMod * 0.2);
    } else if (profileKey === "linndrum") {
      startF = 175 * pitchRatio;
      endF = 52 * pitchRatio;
      dur = (0.22 * decayMod) * (0.8 + charMod * 0.2);
    }

    osc.frequency.setValueAtTime(startF, time);
    osc.frequency.exponentialRampToValueAtTime(endF, time + dur * 0.85);

    gain.gain.setValueAtTime(1.15 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + dur + 0.02);

    // Optional click/snap transient
    if (snapMod > 0.2 && this.noiseBuffer) {
      const click = this.ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3200 * toneMod, time);
      const cGain = this.ctx.createGain();
      cGain.gain.setValueAtTime(0.4 * snapMod * gainFactor, time);
      cGain.gain.exponentialRampToValueAtTime(0.001, time + 0.015);
      click.connect(filter);
      filter.connect(cGain);
      cGain.connect(dest);
      click.start(time);
      click.stop(time + 0.02);
    }
  }

  playSnare(time, gainFactor, profileKey, pitchRatio, decayMod, toneMod, snapMod, charMod = 1.0, dest) {
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime((profileKey === "tr909" ? 230 : 185) * pitchRatio, time);
    osc.frequency.exponentialRampToValueAtTime(80 * pitchRatio, time + 0.12 * decayMod);
    oscGain.gain.setValueAtTime(0.65 * gainFactor * (0.7 + charMod * 0.3), time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.13 * decayMod);
    osc.connect(oscGain);
    oscGain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.14 * decayMod);

    if (this.noiseBuffer && snapMod > 0.05) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1400 * toneMod, time);
      const noiseGain = this.ctx.createGain();
      const nDur = 0.2 * decayMod;
      noiseGain.gain.setValueAtTime(0.85 * snapMod * gainFactor * (0.8 + charMod * 0.2), time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + nDur);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(dest);
      noise.start(time);
      noise.stop(time + nDur + 0.01);
    }
  }

  playHiHat(time, gainFactor, profileKey, isOpen, pitchRatio, decayMod, toneMod, dest) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    let decay = (isOpen ? 0.35 : 0.05) * decayMod;

    filter.type = "highpass";
    filter.frequency.setValueAtTime(Math.min(18000, 7500 * toneMod * pitchRatio), time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.65 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playClap(time, gainFactor, profileKey, pitchRatio, decayMod, toneMod, snapMod, dest) {
    if (!this.noiseBuffer) return;
    [0, 0.011, 0.024].forEach((delay) => {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1150 * toneMod * pitchRatio, time + delay);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.6 * snapMod * gainFactor, time + delay);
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
    filter.frequency.setValueAtTime(1150 * toneMod * pitchRatio, time + 0.035);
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

  playTom(time, gainFactor, baseFreq, decayMod, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const dur = 0.28 * decayMod;
    osc.frequency.setValueAtTime(baseFreq, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, time + dur * 0.88);
    gain.gain.setValueAtTime(0.85 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  playRim(time, gainFactor, pitchRatio, decayMod, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const dur = 0.045 * decayMod;
    osc.frequency.setValueAtTime(920 * pitchRatio, time);
    gain.gain.setValueAtTime(0.8 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  playCowbell(time, gainFactor, baseFreq, decayMod, dest) {
    const dur = 0.28 * decayMod;
    [baseFreq, baseFreq * 1.48].forEach((f) => {
      const osc = this.ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(f, time);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(f, time);
      filter.Q.setValueAtTime(4, time);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.38 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.01);
    });
  }

  playCymbal(time, gainFactor, isCrash, decayMod, toneMod, dest) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(4500 * toneMod, time);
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

  playConga(time, gainFactor, baseFreq, decayMod, dest) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    const dur = 0.22 * decayMod;
    osc.frequency.setValueAtTime(baseFreq, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.7, time + dur * 0.85);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  playShaker(time, gainFactor, decay, dest) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(6200, time);
    filter.Q.setValueAtTime(2.0, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.6 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playTambourine(time, gainFactor, decayMod, dest) {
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

  playSynthZap(time, gainFactor, startFreq, decayMod, dest) {
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    const dur = 0.25 * decayMod;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.12, time + dur * 0.88);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  // --- Mixer Állapot Exportálása & Importálása ---
  exportState() {
    const channelsState = {};
    for (const [id, ch] of this.channels.entries()) {
      channelsState[id] = {
        volume: ch.volume,
        pan: ch.pan,
        muted: ch.muted,
        soloed: ch.soloed,
        isSynth: Boolean(ch.isSynth),
        synthModelKey: ch.synthModelKey || null,
        synthParams: ch.synthParams ? { ...ch.synthParams } : null,
        filter: ch.filter ? { ...ch.filter } : null,
        arpeggiator: ch.arpeggiator ? { ...ch.arpeggiator } : null,
        voiceParams: { ...ch.voiceParams },
        eq: {
          lowGain: ch.eq.low.gain.value,
          lowFreq: ch.eq.low.frequency.value,
          midGain: ch.eq.mid.gain.value,
          midFreq: ch.eq.mid.frequency.value,
          highGain: ch.eq.high.gain.value,
          highFreq: ch.eq.high.frequency.value
        },
        efx: {
          type: ch.efx.type,
          dryWet: ch.efx.dryWet,
          param1: ch.efx.param1,
          param2: ch.efx.param2,
          tempoSync: ch.efx.tempoSync,
          syncDivision: ch.efx.syncDivision
        }
      };
    }

    const masterState = this.masterChannel ? {
      volume: this.masterChannel.volume,
      pan: this.masterChannel.pan,
      muted: this.masterChannel.muted,
      eq: {
        lowGain: this.masterChannel.eq.low.gain.value,
        lowFreq: this.masterChannel.eq.low.frequency.value,
        midGain: this.masterChannel.eq.mid.gain.value,
        midFreq: this.masterChannel.eq.mid.frequency.value,
        highGain: this.masterChannel.eq.high.gain.value,
        highFreq: this.masterChannel.eq.high.frequency.value
      },
      efx: {
        type: this.masterChannel.efx.type,
        dryWet: this.masterChannel.efx.dryWet,
        param1: this.masterChannel.efx.param1,
        param2: this.masterChannel.efx.param2,
        tempoSync: this.masterChannel.efx.tempoSync,
        syncDivision: this.masterChannel.efx.syncDivision
      }
    } : null;

    return { channels: channelsState, master: masterState };
  }

  importState(state) {
    if (!state) return;
    this.ensureContext();
    if (state.channels) {
      Object.entries(state.channels).forEach(([id, chState]) => {
        const ch = this.getOrCreateChannel(id);
        if (chState.volume !== undefined) ch.volume = chState.volume;
        if (chState.pan !== undefined) this.setTrackPan(id, chState.pan);
        if (chState.muted !== undefined) ch.muted = chState.muted;
        if (chState.soloed !== undefined) ch.soloed = chState.soloed;
        if (chState.voiceParams) Object.assign(ch.voiceParams, chState.voiceParams);
        if (chState.isSynth) {
          ch.isSynth = true;
          if (chState.synthModelKey) ch.synthModelKey = chState.synthModelKey;
          if (chState.synthParams) Object.assign(ch.synthParams, chState.synthParams);
          if (chState.filter) {
            Object.assign(ch.filter, chState.filter);
            if (ch.filterNode) {
              ch.filterNode.type = ch.filter.type || "lowpass";
              ch.filterNode.frequency.value = ch.filter.cutoff || 1200;
              ch.filterNode.Q.value = ch.filter.resonance || 4.0;
            }
            if (ch.filterDrive) {
              ch.filterDrive.curve = this.makeDistortionCurve(ch.filter.drive || 0.1);
            }
          }
          if (chState.arpeggiator) Object.assign(ch.arpeggiator, chState.arpeggiator);
        }
        if (chState.eq) {
          if (chState.eq.lowGain !== undefined) ch.eq.low.gain.value = chState.eq.lowGain;
          if (chState.eq.lowFreq !== undefined) ch.eq.low.frequency.value = chState.eq.lowFreq;
          if (chState.eq.midGain !== undefined) ch.eq.mid.gain.value = chState.eq.midGain;
          if (chState.eq.midFreq !== undefined) ch.eq.mid.frequency.value = chState.eq.midFreq;
          if (chState.eq.highGain !== undefined) ch.eq.high.gain.value = chState.eq.highGain;
          if (chState.eq.highFreq !== undefined) ch.eq.high.frequency.value = chState.eq.highFreq;
        }
        if (chState.efx) {
          this.setChannelEfxType(id, chState.efx.type);
          this.setChannelEfxParams(id, chState.efx);
        }
      });
    }

    if (state.master && this.masterChannel) {
      if (state.master.volume !== undefined) this.masterChannel.volume = state.master.volume;
      if (state.master.pan !== undefined) this.setTrackPan("master", state.master.pan);
      if (state.master.muted !== undefined) this.masterChannel.muted = state.master.muted;
      if (state.master.eq) {
        if (state.master.eq.lowGain !== undefined) this.masterChannel.eq.low.gain.value = state.master.eq.lowGain;
        if (state.master.eq.lowFreq !== undefined) this.masterChannel.eq.low.frequency.value = state.master.eq.lowFreq;
        if (state.master.eq.midGain !== undefined) this.masterChannel.eq.mid.gain.value = state.master.eq.midGain;
        if (state.master.eq.midFreq !== undefined) this.masterChannel.eq.mid.frequency.value = state.master.eq.midFreq;
        if (state.master.eq.highGain !== undefined) this.masterChannel.eq.high.gain.value = state.master.eq.highGain;
        if (state.master.eq.highFreq !== undefined) this.masterChannel.eq.high.frequency.value = state.master.eq.highFreq;
      }
      if (state.master.efx) {
        this.setChannelEfxType("master", state.master.efx.type);
        this.setChannelEfxParams("master", state.master.efx);
      }
    }
    this.updateChannelGains();
  }
}
