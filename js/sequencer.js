import { TOTAL_STEPS, PAGE_STEPS, NUM_PAGES, LOOP_LENGTHS } from './constants.js';

export const DEFAULT_VELOCITY = 100;

export class Sequencer {
  constructor({ onStepTrigger, onPlayStateChange }) {
    this.tracks = [];
    this.pattern = [];
    this.isPlaying = false;
    this.currentStep = 0;
    this.timerId = null;
    this.bpm = 124;
    this.syncMode = "internal"; // 'internal' | 'external'

    // 64 lépés & Körhossz & Swing
    this.maxSteps = 16;      // Alapértelmezett körhossz: 16 (választható: 16, 32, 48, 64)
    this.swing = 50;         // 50% = egyenes (nincs swing), 75% = max swing
    this.currentPage = 0;    // Aktuálisan megjelenített oldal (0: 1-16, 1: 17-32, 2: 33-48, 3: 49-64)
    this.autoPageFollow = false; // Kövesse-e automatikusan a nézet a lejátszófejet

    this.onStepTrigger = onStepTrigger;
    this.onPlayStateChange = onPlayStateChange;
  }

  setTracks(newTracks) {
    const oldTracks = this.tracks || [];
    const oldPattern = this.pattern || [];

    const savedPatterns = {};
    oldTracks.forEach((t, idx) => {
      if (oldPattern[idx]) {
        savedPatterns[t.id] = oldPattern[idx];
      }
    });

    this.tracks = newTracks;
    this.pattern = newTracks.map((t) => {
      if (savedPatterns[t.id]) {
        const arr = [...savedPatterns[t.id]];
        // Gondoskodunk róla, hogy legalább TOTAL_STEPS hosszú legyen
        while (arr.length < TOTAL_STEPS) arr.push(0);
        return arr;
      }
      return Array(TOTAL_STEPS).fill(0);
    });
  }

  setBpm(bpm) {
    this.bpm = Math.max(40, Math.min(240, Number(bpm) || 124));
  }

  setSwing(val) {
    this.swing = Math.max(50, Math.min(75, Number(val) || 50));
  }

  setMaxSteps(steps) {
    const valid = [16, 32, 48, 64];
    const target = Number(steps);
    this.maxSteps = valid.includes(target) ? target : 16;
    if (this.currentStep >= this.maxSteps) {
      this.currentStep = 0;
    }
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

  // Kattintásra: ha 0 volt, 100-ra ugrik; ha aktív volt, kikapcsol 0-ra
  cycleStep(trackIdx, stepIdx) {
    if (!this.pattern[trackIdx]) return 0;
    const cur = this.pattern[trackIdx][stepIdx];
    const next = cur > 0 ? 0 : DEFAULT_VELOCITY;
    this.pattern[trackIdx][stepIdx] = next;
    return next;
  }

  // Folyamatos 0-127 MIDI velocity beállítása (húzás vagy görgetés)
  setStepVelocity(trackIdx, stepIdx, vel) {
    if (!this.pattern[trackIdx]) return 0;
    const clamped = Math.max(0, Math.min(127, Math.round(Number(vel))));
    this.pattern[trackIdx][stepIdx] = clamped;
    return clamped;
  }

  resetStep(trackIdx, stepIdx) {
    if (!this.pattern[trackIdx]) return 0;
    this.pattern[trackIdx][stepIdx] = 0;
    return 0;
  }

  clear() {
    this.pattern = this.tracks.map(() => Array(TOTAL_STEPS).fill(0));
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

  // Alapértelmezett 64 lépéses ritmus 4 ütemen át
  loadDefaultPreset() {
    this.clear();
    const findIdx = (id) => this.tracks.findIndex((t) => t.id === id);

    const bdIdx = findIdx("bd") !== -1 ? findIdx("bd") : 0;
    const sdIdx = findIdx("sd") !== -1 ? findIdx("sd") : (this.tracks.length > 1 ? 1 : 0);
    const hhIdx = findIdx("hh") !== -1 ? findIdx("hh") : (findIdx("ch") !== -1 ? findIdx("ch") : (this.tracks.length > 2 ? 2 : 0));
    const ohIdx = findIdx("oh");
    const cpIdx = findIdx("cp");

    // 4 ütem (4 x 16 = 64 lépés) feltöltése
    for (let bar = 0; bar < 4; bar++) {
      const offset = bar * 16;

      // 1. Kick 4-on-the-floor
      if (this.pattern[bdIdx]) {
        this.pattern[bdIdx][offset + 0] = 127;
        this.pattern[bdIdx][offset + 4] = 100;
        this.pattern[bdIdx][offset + 8] = 127;
        this.pattern[bdIdx][offset + 12] = bar === 3 ? 115 : 100;
        if (bar === 1 || bar === 3) {
          this.pattern[bdIdx][offset + 14] = 95; // Szinkópa a 2. és 4. ütem végén
        }
      }

      // 2. Snare a 2-re és 4-re
      if (this.pattern[sdIdx] && sdIdx !== bdIdx) {
        this.pattern[sdIdx][offset + 4] = 120;
        this.pattern[sdIdx][offset + 12] = 120;
        if (bar === 3) {
          this.pattern[sdIdx][offset + 14] = 105;
          this.pattern[sdIdx][offset + 15] = 125; // 4. ütem végi pergő fill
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

      // 5. Hand Clap a pergővel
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

    if (this.onPlayStateChange) {
      this.onPlayStateChange(false);
    }
  }

  triggerCurrentStep(stepDurationMs) {
    if (!this.isPlaying) return;
    const step = this.currentStep;

    if (this.onStepTrigger) {
      this.onStepTrigger(step, stepDurationMs);
    }

    // Lépés a körhosszon belül (maxSteps: 16, 32, 48 vagy 64)
    this.currentStep = (this.currentStep + 1) % this.maxSteps;
  }

  tickInternal() {
    if (!this.isPlaying || this.syncMode !== "internal") return;

    const baseStepMs = (60 / this.bpm / 4) * 1000;
    const step = this.currentStep;

    // Swing / Shuffle időzítés kiszámolása: páratlan tizenhatodok késleltetése
    let nextDelayMs = baseStepMs;

    if (this.swing > 50) {
      const swingRatio = (this.swing - 50) / 100; // 0.0 .. 0.25
      const swingOffset = baseStepMs * swingRatio * 0.66;
      if (step % 2 === 0) {
        // Páros lépés (1., 3., 5... 16-od): a rákövetkező páratlan lépés később érkezik
        nextDelayMs = baseStepMs + swingOffset;
      } else {
        // Páratlan lépés (2., 4., 6... 16-od): a rákövetkező páros lépéshez kevesebb idő van
        nextDelayMs = Math.max(12, baseStepMs - swingOffset);
      }
    }

    this.triggerCurrentStep(baseStepMs);
    this.timerId = setTimeout(() => this.tickInternal(), nextDelayMs);
  }
}
