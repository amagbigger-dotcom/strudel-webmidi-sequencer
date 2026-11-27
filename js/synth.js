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
      case "bd": this.playKick(now, gainFactor, profileKey); break;
      case "sd": this.playSnare(now, gainFactor, profileKey); break;
      case "hh": this.playHiHat(now, gainFactor, profileKey, false); break;
      case "oh": this.playHiHat(now, gainFactor, profileKey, true); break;
      case "cp": this.playClap(now, gainFactor, profileKey); break;
      case "lt": this.playTom(now, gainFactor, profileKey, true); break;
      case "ht": this.playTom(now, gainFactor, profileKey, false); break;
      case "rim": this.playRim(now, gainFactor, profileKey); break;
    }
  }

  playKick(time, gainFactor, profileKey) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (profileKey === "tr808") {
      // TR-808: Mély, hosszú, telt szub-basszus boom
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(35, time + 0.45);
      gain.gain.setValueAtTime(1.1 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.55);
      osc.start(time);
      osc.stop(time + 0.56);
    } else if (profileKey === "tr909") {
      // TR-909: Kemény, kopogós, dinamikus klub kick agresszív lecsengéssel
      osc.frequency.setValueAtTime(220, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.22);
      gain.gain.setValueAtTime(1.2 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      osc.start(time);
      osc.stop(time + 0.29);
    } else if (profileKey === "linndrum") {
      // LinnDrum: Tömör, rövidebb, 80-as évekbeli akusztikus-elektronikus kick
      osc.frequency.setValueAtTime(170, time);
      osc.frequency.exponentialRampToValueAtTime(52, time + 0.18);
      gain.gain.setValueAtTime(1.0 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
      osc.start(time);
      osc.stop(time + 0.23);
    } else {
      // General MIDI: Kiegyensúlyozott standard dob
      osc.frequency.setValueAtTime(130, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.3);
      gain.gain.setValueAtTime(0.9 * gainFactor, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.32);
      osc.start(time);
      osc.stop(time + 0.33);
    }

    osc.connect(gain);
    gain.connect(this.ctx.destination);
  }

  playSnare(time, gainFactor, profileKey) {
    if (profileKey === "tr808") {
      // 808 Snare: Lágyabb test + magas zizegés
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, time);
      osc.frequency.exponentialRampToValueAtTime(80, time + 0.12);
      oscGain.gain.setValueAtTime(0.6 * gainFactor, time);
      oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.13);

      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.setValueAtTime(1400, time);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.7 * gainFactor, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);
        noise.start(time);
        noise.stop(time + 0.19);
      }
    } else if (profileKey === "tr909") {
      // 909 Snare: Harapós, ütős két-tónusú pergő
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const toneGain = this.ctx.createGain();
      osc1.frequency.setValueAtTime(240, time);
      osc2.frequency.setValueAtTime(340, time);
      toneGain.gain.setValueAtTime(0.6 * gainFactor, time);
      toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      osc1.connect(toneGain);
      osc2.connect(toneGain);
      toneGain.connect(this.ctx.destination);
      osc1.start(time); osc2.start(time);
      osc1.stop(time + 0.15); osc2.stop(time + 0.15);

      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1800, time);
        filter.Q.setValueAtTime(1.2, time);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.9 * gainFactor, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);
        noise.start(time);
        noise.stop(time + 0.23);
      }
    } else if (profileKey === "linndrum") {
      // LinnDrum: Jellegzetes 80-as évekbeli analóg/digitális telt snare
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.frequency.setValueAtTime(210, time);
      oscGain.gain.setValueAtTime(0.7 * gainFactor, time);
      oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start(time); osc.stop(time + 0.12);

      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(2200, time);
        filter.Q.setValueAtTime(2, time);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.85 * gainFactor, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);
        noise.start(time);
        noise.stop(time + 0.2);
      }
    } else {
      // General MIDI
      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1500, time);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.75 * gainFactor, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);
        noise.start(time);
        noise.stop(time + 0.21);
      }
    }
  }

  playHiHat(time, gainFactor, profileKey, isOpen) {
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    let decay = isOpen ? 0.35 : 0.05;

    if (profileKey === "tr808") {
      filter.type = "highpass";
      filter.frequency.setValueAtTime(8000, time);
      decay = isOpen ? 0.38 : 0.05;
    } else if (profileKey === "tr909") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(6500, time);
      filter.Q.setValueAtTime(1.5, time);
      decay = isOpen ? 0.28 : 0.045;
    } else if (profileKey === "linndrum") {
      filter.type = "highpass";
      filter.frequency.setValueAtTime(6000, time);
      decay = isOpen ? 0.25 : 0.04;
    } else {
      filter.type = "highpass";
      filter.frequency.setValueAtTime(7000, time);
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.65 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  playClap(time, gainFactor, profileKey) {
    if (!this.noiseBuffer) return;
    const is909 = profileKey === "tr909";
    const delays = is909 ? [0, 0.012, 0.024, 0.036] : [0, 0.011, 0.024];

    delays.forEach((delay) => {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(is909 ? 1400 : 1100, time + delay);
      filter.Q.setValueAtTime(2.2, time + delay);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.6 * gainFactor, time + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, time + delay + 0.02);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(time + delay);
      noise.stop(time + delay + 0.03);
    });

    const tailDelay = is909 ? 0.045 : 0.035;
    const tailDecay = is909 ? 0.32 : 0.22;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(is909 ? 1300 : 1100, time + tailDelay);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85 * gainFactor, time + tailDelay);
    gain.gain.exponentialRampToValueAtTime(0.001, time + tailDelay + tailDecay);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(time + tailDelay);
    noise.stop(time + tailDelay + tailDecay + 0.01);
  }

  playTom(time, gainFactor, profileKey, isLow) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    let start = isLow ? 110 : 175;
    let end = isLow ? 60 : 115;
    if (profileKey === "tr808") {
      start = isLow ? 100 : 160;
      end = isLow ? 50 : 90;
    } else if (profileKey === "tr909") {
      start = isLow ? 125 : 190;
      end = isLow ? 65 : 120;
    }

    osc.frequency.setValueAtTime(start, time);
    osc.frequency.exponentialRampToValueAtTime(end, time + 0.26);
    gain.gain.setValueAtTime(0.8 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.29);
  }

  playRim(time, gainFactor, profileKey) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const freq = profileKey === "tr909" ? 950 : 850;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.75 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }
}
