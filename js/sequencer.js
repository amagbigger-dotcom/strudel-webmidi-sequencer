import { TOTAL_STEPS, PAGE_STEPS, NUM_PAGES } from './constants.js';

export const DEFAULT_VELOCITY = 100;
export const DEFAULT_PROBABILITY = 100;

export class Sequencer {
  constructor({ onStepTrigger, onPlayStateChange }) {
    this.tracks = [];
    this.pattern = [];        // Velocity rács: [trackIdx][stepIdx] (0..127)
    this.probabilities = [];  // Valószínűség rács: [trackIdx][stepIdx] (0..100%)
    this.trackSettings = [];  // Sáv-specifikus körhossz és irány: [trackIdx] -> { startStep, endStep, direction, currentStep, pingPongDir }

    this.isPlaying = false;
    this.currentStep = 0;     // Globális lépésszámláló
    this.timerId = null;
    this.bpm = 124;
    this.syncMode = "internal"; // 'internal' | 'external'
    this.swing = 50;          // 50% = egyenes (nincs swing), 75% = max swing
    this.currentPage = 0;     // 0: 1-16, 1: 17-32, 2: 33-48, 3: 49-64
    this.autoPageFollow = false;

    this.onStepTrigger = onStepTrigger;
    this.onPlayStateChange = onPlayStateChange;
  }

  setTracks(newTracks) {
    const oldTracks = this.tracks || [];
    const oldPattern = this.pattern || [];
    const oldProbabilities = this.probabilities || [];
    const oldSettings = this.trackSettings || [];

    const savedPatterns = {};
    const savedProbs = {};
    const savedSettings = {};

    oldTracks.forEach((t, idx) => {
      if (oldPattern[idx]) savedPatterns[t.id] = oldPattern[idx];
      if (oldProbabilities[idx]) savedProbs[t.id] = oldProbabilities[idx];
      if (oldSettings[idx]) savedSettings[t.id] = oldSettings[idx];
    });

    this.tracks = newTracks;

    this.pattern = newTracks.map((t) => {
      if (savedPatterns[t.id]) {
        const arr = [...savedPatterns[t.id]];
        while (arr.length < TOTAL_STEPS) arr.push(0);
        return arr;
      }
      return Array(TOTAL_STEPS).fill(0);
    });

    this.probabilities = newTracks.map((t) => {
      if (savedProbs[t.id]) {
        const arr = [...savedProbs[t.id]];
        while (arr.length < TOTAL_STEPS) arr.push(DEFAULT_PROBABILITY);
        return arr;
      }
      return Array(TOTAL_STEPS).fill(DEFAULT_PROBABILITY);
    });

    this.trackSettings = newTracks.map((t, idx) => {
      if (savedSettings[t.id]) {
        return { ...savedSettings[t.id] };
      }
      return {
        startStep: 1,           // 1..64
        endStep: 16,            // 1..64
        direction: "forward",   // "forward" | "reverse" | "pingpong"
        currentStep: 0,         // 0..63
        pingPongDir: 1          // 1 vagy -1
      };
    });
  }

  setBpm(bpm) {
    this.bpm = Math.max(40, Math.min(240, Number(bpm) || 124));
  }

  setSwing(val) {
    this.swing = Math.max(50, Math.min(75, Number(val) || 50));
  }

  setPage(pageIndex) {
    this.currentPage = Math.max(0, Math.min(NUM_PAGES - 1, Number(pageIndex) || 0));
  }

  setCurrentPage(pageIndex) {
    this.setPage(pageIndex);
  }

  setAutoPageFollow(enable) {
    this.autoPageFollow = Boolean(enable);
  }

  setSyncMode(mode) {
    this.syncMode = mode;
    if (this.isPlaying) {
      this.stop();
    }
  }

  // --- Sáv-specifikus körhossz (Start-End) és Lejátszási Irány ---
  setTrackLoopRange(trackIdx, startStep, endStep) {
    if (!this.trackSettings[trackIdx]) return;
    const start = Math.max(1, Math.min(TOTAL_STEPS, Math.round(Number(startStep) || 1)));
    const end = Math.max(1, Math.min(TOTAL_STEPS, Math.round(Number(endStep) || 16)));
    const ts = this.trackSettings[trackIdx];
    ts.startStep = start;
    ts.endStep = end;

    const minS = Math.min(start, end) - 1;
    const maxS = Math.max(start, end) - 1;
    if (ts.currentStep < minS || ts.currentStep > maxS) {
      ts.currentStep = ts.direction === "reverse" ? maxS : minS;
    }
  }

  setTrackDirection(trackIdx, direction) {
    if (!this.trackSettings[trackIdx]) return;
    const valid = ["forward", "reverse", "pingpong"];
    this.trackSettings[trackIdx].direction = valid.includes(direction) ? direction : "forward";
  }

