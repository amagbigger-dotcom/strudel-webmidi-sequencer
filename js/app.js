import { DRUM_PROFILES } from './constants.js';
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

function onStepTrigger(stepIndex, stepDurationMs) {
  const channel = ui.getChannel();
  const synthEnabled = ui.isSynthEnabled();
  const profileKey = ui.getProfileKey();
  const tracks = sequencer.tracks;

  tracks.forEach((track, tIdx) => {
    const velocity = sequencer.pattern[tIdx] ? sequencer.pattern[tIdx][stepIndex] : 0;
    if (velocity > 0) {
      // 1. WebMIDI kimenet (0-127 MIDI Velocity küldése)
      midi.sendNote(track.note, velocity, channel, Math.min(120, stepDurationMs * 0.7));

      // 2. Beépített szintetizátor hang (Mixer sávon és Master FX-en át)
      if (synthEnabled && synth) {
        synth.trigger(track.id, velocity, profileKey);
      }
    }
  });

  ui.updatePlayhead(stepIndex, true, sequencer.currentPage, sequencer.autoPageFollow);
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
    ui.updatePlayhead(-1, false, sequencer.currentPage, sequencer.autoPageFollow);
  }

  updateStatusDisplay();
}

async function init() {
  synth = new DrumSynth();

  sequencer = new Sequencer({
    onStepTrigger,
    onPlayStateChange
  });

  // Szintetizátor BPM szinkronizálása a szekvenszerrel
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
    onStepClick: (trackIdx, stepIdx, btn) => {
      const newVel = sequencer.cycleStep(trackIdx, stepIdx);
      ui.applyStepVelocityVisual(btn, newVel);
    },
    onStepRightClick: (trackIdx, stepIdx, btn) => {
      const newVel = sequencer.resetStep(trackIdx, stepIdx);
      ui.applyStepVelocityVisual(btn, newVel);
    },
    onStepVelocityChange: (trackIdx, stepIdx, newVel, btn) => {
      sequencer.setStepVelocity(trackIdx, stepIdx, newVel);
      ui.applyStepVelocityVisual(btn, newVel);
    },
    onAuditionVoice: (trackId) => {
      if (synth && ui.isSynthEnabled()) {
        synth.trigger(trackId, 105, ui.getProfileKey());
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
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage);
    },
    onPreset: () => {
      sequencer.loadDefaultPreset();
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage);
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
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage);
    },
    onLoopLengthChange: (maxSteps) => {
      sequencer.setMaxSteps(maxSteps);
      ui.updateLoopLengthUI(sequencer.maxSteps);
    },
    onAutoFollowChange: (enabled) => {
      sequencer.setAutoPageFollow(enabled);
    },
    onClearPage: () => {
      sequencer.clearPage(sequencer.currentPage);
      ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage);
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
        ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage);
        ui.renderMixer(sequencer.tracks, synth);
      }
      updateStatusDisplay();

      // Azonnali kick-előnézet az új dobgép hangjából
      if (synth && ui.isSynthEnabled()) {
        synth.trigger("bd", 120, profileKey);
      }
    },
    onChannelChange: () => {
      // Csatornaváltáskor nincs szükség újrarajzolásra
    }
  });

  ui.setSynth(synth);

  // Dobgépek listájának betöltése a csoportosított <optgroup> struktúrával
  ui.populateDrumMachines(DRUM_PROFILES, "tr808");

  const initialProfile = DRUM_PROFILES.tr808;
  sequencer.setTracks(initialProfile.tracks);
  sequencer.loadDefaultPreset();

  ui.syncTempoControls(sequencer.bpm);
  ui.syncSwingControls(sequencer.swing);
  ui.updateLoopLengthUI(sequencer.maxSteps);

  ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage);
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
