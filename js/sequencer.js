import { TRACKS, STEPS, INTENSITY_VELOCITIES } from './constants.js';

export class Sequencer {
  constructor({ onStepTrigger, onPlayStateChange }) {
    this.pattern = Array.from({ length: TRACKS.length }, () => Array(STEPS).fill(0));
    this.isPlaying = false;
    this.currentStep = 0;
    this.timerId = null;
    this.bpm = 124;
    this.syncMode = "internal"; // 'internal' | 'external'

    this.onStepTrigger = onStepTrigger;
    this.onPlayStateChange = onPlayStateChange;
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
    this.pattern[trackIdx][stepIdx] = (this.pattern[trackIdx][stepIdx] + 1) % INTENSITY_VELOCITIES.length;
    return this.pattern[trackIdx][stepIdx];
  }

  resetStep(trackIdx, stepIdx) {
    this.pattern[trackIdx][stepIdx] = 0;
    return 0;
  }

  clear() {
    this.pattern = Array.from({ length: TRACKS.length }, () => Array(STEPS).fill(0));
  }

  loadDefaultPreset() {
    this.pattern = Array.from({ length: TRACKS.length }, () => Array(STEPS).fill(0));
    // Kick
    this.pattern[0][0] = 3;
    this.pattern[0][4] = 2;
    this.pattern[0][8] = 3;
    this.pattern[0][12] = 2;

    // Snare
    this.pattern[1][4] = 3;
    this.pattern[1][12] = 3;

    // Closed Hat
    for (let s = 0; s < STEPS; s += 2) {
      this.pattern[2][s] = s % 4 === 0 ? 2 : 1;
    }

    // Open Hat
    this.pattern[3][2] = 2;
    this.pattern[3][10] = 2;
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
