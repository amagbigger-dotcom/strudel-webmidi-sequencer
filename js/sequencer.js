import { STEPS } from './constants.js';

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
        return [...savedPatterns[t.id]];
      }
      return Array(STEPS).fill(0);
    });
  }

  setBpm(bpm) {
    this.bpm = Math.max(40, Math.min(240, Number(bpm) || 124));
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
    this.pattern = this.tracks.map(() => Array(STEPS).fill(0));
  }

  loadDefaultPreset() {
    this.clear();
    const findIdx = (id) => this.tracks.findIndex((t) => t.id === id);

    const bdIdx = findIdx("bd") !== -1 ? findIdx("bd") : 0;
    const sdIdx = findIdx("sd") !== -1 ? findIdx("sd") : (this.tracks.length > 1 ? 1 : 0);
    const hhIdx = findIdx("hh") !== -1 ? findIdx("hh") : (findIdx("ch") !== -1 ? findIdx("ch") : (this.tracks.length > 2 ? 2 : 0));
    const ohIdx = findIdx("oh");
    const cpIdx = findIdx("cp");

    // Kick 4-on-the-floor dinamikával (Accent 127 és 105)
    if (this.pattern[bdIdx]) {
      this.pattern[bdIdx][0] = 127;
      this.pattern[bdIdx][4] = 100;
      this.pattern[bdIdx][8] = 127;
      this.pattern[bdIdx][12] = 100;
    }

    // Snare a 2-re és 4-re
    if (this.pattern[sdIdx] && sdIdx !== bdIdx) {
      this.pattern[sdIdx][4] = 120;
      this.pattern[sdIdx][12] = 120;
    }

    // Hi-hat 8-adok dinamikus lüktetéssel
    if (this.pattern[hhIdx] && hhIdx !== bdIdx && hhIdx !== sdIdx) {
      for (let s = 0; s < STEPS; s += 2) {
        this.pattern[hhIdx][s] = s % 4 === 0 ? 95 : 65;
      }
    }

    // Open Hat ellenütemekre
    if (ohIdx !== -1 && this.pattern[ohIdx]) {
      this.pattern[ohIdx][2] = 90;
      this.pattern[ohIdx][10] = 90;
    }

    // Hand Clap a pergővel
    if (cpIdx !== -1 && this.pattern[cpIdx] && cpIdx !== sdIdx) {
      this.pattern[cpIdx][4] = 110;
      this.pattern[cpIdx][12] = 110;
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

    this.currentStep = (this.currentStep + 1) % STEPS;
  }

  tickInternal() {
    if (!this.isPlaying || this.syncMode !== "internal") return;

    const stepMs = (60 / this.bpm / 4) * 1000;
    this.triggerCurrentStep(stepMs);
    this.timerId = setTimeout(() => this.tickInternal(), stepMs);
  }
}