  getTrackSettings(trackIdx) {
    if (!this.trackSettings[trackIdx]) {
      return { startStep: 1, endStep: 16, direction: "forward", currentStep: 0, pingPongDir: 1 };
    }
    return this.trackSettings[trackIdx];
  }

  // --- Lépés Trigger (Be / Ki kapcsolás) ---
  toggleStep(trackIdx, stepIdx) {
    if (!this.pattern[trackIdx]) return 0;
    const cur = this.pattern[trackIdx][stepIdx];
    const next = cur > 0 ? 0 : DEFAULT_VELOCITY;
    this.pattern[trackIdx][stepIdx] = next;
    return next;
  }

  cycleStep(trackIdx, stepIdx) {
    return this.toggleStep(trackIdx, stepIdx);
  }

  // --- Lépés Velocity (0..127) ---
  setStepVelocity(trackIdx, stepIdx, vel) {
    if (!this.pattern[trackIdx]) return 0;
    const clamped = Math.max(0, Math.min(127, Math.round(Number(vel))));
    this.pattern[trackIdx][stepIdx] = clamped;
    return clamped;
  }

  // --- Lépés Valószínűség (0..100%) ---
  setStepProbability(trackIdx, stepIdx, prob) {
    if (!this.probabilities[trackIdx]) return 100;
    const clamped = Math.max(0, Math.min(100, Math.round(Number(prob))));
    this.probabilities[trackIdx][stepIdx] = clamped;
    return clamped;
  }

  resetStep(trackIdx, stepIdx) {
    if (this.pattern[trackIdx]) this.pattern[trackIdx][stepIdx] = 0;
    return 0;
  }

  clear() {
    this.pattern = this.tracks.map(() => Array(TOTAL_STEPS).fill(0));
    this.probabilities = this.tracks.map(() => Array(TOTAL_STEPS).fill(DEFAULT_PROBABILITY));
  }

  clearPage(pageIndex) {
    const start = pageIndex * PAGE_STEPS;
    const end = start + PAGE_STEPS;
    this.tracks.forEach((_, tIdx) => {
      if (this.pattern[tIdx]) {
        for (let s = start; s < end; s++) {
          this.pattern[tIdx][s] = 0;
        }
      }
    });
  }

  clearTrack(trackIdx) {
    if (this.pattern[trackIdx]) {
      this.pattern[trackIdx].fill(0);
    }
  }

  // Alapértelmezett ritmus előbeállítás 64 lépésen
  loadDefaultPreset() {
    this.clear();
    const findIdx = (id) => this.tracks.findIndex((t) => t.id === id);

    const bdIdx = findIdx("bd") !== -1 ? findIdx("bd") : 0;
    const sdIdx = findIdx("sd") !== -1 ? findIdx("sd") : (this.tracks.length > 1 ? 1 : 0);
    const hhIdx = findIdx("hh") !== -1 ? findIdx("hh") : (findIdx("ch") !== -1 ? findIdx("ch") : (this.tracks.length > 2 ? 2 : 0));
    const ohIdx = findIdx("oh");
    const cpIdx = findIdx("cp");

    // 4 ütem (64 lépés) feltöltése
    for (let bar = 0; bar < 4; bar++) {
      const offset = bar * 16;

      // 1. Kick 4-on-the-floor
      if (this.pattern[bdIdx]) {
        this.pattern[bdIdx][offset + 0] = 127;
        this.pattern[bdIdx][offset + 4] = 100;
        this.pattern[bdIdx][offset + 8] = 127;
        this.pattern[bdIdx][offset + 12] = bar === 3 ? 115 : 100;
        if (bar === 1 || bar === 3) {
          this.pattern[bdIdx][offset + 14] = 95;
        }
      }

      // 2. Snare
      if (this.pattern[sdIdx] && sdIdx !== bdIdx) {
        this.pattern[sdIdx][offset + 4] = 120;
        this.pattern[sdIdx][offset + 12] = 120;
        if (bar === 3) {
          this.pattern[sdIdx][offset + 14] = 105;
          this.pattern[sdIdx][offset + 15] = 125;
        }
      }

      // 3. Hi-hat 8-adok dinamikával
      if (this.pattern[hhIdx] && hhIdx !== bdIdx && hhIdx !== sdIdx) {
        for (let s = 0; s < 16; s += 2) {
          this.pattern[hhIdx][offset + s] = s % 4 === 0 ? 95 : 65;
        }
      }

      // 4. Open Hat ellenütemekre
      if (ohIdx !== -1 && this.pattern[ohIdx]) {
        this.pattern[ohIdx][offset + 2] = 90;
        this.pattern[ohIdx][offset + 10] = 90;
      }

      // 5. Hand Clap
      if (cpIdx !== -1 && this.pattern[cpIdx] && cpIdx !== sdIdx) {
        this.pattern[cpIdx][offset + 4] = 110;
        this.pattern[cpIdx][offset + 12] = 110;
      }
    }
  }

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.currentStep = 0;

