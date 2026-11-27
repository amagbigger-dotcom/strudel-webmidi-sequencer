import { STEPS, INTENSITY_VELOCITIES } from './constants.js';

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

  cycleStep(trackIdx, stepIdx) {
    if (!this.pattern[trackIdx]) return 0;
    this.pattern[trackIdx][stepIdx] = (this.pattern[trackIdx][stepIdx] + 1) % INTENSITY_VELOCITIES.length;
    return this.pattern[trackIdx][stepIdx];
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

    // Kick 4-on-the-floor
    if (this.pattern[bdIdx]) {
      this.pattern[bdIdx][0] = 3;
      this.pattern[bdIdx][4] = 2;
      this.pattern[bdIdx][8] = 3;
      this.pattern[bdIdx][12] = 2;
    }

    // Snare on 2 and 4
    if (this.pattern[sdIdx] && sdIdx !== bdIdx) {
      this.pattern[sdIdx][4] = 3;
      this.pattern[sdIdx][12] = 3;
    }

    // Closed Hat 8th notes
    if (this.pattern[hhIdx] && hhIdx !== bdIdx && hhIdx !== sdIdx) {
      for (let s = 0; s < STEPS; s += 2) {
        this.pattern[hhIdx][s] = s % 4 === 0 ? 2 : 1;
      }
    }

    // Open Hat on offbeats
    if (ohIdx !== -1 && this.pattern[ohIdx]) {
      this.pattern[ohIdx][2] = 2;
      this.pattern[ohIdx][10] = 2;
    }

    // Hand Clap on 2 and 4
    if (cpIdx !== -1 && this.pattern[cpIdx] && cpIdx !== sdIdx) {
      this.pattern[cpIdx][4] = 2;
      this.pattern[cpIdx][12] = 2;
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
