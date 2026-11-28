import { TOTAL_STEPS, PAGE_STEPS, NUM_PAGES, STEP_VOICE_PARAMS, STEP_SYNTH_PARAMS, DEFAULT_SYNTH_TRACKS, NOTE_NAMES, midiNoteToName, applyMacroWeight, DEFAULT_MICROTIMING, getMicrotimingOffsetMs } from './constants.js';

export const DEFAULT_VELOCITY = 100;
export const DEFAULT_PROBABILITY = 100;

// Egyesített paraméter lista a P-Lockokhoz (Dob és Szinti paraméterek együttes támogatása)
const ALL_STEP_PARAMS = [
  ...STEP_VOICE_PARAMS,
  ...STEP_SYNTH_PARAMS.filter((sp) => !STEP_VOICE_PARAMS.some((vp) => vp.key === sp.key))
];

export class Sequencer {
  constructor({ onStepTrigger, onPlayStateChange, onStepVisual, getAudioContext }) {
    this.tracks = [];
    this.pattern = [];          // Velocity rács: [trackIdx][stepIdx] (0..127)
    this.probabilities = [];    // Valószínűség rács: [trackIdx][stepIdx] (0..100%)
    this.microtimings = [];     // Microtiming / Nudge rács: [trackIdx][stepIdx] (-64..0..+64 szegmens, alap: 0)
    this.pitches = [];          // Melodikus hangmagasság rács: [trackIdx][stepIdx] (MIDI Note 0..127)
    this.stepVoiceParams = {};  // P-Lock paraméter rács: [paramKey][trackIdx][stepIdx] (0..127, alap: 64)
    this.macroWeights = [];     // Sávonkénti macro súlyozók: [trackIdx] -> { velocity: 100, tune: 100, ... } (0..200%)
    this.trackSettings = [];    // Sáv körhatár & irány: [trackIdx] -> { startStep, endStep, direction, currentStep, pingPongDir }

    this.isPlaying = false;
    this.currentStep = 0;       // Globális lépésszámláló
    this.bpm = 124;
    this.syncMode = "internal"; // 'internal' | 'external'
    this.swing = 50;            // 50% = egyenes (nincs swing), 75% = max swing
    this.currentPage = 0;       // 0: 1-16, 1: 17-32, 2: 33-48, 3: 49-64
    this.autoPageFollow = false;

    this.onStepTrigger = onStepTrigger;
    this.onPlayStateChange = onPlayStateChange;
    this.onStepVisual = onStepVisual;
    this.getAudioContext = getAudioContext;
    this.onMidiClockTick = null;

    // High-Precision Lookahead Scheduler (Web Audio Context referencia időzítő)
    this.nextStepTime = 0.0;
    this.scheduleAheadTime = 0.250; // 250 ms előretekintési ablak (atomi stabilitás, negatív microtiming védelem)
    this.schedulerIntervalMs = 20;  // 20 ms-onként fut a scheduler ellenőrzése
    this.schedulerTimerId = null;
    this.scheduledUiEvents = [];
    this.uiRafId = null;
    this.syncOffsetMs = 0;          // Latency kompenzáció külső szinkronhoz (-100 .. +100 ms)
  }

  setAudioContextGetter(fn) {
    this.getAudioContext = fn;
  }

  getAudioTime() {
    if (this.getAudioContext) {
      const ctx = this.getAudioContext();
      if (ctx && typeof ctx.currentTime === "number") {
        return ctx.currentTime;
      }
    }
    return performance.now() / 1000;
  }