    // Reseteljük a sávok lejátszófejeit a kezdőpontjukra
    this.trackSettings.forEach((ts) => {
      const minS = Math.min(ts.startStep, ts.endStep) - 1;
      const maxS = Math.max(ts.startStep, ts.endStep) - 1;
      ts.currentStep = ts.direction === "reverse" ? maxS : minS;
      ts.pingPongDir = 1;
    });

    if (this.onPlayStateChange) {
      this.onPlayStateChange(true);
    }

    if (this.syncMode === "internal") {
      this.tickInternal();
    }
  }

  stop() {
    this.isPlaying = false;
    clearTimeout(this.timerId);
    this.timerId = null;
    this.currentStep = 0;

    this.trackSettings.forEach((ts) => {
      const minS = Math.min(ts.startStep, ts.endStep) - 1;
      const maxS = Math.max(ts.startStep, ts.endStep) - 1;
      ts.currentStep = ts.direction === "reverse" ? maxS : minS;
      ts.pingPongDir = 1;
    });

    if (this.onPlayStateChange) {
      this.onPlayStateChange(false);
    }
  }

  triggerCurrentStep(stepDurationMs) {
    if (!this.isPlaying) return;

    // Minden sáv önálló lejátszófejének és valószínűségének kiértékelése
    const stepEvents = [];

    this.tracks.forEach((track, tIdx) => {
      const ts = this.trackSettings[tIdx];
      const minS = Math.min(ts.startStep, ts.endStep) - 1;
      const maxS = Math.max(ts.startStep, ts.endStep) - 1;

      // Biztosítjuk, hogy a lépés a határokon belül legyen
      let curS = ts.currentStep;
      if (curS < minS || curS > maxS) {
        curS = ts.direction === "reverse" ? maxS : minS;
        ts.currentStep = curS;
      }

      const vel = this.pattern[tIdx] ? this.pattern[tIdx][curS] : 0;
      const prob = this.probabilities[tIdx] ? this.probabilities[tIdx][curS] : 100;

      // Valószínűség vizsgálata (Probability roll)
      const roll = Math.random() * 100;
      const willPlay = vel > 0 && roll < prob;

      stepEvents.push({
        track,
        trackIndex: tIdx,
        step: curS,
        velocity: vel,
        probability: prob,
        willPlay
      });

      // Következő lépés számítása az irány (Forward / Reverse / Ping-Pong) alapján
      if (minS === maxS) {
        ts.currentStep = minS;
      } else if (ts.direction === "forward") {
        ts.currentStep = curS + 1;
        if (ts.currentStep > maxS) {
          ts.currentStep = minS;
        }
      } else if (ts.direction === "reverse") {
        ts.currentStep = curS - 1;
        if (ts.currentStep < minS) {
          ts.currentStep = maxS;
        }
      } else if (ts.direction === "pingpong") {
        if (curS >= maxS) {
          ts.pingPongDir = -1;
        } else if (curS <= minS) {
          ts.pingPongDir = 1;
        }
        ts.currentStep = curS + ts.pingPongDir;
        if (ts.currentStep > maxS) {
          ts.currentStep = maxS;
          ts.pingPongDir = -1;
        }
        if (ts.currentStep < minS) {
          ts.currentStep = minS;
          ts.pingPongDir = 1;
        }
      }
    });

    if (this.onStepTrigger) {
      this.onStepTrigger(stepEvents, this.currentStep, stepDurationMs);
    }

    this.currentStep = (this.currentStep + 1) % TOTAL_STEPS;
  }

  tickInternal() {
    if (!this.isPlaying || this.syncMode !== "internal") return;

    const baseStepMs = (60 / this.bpm / 4) * 1000;
    const step = this.currentStep;

    // Swing / Shuffle időzítés
    let nextDelayMs = baseStepMs;
    if (this.swing > 50) {
      const swingRatio = (this.swing - 50) / 100;
      const swingOffset = baseStepMs * swingRatio * 0.66;
      if (step % 2 === 0) {
        nextDelayMs = baseStepMs + swingOffset;
      } else {
        nextDelayMs = Math.max(12, baseStepMs - swingOffset);
      }
    }

    this.triggerCurrentStep(baseStepMs);
    this.timerId = setTimeout(() => this.tickInternal(), nextDelayMs);
  }
}
