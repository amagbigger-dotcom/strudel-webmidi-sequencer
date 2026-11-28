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
  const BASE_LOOKAHEAD_MS = 65;

  // Minden sáv hangjának megszólaltatása a saját lejátszófeje, valószínűsége és microtiming-ja alapján
  if (Array.isArray(stepEvents)) {
    stepEvents.forEach((ev) => {
      if (ev.willPlay && ev.velocity > 0) {
        const offsetMs = ev.offsetMs || 0;
        const triggerDelayMs = Math.max(0, BASE_LOOKAHEAD_MS + offsetMs);

        if (ev.track.type === "synth") {
          // Szintetizátor csatorna (synth1, synth2, synth3)
          const synthNote = ev.note || ev.track.defaultNote || 60;
          const synthChannel = ev.track.midiChannel || 1;

          // 1. WebMIDI kimenet synth MIDI csatornán
          setTimeout(() => {
            midi.sendNote(synthNote, ev.velocity, synthChannel, Math.min(300, stepDurationMs * 0.85));
          }, triggerDelayMs);

          // 2. Beépített szintetizátor hang (Arpeggiatorral, Filterrel, EQ-val és EFX-szel)
          if (synthEnabled && synth) {
            synth.triggerSynth(ev.track.id, synthNote, ev.velocity, ev.voiceParams, triggerDelayMs / 1000, stepDurationMs);
          }
        } else {
          // Dob csatorna
          // 1. WebMIDI kimenet (0-127 MIDI Velocity küldése)
          setTimeout(() => {
            midi.sendNote(ev.track.note, ev.velocity, channel, Math.min(120, stepDurationMs * 0.7));
          }, triggerDelayMs);

          // 2. Beépített dobhang szintetizátor (Mixer sávon és Master Buson át)
          if (synthEnabled && synth) {
            synth.trigger(ev.track.id, ev.velocity, profileKey, ev.voiceParams, triggerDelayMs / 1000, ev.track);
          }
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
  // Strudel Motor és Hangminták előkészítése
  synth.initStrudelEngine().catch((err) => console.warn("Strudel motor init figyelmeztetés:", err));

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
    onStepMicrotimingChange: (trackIdx, stepIdx, newNudge) => {
      sequencer.setStepMicrotiming(trackIdx, stepIdx, newNudge);
    },
    onStepPitchChange: (trackIdx, stepIdx, newPitch) => {
      sequencer.setStepPitch(trackIdx, stepIdx, newPitch);
    },
    onSynthModelChange: (trackId, modelKey) => {
      if (synth) synth.setSynthModel(trackId, modelKey);
    },
    onSynthParamChange: (trackId, paramKey, val) => {
      if (synth) synth.setSynthParam(trackId, paramKey, val);
    },
    onArpParamChange: (trackId, paramKey, val) => {
      if (synth) synth.setArpParam(trackId, paramKey, val);
    },
    onFilterParamChange: (trackId, paramKey, val) => {
      if (synth) synth.setFilterParam(trackId, paramKey, val);
    },
    onAuditionSynth: (trackId) => {
      if (synth && ui.isSynthEnabled() && trackId.startsWith("synth")) {
        const trackIdx = sequencer.tracks.findIndex((t) => t.id === trackId);
        const pitch = trackIdx !== -1 ? sequencer.tracks[trackIdx]?.defaultNote || 60 : 60;
        synth.triggerSynth(trackId, pitch, 105, null, 0, 250);
      }
    },
    onTrackMacroChange: (trackIdx, paramKey, val) => {
      sequencer.setTrackMacro(trackIdx, paramKey, val);
    },
    onSaveProject: () => {
      const projectData = {
        version: "2.6",
        timestamp: new Date().toISOString(),
        profileKey: ui.getProfileKey(),
        sequencer: sequencer.exportState(),
        synth: synth ? synth.exportState() : null
      };
      const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `strudel-pattern-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    onLoadProject: (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (data.profileKey && DRUM_PROFILES[data.profileKey]) {
            ui.drumMachineSelectEl.value = data.profileKey;
            sequencer.setTracks(DRUM_PROFILES[data.profileKey].tracks || []);
          }
          if (data.sequencer) sequencer.importState(data.sequencer);
          if (data.synth && synth) synth.importState(data.synth);
          if (synth) synth.preloadActiveTracks(sequencer.tracks);

          // Frissítjük a UI-t
          ui.bpmInputEl.value = sequencer.bpm;
          ui.bpmSliderEl.value = sequencer.bpm;
          ui.syncSwingControls(sequencer.swing);
          ui.syncModeSelectEl.value = sequencer.syncMode;
          ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, ui.selectedTrackId, sequencer.probabilities, sequencer);
          ui.renderMixer(sequencer.tracks, synth);
          ui.selectTrack(ui.selectedTrackId || sequencer.tracks[0]?.id);
          updateStatusDisplay();
          alert("Projekt sikeresen betöltve!");
        } catch (err) {
          alert("Hiba a projekt fájl betöltésekor: " + err.message);
        }
      };
      reader.readAsText(file);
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
      if (profile && profile.tracks) {
        if (typeof profile.defaultChannel === "number") {
          ui.setChannel(profile.defaultChannel);
        }
        sequencer.setTracks(profile.tracks);
        ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, sequencer.tracks[0]?.id, sequencer.probabilities, sequencer);
        ui.renderMixer(sequencer.tracks, synth);
        ui.selectTrack(ui.selectedTrackId || sequencer.tracks[0]?.id);
      }
      updateStatusDisplay();

      if (synth && ui.isSynthEnabled() && sequencer.tracks[0]) {
        synth.preloadActiveTracks(sequencer.tracks);
        synth.trigger(sequencer.tracks[0].id, 120, profileKey, null, 0, sequencer.tracks[0]);
      }
    },
    onChannelChange: () => {},
    onTrackSoundChange: (trackId, machineId, soundId, variation, strudelKey, label) => {
      sequencer.updateTrackSound(trackId, machineId, soundId, variation, strudelKey, label);
      if (synth) {
        synth.preloadActiveTracks(sequencer.tracks);
      }
      ui.renderMixer(sequencer.tracks, synth);
      ui.selectTrack(trackId);
      const outName = midi.selectedOutput ? midi.selectedOutput.name : "nincs kimenet";
      ui.updateStrudelSnippet(outName);
    }
  });

  ui.setSynth(synth);
  ui.setSequencer(sequencer);

  ui.populateDrumMachines(DRUM_PROFILES, "tr808");

  const initialProfile = DRUM_PROFILES.tr808;
  sequencer.setTracks(initialProfile.tracks);
  sequencer.loadDefaultPreset();
  synth.preloadActiveTracks(sequencer.tracks);

  ui.syncTempoControls(sequencer.bpm);
  ui.syncSwingControls(sequencer.swing);

  ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, sequencer.tracks[0]?.id, sequencer.probabilities, sequencer);
  ui.renderMixer(sequencer.tracks, synth);
  ui.selectTrack(sequencer.tracks[0]?.id || "drum1");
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
