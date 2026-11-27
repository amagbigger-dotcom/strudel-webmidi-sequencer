import { DRUM_PROFILES, STEP_VOICE_PARAMS, applyMacroWeight } from './constants.js';
import { MidiService } from './midi.js';
import { Sequencer } from './sequencer.js';
import { SequencerUI } from './ui.js';
import { DrumSynth } from './synth.js';

let ui = null;
let midi = null;
let sequencer = null;
let synth = null;

function getCurrentProfile() {
  const profileKey = ui ? ui.getProfileKey() : "tr808";
  return DRUM_PROFILES[profileKey] || DRUM_PROFILES.tr808;
}

function updateStatusDisplay() {
  const mode = sequencer.syncMode;
  const outName = midi.selectedOutput ? midi.selectedOutput.name : "nincs kimenet";
  const inName = midi.selectedInput ? midi.selectedInput.name : "nincs bemenet";
  const profile = getCurrentProfile();

  if (mode === "internal") {
    ui.setStatus(`Sync: <strong>Internal (${sequencer.bpm} BPM)</strong><br>Kimenet: ${outName}`);
  } else {
    const bpmInfo = midi.measuredBpm ? `~${Math.round(midi.measuredBpm)} BPM` : "várakozás clock jelre...";
    ui.setStatus(`Sync: <strong>External MIDI Clock</strong> (${bpmInfo})<br>Bemenet: ${inName} → Kimenet: ${outName}`);
  }

  ui.updateStrudelSnippet(outName, profile);
}

function onStepTrigger(stepEvents, globalStep, stepDurationMs) {
  const channel = ui.getChannel();
  const synthEnabled = ui.isSynthEnabled();
  const profileKey = ui.getProfileKey();

  // Minden sáv hangjának megszólaltatása a saját lejátszófeje és valószínűsége alapján
  if (Array.isArray(stepEvents)) {
    stepEvents.forEach((ev) => {
      if (ev.willPlay && ev.velocity > 0) {
        // 1. WebMIDI kimenet (0-127 MIDI Velocity küldése)
        midi.sendNote(ev.track.note, ev.velocity, channel, Math.min(120, stepDurationMs * 0.7));

        // 2. Beépített szintetizátor hang (Mixer sávon és Master Buson át)
        if (synthEnabled && synth) {
          synth.trigger(ev.track.id, ev.velocity, profileKey, ev.voiceParams);
        }
      }
    });
  }

  // Frissítjük a kijelzőt a fókuszált sáv lejátszófejének pozíciójával
  ui.updatePlayhead(stepEvents, globalStep, true);
}

function onPlayStateChange(isPlaying) {
  ui.setPlayingState(isPlaying);

  if (sequencer.syncMode === "internal") {
    if (isPlaying) {
      midi.sendStart();
    } else {
      midi.sendStop();
    }
  }

  if (!isPlaying) {
    ui.updatePlayhead([], -1, false);
  }

  updateStatusDisplay();
}