  setTracks(newTracks) {
    const oldTracks = this.tracks || [];
    const oldPattern = this.pattern || [];
    const oldProbabilities = this.probabilities || [];
    const oldMicrotimings = this.microtimings || [];
    const oldPitches = this.pitches || [];
    const oldSettings = this.trackSettings || [];
    const oldMacros = this.macroWeights || [];
    const oldStepVoice = this.stepVoiceParams || {};

    const savedPatterns = {};
    const savedProbs = {};
    const savedMicrotimings = {};
    const savedPitches = {};
    const savedSettings = {};
    const savedMacros = {};
    const savedStepVoice = {};

    oldTracks.forEach((t, idx) => {
      if (oldPattern[idx]) savedPatterns[t.id] = oldPattern[idx];
      if (oldProbabilities[idx]) savedProbs[t.id] = oldProbabilities[idx];
      if (oldMicrotimings[idx]) savedMicrotimings[t.id] = oldMicrotimings[idx];
      if (oldPitches[idx]) savedPitches[t.id] = oldPitches[idx];
      if (oldSettings[idx]) savedSettings[t.id] = oldSettings[idx];
      if (oldMacros[idx]) savedMacros[t.id] = oldMacros[idx];

      ALL_STEP_PARAMS.forEach((p) => {
        if (!savedStepVoice[p.key]) savedStepVoice[p.key] = {};
        if (oldStepVoice[p.key] && oldStepVoice[p.key][idx]) {
          savedStepVoice[p.key][t.id] = oldStepVoice[p.key][idx];
        }
      });
    });

    // Mindig hozzáfűzzük a 3 dedikált szintetizátor sávot a mixer/szekvenszer végére
    const drumTracks = (newTracks || []).filter((t) => !t.id.startsWith("synth"));
    this.tracks = [...drumTracks, ...DEFAULT_SYNTH_TRACKS];

    // Velocity rács
    this.pattern = this.tracks.map((t) => {
      if (savedPatterns[t.id]) {
        const arr = [...savedPatterns[t.id]];
        while (arr.length < TOTAL_STEPS) arr.push(0);
        return arr;
      }
      return Array(TOTAL_STEPS).fill(0);
    });

    // Valószínűség rács
    this.probabilities = this.tracks.map((t) => {
      if (savedProbs[t.id]) {
        const arr = [...savedProbs[t.id]];
        while (arr.length < TOTAL_STEPS) arr.push(DEFAULT_PROBABILITY);
        return arr;
      }
      return Array(TOTAL_STEPS).fill(DEFAULT_PROBABILITY);
    });

    // Microtiming / Nudge rács (-64..0..+64 szegmens, alap: 0)
    this.microtimings = this.tracks.map((t) => {
      if (savedMicrotimings[t.id]) {
        const arr = savedMicrotimings[t.id].map((val) => {
          let seg = Number(val);
          if (isNaN(seg)) return DEFAULT_MICROTIMING;
          if (seg === 64) return 0;
          if (seg > 64 && seg <= 127) return seg - 64;
          return Math.max(-64, Math.min(64, Math.round(seg)));
        });
        while (arr.length < TOTAL_STEPS) arr.push(DEFAULT_MICROTIMING);
        return arr;
      }
      return Array(TOTAL_STEPS).fill(DEFAULT_MICROTIMING);
    });

    // Melodikus hangmagasság (Pitch) rács (alapértelmezett sáv-hangjegy)
    this.pitches = this.tracks.map((t) => {
      const defNote = t.defaultNote || t.note || 60;
      if (savedPitches[t.id]) {
        const arr = [...savedPitches[t.id]];
        while (arr.length < TOTAL_STEPS) arr.push(defNote);
        return arr;
      }
      return Array(TOTAL_STEPS).fill(defNote);
    });

    // Paraméter P-Lock rácsok
    this.stepVoiceParams = {};
    ALL_STEP_PARAMS.forEach((p) => {
      this.stepVoiceParams[p.key] = this.tracks.map((t) => {
        if (savedStepVoice[p.key] && savedStepVoice[p.key][t.id]) {
          const arr = [...savedStepVoice[p.key][t.id]];
          while (arr.length < TOTAL_STEPS) arr.push(p.default127);
          return arr;
        }
        return Array(TOTAL_STEPS).fill(p.default127);
      });
    });

    // Macro súlyozók (alap: 100% közép)
    this.macroWeights = this.tracks.map((t) => {
      if (savedMacros[t.id]) {
        return { ...savedMacros[t.id] };
      }
      return {
        velocity: 100,
        tune: 100,
        decay: 100,
        tone: 100,
        snap: 100,
        attack: 100,
        character: 100,
        cutoff: 100,
        resonance: 100
      };
    });

    // Sáv körhatárok & irány
    this.trackSettings = this.tracks.map((t) => {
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

  setSyncOffset(offsetMs) {
    this.syncOffsetMs = Math.max(-100, Math.min(100, Math.round(Number(offsetMs) || 0)));
    return this.syncOffsetMs;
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

  // --- 6 Hangszín paraméter beállítása lépésenként (0..127) ---
  setStepVoiceParam(trackIdx, paramKey, stepIdx, val127) {
    if (!this.stepVoiceParams[paramKey] || !this.stepVoiceParams[paramKey][trackIdx]) return 64;
    const clamped = Math.max(0, Math.min(127, Math.round(Number(val127))));
    this.stepVoiceParams[paramKey][trackIdx][stepIdx] = clamped;
    return clamped;
  }

  getStepVoiceParam(trackIdx, paramKey, stepIdx) {
    if (!this.stepVoiceParams[paramKey] || !this.stepVoiceParams[paramKey][trackIdx]) return 64;
    return this.stepVoiceParams[paramKey][trackIdx][stepIdx] ?? 64;
  }

  // --- Hangminták és Dobhangok frissítése a sávon ---
  updateTrackSound(trackId, machineId, soundId, variation = 0, strudelKey = null, label = null) {
    const track = this.tracks.find((t) => t.id === trackId);
    if (!track) return null;
    track.machine = machineId;
    track.sound = soundId;
    track.variation = Number(variation) || 0;
    track.strudelKey = strudelKey || `${machineId}_${soundId}`;
    if (label) {
      track.name = label;
      track.label = label;
    }
    return track;
  }

  // --- Microtiming / Nudge beállítása lépésenként (-64 .. 0 .. +64 szegmens, 0 = Grid) ---
  setStepMicrotiming(trackIdx, stepIdx, val) {
    if (!this.microtimings[trackIdx]) return DEFAULT_MICROTIMING;
    let seg = Number(val);
    if (isNaN(seg)) seg = 0;
    // Régi 0..127 kompatibilitás (ha 64 volt a közép):
    if (seg === 64) seg = 0;
    else if (seg > 64 && seg <= 127) seg = seg - 64;

    const clamped = Math.max(-64, Math.min(64, Math.round(seg)));
    this.microtimings[trackIdx][stepIdx] = clamped;
    return clamped;
  }

  getStepMicrotiming(trackIdx, stepIdx) {
    if (!this.microtimings[trackIdx]) return DEFAULT_MICROTIMING;
    let val = this.microtimings[trackIdx][stepIdx] ?? DEFAULT_MICROTIMING;
    if (val === 64) val = 0;
    else if (val > 64 && val <= 127) val = val - 64;
    return Math.max(-64, Math.min(64, Math.round(Number(val) || 0)));
  }

  // --- Melodikus Hangmagasság / Hangjegy (Pitch / Note) beállítása lépésenként (MIDI Note 0..127) ---
  setStepPitch(trackIdx, stepIdx, midiNote) {
    if (!this.pitches[trackIdx]) return 60;
    const clamped = Math.max(0, Math.min(127, Math.round(Number(midiNote))));
    this.pitches[trackIdx][stepIdx] = clamped;
    return clamped;
  }

  getStepPitch(trackIdx, stepIdx) {
    if (!this.pitches[trackIdx]) return this.tracks[trackIdx]?.defaultNote || 60;
    return this.pitches[trackIdx][stepIdx] ?? (this.tracks[trackIdx]?.defaultNote || 60);
  }

  // --- Súlyozó / Macro Szorzó Kezelése (0% .. 100% .. 200%) ---
  setTrackMacro(trackIdx, paramKey, weightPercent) {
    if (!this.macroWeights[trackIdx]) {
      this.macroWeights[trackIdx] = { velocity: 100, tune: 100, decay: 100, tone: 100, snap: 100, attack: 100, character: 100 };
    }
    const clamped = Math.max(0, Math.min(200, Math.round(Number(weightPercent))));
    this.macroWeights[trackIdx][paramKey] = clamped;
    return clamped;
  }

  getTrackMacro(trackIdx, paramKey) {
    if (!this.macroWeights[trackIdx]) return 100;
    return this.macroWeights[trackIdx][paramKey] ?? 100;
  }

  getTrackMacros(trackIdx) {
    if (!this.macroWeights[trackIdx]) {
      return { velocity: 100, tune: 100, decay: 100, tone: 100, snap: 100, attack: 100, character: 100 };
    }
    return this.macroWeights[trackIdx];
  }

  resetTrackMacros(trackIdx) {
    if (this.macroWeights[trackIdx]) {
      Object.keys(this.macroWeights[trackIdx]).forEach((k) => {
        this.macroWeights[trackIdx][k] = 100;
      });
    }
  }

  resetStep(trackIdx, stepIdx) {
    if (this.pattern[trackIdx]) this.pattern[trackIdx][stepIdx] = 0;
    return 0;
  }

  clear() {
    this.pattern = this.tracks.map(() => Array(TOTAL_STEPS).fill(0));
    this.probabilities = this.tracks.map(() => Array(TOTAL_STEPS).fill(DEFAULT_PROBABILITY));
    this.microtimings = this.tracks.map(() => Array(TOTAL_STEPS).fill(DEFAULT_MICROTIMING));
    this.pitches = this.tracks.map((t) => Array(TOTAL_STEPS).fill(t.defaultNote || t.note || 60));
    ALL_STEP_PARAMS.forEach((p) => {
      this.stepVoiceParams[p.key] = this.tracks.map(() => Array(TOTAL_STEPS).fill(p.default127));
    });
  }

  clearPage(pageIndex) {
    const start = pageIndex * PAGE_STEPS;
    const end = start + PAGE_STEPS;
    this.tracks.forEach((_, tIdx) => {
      if (this.pattern[tIdx]) {
        for (let s = start; s < end; s++) {
          this.pattern[tIdx][s] = 0;
          if (this.microtimings[tIdx]) this.microtimings[tIdx][s] = DEFAULT_MICROTIMING;
        }
      }
    });
  }

  clearTrack(trackIdx) {
    if (this.pattern[trackIdx]) {
      this.pattern[trackIdx].fill(0);
    }
    if (this.microtimings[trackIdx]) {
      this.microtimings[trackIdx].fill(DEFAULT_MICROTIMING);
    }
  }

  // Alapértelmezett ritmus előbeállítás 64 lépésen
  loadDefaultPreset() {
    this.clear();
    const findIdx = (id, fallbackIdx = 0) => {
      const idx = this.tracks.findIndex((t) => t.id === id || t.sound === id || t.id.toLowerCase().includes(id));
      return idx !== -1 ? idx : fallbackIdx;
    };

    const bdIdx = findIdx("drum1", 0);
    const sdIdx = findIdx("drum2", 1);
    const hhIdx = findIdx("drum3", 2);
    const ohIdx = findIdx("drum4", 3);
    const cpIdx = findIdx("drum5", 4);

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

      // 6. Synth 1: Acid 303 Bassline
      const synth1Idx = findIdx("synth1");
      if (synth1Idx !== -1 && this.pattern[synth1Idx]) {
        const bassNotes = [36, 36, 48, 36, 39, 36, 46, 36, 36, 48, 46, 39, 36, 38, 39, 41];
        for (let s = 0; s < 16; s++) {
          if (s % 2 === 0 || s === 7 || s === 11 || s === 15) {
            this.pattern[synth1Idx][offset + s] = (s === 0 || s === 8) ? 120 : 95;
            this.pitches[synth1Idx][offset + s] = bassNotes[s] || 36;
          }
        }
      }

      // 7. Synth 2: Juno Poly Lead Hook
      const synth2Idx = findIdx("synth2");
      if (synth2Idx !== -1 && this.pattern[synth2Idx]) {
        const leadNotes = [60, 63, 67, 70, 60, 63, 67, 72, 60, 63, 67, 70, 67, 65, 63, 62];
        for (let s = 0; s < 16; s++) {
          if (s === 2 || s === 6 || s === 10 || s === 14) {
            this.pattern[synth2Idx][offset + s] = 105;
            this.pitches[synth2Idx][offset + s] = leadNotes[s] || 60;
          }
        }
      }

      // 8. Synth 3: Pluck Pad Offbeat Accents
      const synth3Idx = findIdx("synth3");
      if (synth3Idx !== -1 && this.pattern[synth3Idx]) {
        const pluckNotes = [72, 75, 79, 75, 72, 75, 79, 82, 79, 75, 72, 70, 72, 75, 77, 79];
        for (let s = 0; s < 16; s++) {
          if (s === 4 || s === 8 || s === 12) {
            this.pattern[synth3Idx][offset + s] = 95;
            this.pitches[synth3Idx][offset + s] = pluckNotes[s] || 72;
          }
        }
      }
    }
  }

  getStepDuration(stepIdx) {
    const secondsPerBeat = 60.0 / Math.max(40, Math.min(300, this.bpm));
    const baseStepDuration = secondsPerBeat / 4.0; // 16-od hangjegy hossza másodpercben

    if (this.swing > 50) {
      // 50% = egyenes (nincs swing), 75% = max swing
      const swingRatio = ((this.swing - 50) / 100) * 0.66;
      if (stepIdx % 2 === 0) {
        return baseStepDuration * (1.0 + swingRatio);
      } else {
        return Math.max(0.015, baseStepDuration * (1.0 - swingRatio));
      }
    }
    return baseStepDuration;
  }

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.currentStep = 0;
    this.scheduledUiEvents = [];

    // Reseteljük a sávok lejátszófejeit a kezdőpontjukra
    this.trackSettings.forEach((ts) => {
      if (!ts) return;
      const minS = Math.min(ts.startStep, ts.endStep) - 1;
      const maxS = Math.max(ts.startStep, ts.endStep) - 1;
      ts.currentStep = ts.direction === "reverse" ? maxS : minS;
      ts.pingPongDir = 1;
    });

    if (this.onPlayStateChange) {
      this.onPlayStateChange(true);
    }

    if (this.syncMode === "internal") {
      const now = this.getAudioTime();
      // Azonnali 5 ms indítási felkészülés (megszűnt a 80 ms latency lag!)
      this.nextStepTime = now + 0.005;

      this.runScheduler();
      this.schedulerTimerId = setInterval(() => this.runScheduler(), this.schedulerIntervalMs);
      this.startUiLoop();
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.schedulerTimerId) {
      clearInterval(this.schedulerTimerId);
      this.schedulerTimerId = null;
    }
    if (this.uiRafId) {
      cancelAnimationFrame(this.uiRafId);
      this.uiRafId = null;
    }
    this.scheduledUiEvents = [];
    this.currentStep = 0;

    this.trackSettings.forEach((ts) => {
      if (!ts) return;
      const minS = Math.min(ts.startStep, ts.endStep) - 1;
      const maxS = Math.max(ts.startStep, ts.endStep) - 1;
      ts.currentStep = ts.direction === "reverse" ? maxS : minS;
      ts.pingPongDir = 1;
    });

    if (this.onPlayStateChange) {
      this.onPlayStateChange(false);
    }
  }

  runScheduler() {
    if (!this.isPlaying || this.syncMode !== "internal") return;

    const currentAudioTime = this.getAudioTime();

    // Ha az AudioContext szüneteltetve volt vagy túlfutás történt (pl. minimalizált tab):
    if (this.nextStepTime < currentAudioTime - 0.200) {
      this.nextStepTime = currentAudioTime + 0.020;
    }

    // Amíg a következő lépés ideje a lookahead ablakon (120 ms) belül van:
    while (this.nextStepTime < currentAudioTime + this.scheduleAheadTime) {
      const stepIdx = this.currentStep;
      const stepTime = this.nextStepTime;
      const stepDur = this.getStepDuration(stepIdx);
      const stepDurMs = stepDur * 1000;

      // 1. Események kiszámítása és ütemezése a pontos stepTime-ra:
      this.scheduleStepEvents(stepIdx, stepTime, stepDurMs);

      // 2. Bejegyzés a vizuális UI playhead számára:
      this.scheduledUiEvents.push({
        step: stepIdx,
        time: stepTime
      });

      // 3. MIDI Clock pulzusok küldése (24 PPQN = 6 pulzus 16-odonként):
      if (this.onMidiClockTick) {
        for (let tick = 0; tick < 6; tick++) {
          const tickTime = stepTime + (tick / 6) * stepDur;
          this.onMidiClockTick(tickTime);
        }
      }

      // 4. Abszolút idő léptetése (ZÉRÓ DRIFT - atomi pontosság!):
      this.nextStepTime += stepDur;

      // 5. Számlálók léptetése a sávok irányai szerint:
      this.advanceCounters();
    }
  }

  startUiLoop() {
    const loop = () => {
      if (!this.isPlaying) return;

      const now = this.getAudioTime();
      let lastEvent = null;

      while (this.scheduledUiEvents.length > 0 && this.scheduledUiEvents[0].time <= now) {
        lastEvent = this.scheduledUiEvents.shift();
      }

      if (lastEvent && this.onStepVisual) {
        this.onStepVisual(lastEvent.step);
      }

      this.uiRafId = requestAnimationFrame(loop);
    };

    this.uiRafId = requestAnimationFrame(loop);
  }

  scheduleStepEvents(globalStep, targetAudioTime, stepDurationMs) {
    const stepEvents = [];

    this.tracks.forEach((track, tIdx) => {
      let ts = this.trackSettings[tIdx];
      if (!ts) {
        ts = {
          startStep: 1,
          endStep: 16,
          direction: "forward",
          currentStep: 0,
          pingPongDir: 1
        };
        this.trackSettings[tIdx] = ts;
      }
      const minS = Math.min(ts.startStep, ts.endStep) - 1;
      const maxS = Math.max(ts.startStep, ts.endStep) - 1;

      let curS = ts.currentStep;
      if (curS < minS || curS > maxS) {
        curS = ts.direction === "reverse" ? maxS : minS;
        ts.currentStep = curS;
      }

      const rawVel = this.pattern[tIdx] ? this.pattern[tIdx][curS] : 0;
      const velMacro = this.macroWeights[tIdx]?.velocity ?? 100;
      const effectiveVel = applyMacroWeight(rawVel, velMacro);

      const prob = this.probabilities[tIdx] ? this.probabilities[tIdx][curS] : 100;

      // Valószínűség vizsgálata (Probability roll)
      const roll = Math.random() * 100;
      const willPlay = effectiveVel > 0 && roll < prob;

      // A hangszín- és szintiparaméterek effektív súlyozott értékeinek kiszámítása
      const stepVoiceValues = {};
      ALL_STEP_PARAMS.forEach((p) => {
        const raw127 = (this.stepVoiceParams[p.key] && this.stepVoiceParams[p.key][tIdx])
          ? this.stepVoiceParams[p.key][tIdx][curS]
          : p.default127;
        const macroPct = this.macroWeights[tIdx] ? this.macroWeights[tIdx][p.key] : 100;
        const eff127 = applyMacroWeight(raw127, macroPct);
        stepVoiceValues[p.key] = p.toValue(eff127);
      });

      const effectiveNote = this.pitches[tIdx] ? this.pitches[tIdx][curS] : (track.defaultNote || track.note || 60);

      stepEvents.push({
        track,
        trackIndex: tIdx,
        step: curS,
        note: effectiveNote,
        velocity: effectiveVel,
        probability: prob,
        microtiming: (this.microtimings[tIdx] ? this.microtimings[tIdx][curS] : DEFAULT_MICROTIMING),
        offsetMs: getMicrotimingOffsetMs(this.microtimings[tIdx] ? this.microtimings[tIdx][curS] : DEFAULT_MICROTIMING, stepDurationMs) + (this.syncOffsetMs || 0),
        voiceParams: stepVoiceValues,
        willPlay
      });
    });

    if (this.onStepTrigger) {
      this.onStepTrigger(stepEvents, globalStep, stepDurationMs, targetAudioTime);
    }
  }

  advanceCounters() {
    this.tracks.forEach((_, tIdx) => {
      const ts = this.trackSettings[tIdx];
      if (!ts) return;
      const minS = Math.min(ts.startStep, ts.endStep) - 1;
      const maxS = Math.max(ts.startStep, ts.endStep) - 1;
      const curS = ts.currentStep;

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

    this.currentStep = (this.currentStep + 1) % TOTAL_STEPS;
  }

  // --- Külső Szinkron (External MIDI Clock 24 PPQN / 6 Tick léptetés) ---
  triggerCurrentStep(stepDurationMs) {
    if (!this.isPlaying || this.syncMode !== "external") return;
    const now = this.getAudioTime();
    const offsetSec = (this.syncOffsetMs || 0) / 1000;
    const targetAudioTime = Math.max(now, now + offsetSec);
    this.scheduleStepEvents(this.currentStep, targetAudioTime, stepDurationMs);
    if (this.onStepVisual) {
      this.onStepVisual(this.currentStep);
    }
    this.advanceCounters();
  }

  // --- Projekt Állapot Exportálása & Importálása ---
  exportState() {
    return {
      bpm: this.bpm,
      swing: this.swing,
      syncMode: this.syncMode,
      syncOffsetMs: this.syncOffsetMs,
      tracks: this.tracks.map((t) => ({ ...t })),
      pattern: this.pattern.map((row) => [...row]),
      probabilities: this.probabilities.map((row) => [...row]),
      microtimings: this.microtimings.map((row) => [...row]),
      pitches: this.pitches.map((row) => [...row]),
      stepVoiceParams: Object.fromEntries(
        Object.entries(this.stepVoiceParams).map(([k, matrix]) => [k, matrix.map((row) => [...row])])
      ),
      trackSettings: this.trackSettings.map((ts) => ({ ...ts })),
      macroWeights: this.macroWeights.map((mw) => ({ ...mw }))
    };
  }

  importState(state) {
    if (!state) return;
    if (state.bpm) this.bpm = Number(state.bpm);
    if (state.swing !== undefined) this.swing = Number(state.swing);
    if (state.syncMode) this.syncMode = state.syncMode;
    if (typeof state.syncOffsetMs === "number") this.syncOffsetMs = state.syncOffsetMs;
    if (Array.isArray(state.tracks)) {
      state.tracks.forEach((st, idx) => {
        if (this.tracks[idx]) {
          if (st.machine) this.tracks[idx].machine = st.machine;
          if (st.sound) this.tracks[idx].sound = st.sound;
          if (typeof st.variation === "number") this.tracks[idx].variation = st.variation;
          if (st.strudelKey) this.tracks[idx].strudelKey = st.strudelKey;
          if (st.name) this.tracks[idx].name = st.name;
        }
      });
    }
    if (Array.isArray(state.pattern)) this.pattern = state.pattern.map((row) => [...row]);
    if (Array.isArray(state.probabilities)) this.probabilities = state.probabilities.map((row) => [...row]);
    if (Array.isArray(state.microtimings)) {
      this.microtimings = state.microtimings.map((row) =>
        row.map((val) => {
          let seg = Number(val);
          if (isNaN(seg)) return 0;
          if (seg === 64) return 0;
          if (seg > 64 && seg <= 127) return seg - 64;
          return Math.max(-64, Math.min(64, Math.round(seg)));
        })
      );
    }
    if (Array.isArray(state.pitches)) this.pitches = state.pitches.map((row) => [...row]);
    if (state.stepVoiceParams) {
      Object.entries(state.stepVoiceParams).forEach(([k, matrix]) => {
        if (Array.isArray(matrix)) {
          this.stepVoiceParams[k] = matrix.map((row) => [...row]);
        }
      });
    }
    if (Array.isArray(state.trackSettings)) {
      state.trackSettings.forEach((ts, idx) => {
        if (this.trackSettings[idx]) {
          Object.assign(this.trackSettings[idx], ts);
        }
      });
    }
    if (Array.isArray(state.macroWeights)) {
      state.macroWeights.forEach((mw, idx) => {
        if (this.macroWeights[idx]) {
          Object.assign(this.macroWeights[idx], mw);
        }
      });
    }
  }
}