async function init() {
  synth = new DrumSynth();

  sequencer = new Sequencer({
    onStepTrigger,
    onPlayStateChange
  });

  synth.setBpm(sequencer.bpm);

  midi = new MidiService({
    onPortsChanged: ({ inputs, outputs, selectedInput, selectedOutput }) => {
      ui.populatePorts(ui.midiInSelectEl, inputs, selectedInput);
      ui.populatePorts(ui.midiOutSelectEl, outputs, selectedOutput);
      updateStatusDisplay();
    },
    onClockStep: (stepDurationMs) => {
      if (sequencer.syncMode === "external") {
        sequencer.triggerCurrentStep(stepDurationMs);
      }
    },
    onStart: (isStart) => {
      if (sequencer.syncMode === "external") {
        if (isStart) sequencer.currentStep = 0;
        sequencer.isPlaying = true;
        ui.setPlayingState(true);
        updateStatusDisplay();
      }
    },
    onStop: () => {
      if (sequencer.syncMode === "external") {
        sequencer.stop();
      }
    },
    onBpmUpdate: () => {
      if (sequencer.syncMode === "external") {
        if (midi.measuredBpm) {
          synth.setBpm(midi.measuredBpm);
        }
        updateStatusDisplay();
      }
    }
  });

  ui = new SequencerUI({
    onStepClick: (trackIdx, stepIdx) => {
      return sequencer.toggleStep(trackIdx, stepIdx);
    },
    onStepRightClick: (trackIdx, stepIdx) => {
      sequencer.resetStep(trackIdx, stepIdx);
    },
    onStepVelocityChange: (trackIdx, stepIdx, newVel) => {
      sequencer.setStepVelocity(trackIdx, stepIdx, newVel);
    },
    onStepProbabilityChange: (trackIdx, stepIdx, newProb) => {
      sequencer.setStepProbability(trackIdx, stepIdx, newProb);
    },
    onStepVoiceParamChange: (trackIdx, paramKey, stepIdx, val127) => {
      sequencer.setStepVoiceParam(trackIdx, paramKey, stepIdx, val127);
    },
    onTrackMacroChange: (trackIdx, paramKey, val) => {
      sequencer.setTrackMacro(trackIdx, paramKey, val);
    },
    onTrackLoopRangeChange: (startStep, endStep) => {
      const trackIdx = sequencer.tracks.findIndex((t) => t.id === ui.selectedTrackId);
      if (trackIdx !== -1) {
        sequencer.setTrackLoopRange(trackIdx, startStep, endStep);
        ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, ui.selectedTrackId, sequencer.probabilities, sequencer);
      }
    },
    onTrackDirectionChange: (direction) => {
      const trackIdx = sequencer.tracks.findIndex((t) => t.id === ui.selectedTrackId);
      if (trackIdx !== -1) {
        sequencer.setTrackDirection(trackIdx, direction);
      }
    },
    onClearTrack: () => {
      const trackIdx = sequencer.tracks.findIndex((t) => t.id === ui.selectedTrackId);
      if (trackIdx !== -1) {
        sequencer.clearTrack(trackIdx);
        ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, ui.selectedTrackId, sequencer.probabilities, sequencer);
      }
    },
    onAuditionVoice: (trackId) => {
      if (synth && ui.isSynthEnabled() && trackId !== "master") {
        const trackIdx = sequencer.tracks.findIndex((t) => t.id === trackId);
        let auditionVoiceParams = null;
        let auditionVel = 105;
        if (trackIdx !== -1) {
          const macros = sequencer.getTrackMacros(trackIdx);
          auditionVoiceParams = {};
          STEP_VOICE_PARAMS.forEach((p) => {
            const eff127 = applyMacroWeight(p.default127, macros[p.key] ?? 100);
            auditionVoiceParams[p.key] = p.toValue(eff127);
          });
          auditionVel = applyMacroWeight(105, macros.velocity ?? 100);
        }
        synth.trigger(trackId, auditionVel, ui.getProfileKey(), auditionVoiceParams);
      }
    },
    onPlayToggle: () => {
      if (sequencer.isPlaying) {
        sequencer.stop();
      } else {
        sequencer.start();
      }
    },
    onClear: () => {
      sequencer.clear();
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, ui.selectedTrackId, sequencer.probabilities, sequencer);
    },
    onPreset: () => {
      sequencer.loadDefaultPreset();
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, ui.selectedTrackId, sequencer.probabilities, sequencer);
    },
    onSyncChange: (e) => {
      const mode = e.target.value;
      sequencer.setSyncMode(mode);
      ui.updateSyncMode(mode === "external");
      updateStatusDisplay();
    },
    onBpmChange: (val) => {
      sequencer.setBpm(val);
      synth.setBpm(sequencer.bpm);
      ui.syncTempoControls(sequencer.bpm);
      updateStatusDisplay();
    },
    onSwingChange: (val) => {
      sequencer.setSwing(val);
      ui.syncSwingControls(sequencer.swing);
    },
    onPageChange: (page) => {
      sequencer.setPage(page);
      ui.setActivePage(page);
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, ui.selectedTrackId, sequencer.probabilities, sequencer);
    },
    onAutoFollowChange: (enabled) => {
      sequencer.setAutoPageFollow(enabled);
    },
    onClearPage: () => {
      sequencer.clearPage(sequencer.currentPage);
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, ui.selectedTrackId, sequencer.probabilities, sequencer);
    },
    onInputPortChange: (e) => {
      midi.setInput(e.target.value);
      updateStatusDisplay();
    },
    onOutputPortChange: (e) => {
      midi.setOutput(e.target.value);
      updateStatusDisplay();
    },
    onProfileChange: (e) => {
      const profileKey = e.target.value;
      const profile = DRUM_PROFILES[profileKey];
      if (profile) {
        if (typeof profile.defaultChannel === "number") {
          ui.setChannel(profile.defaultChannel);
        }
        sequencer.setTracks(profile.tracks);
        ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, sequencer.tracks[0]?.id, sequencer.probabilities, sequencer);
        ui.renderMixer(sequencer.tracks, synth);
      }
      updateStatusDisplay();

      if (synth && ui.isSynthEnabled()) {
        synth.trigger("bd", 120, profileKey);
      }
    },
    onChannelChange: () => {}
  });

  ui.setSynth(synth);
  ui.setSequencer(sequencer);

  ui.populateDrumMachines(DRUM_PROFILES, "tr808");

  const initialProfile = DRUM_PROFILES.tr808;
  sequencer.setTracks(initialProfile.tracks);
  sequencer.loadDefaultPreset();

  ui.syncTempoControls(sequencer.bpm);
  ui.syncSwingControls(sequencer.swing);

  ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, sequencer.tracks[0]?.id, sequencer.probabilities, sequencer);
  ui.renderMixer(sequencer.tracks, synth);
  ui.updateSyncMode(sequencer.syncMode === "external");
  updateStatusDisplay();

  try {
    await midi.init();
  } catch (err) {
    ui.setStatus(err.message || "WebMIDI hozzáférés megtagadva.");
  }
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", () => init().catch(console.error));
} else {
  init().catch(console.error);
}
