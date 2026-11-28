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
}

function onStepTrigger(stepEvents, globalStep, stepDurationMs, targetAudioTime = null) {
  const channel = ui.getChannel();
  const synthEnabled = ui.isSynthEnabled();
  const profileKey = ui.getProfileKey();

  // 1. Master Némítás (Mute) vizsgálata: ha a Master Mute aktív, semmi sem küldhető és nem szólalhat meg
  const isMasterMuted = synth ? synth.getTrackMute("master") : false;
  if (isMasterMuted) {
    return;
  }

  // 2. Szóló (Solo) állapot felmérése a keverőpulton: van-e bármelyik sávon aktív SOLO?
  let anySolo = false;
  if (synth) {
    for (const ch of synth.channels.values()) {
      if (ch.soloed) {
        anySolo = true;
        break;
      }
    }
  }

  const masterVol = synth && synth.masterChannel ? synth.masterChannel.volume : 1.0;
  const audioCtx = synth ? synth.ctx : null;
  const currentAudioTime = audioCtx ? audioCtx.currentTime : (performance.now() / 1000);
  const baseTime = (typeof targetAudioTime === "number" && targetAudioTime > 0) ? targetAudioTime : currentAudioTime;

  // Minden sáv hangjának megszólaltatása a saját lejátszófeje, valószínűsége és microtiming-ja alapján
  if (Array.isArray(stepEvents)) {
    stepEvents.forEach((ev) => {
      if (ev.willPlay && ev.velocity > 0) {
        const trackId = ev.track.id;
        const isTrackMuted = synth ? synth.getTrackMute(trackId) : false;
        const isTrackSoloed = synth ? synth.getTrackSolo(trackId) : false;

        // Ha a sáv némított (MUTE), VAGY ha van szólózott sáv de ez NEM az: KÖTELEZŐEN ELNÉMUL!
        if (isTrackMuted) return;
        if (anySolo && !isTrackSoloed) return;

        // Kiszámítjuk a sáv Mixer fader és Master fader szerinti tényleges hangerőszorzóját:
        const ch = synth ? synth.getOrCreateChannel(trackId) : null;
        const trackVol = ch ? ch.volume : 1.0;
        const combinedGain = trackVol * masterVol;

        // Ha a fader le van húzva (0 vagy minimális), nem küldünk MIDI-t és nem szólaltatjuk meg
        if (combinedGain <= 0.01) return;

        // A fader arányában skálázzuk a MIDI velocity-t (1..127):
        const effectiveVelocity = Math.max(1, Math.min(127, Math.round(ev.velocity * combinedGain)));
        const trackPan = ch ? ch.pan : 0; // -1 (bal) .. 0 (közép) .. +1 (jobb)

        const offsetMs = ev.offsetMs || 0;
        const offsetSec = offsetMs / 1000;
        const exactAudioTime = Math.max(currentAudioTime, baseTime + offsetSec);

        // WebMIDI natív mikro-másodperces hardveres timestamp (zéró setTimeout jitter!):
        const deltaSec = exactAudioTime - currentAudioTime;
        const midiTimestamp = performance.now() + Math.max(0, deltaSec * 1000);

        if (ev.track.type === "synth") {
          // Szintetizátor csatorna (synth1, synth2, synth3)
          const synthNote = ev.note || ev.track.defaultNote || 60;
          const synthChannel = ev.track.midiChannel !== undefined ? ev.track.midiChannel : (ev.track.id === "synth1" ? 0 : (ev.track.id === "synth2" ? 1 : 2));

          // 1. WebMIDI kimenet synth MIDI csatornán (Pan CC 10 + skálázott velocity)
          const midiPan = Math.max(0, Math.min(127, Math.round((trackPan + 1) * 63.5)));
          midi.sendCC(10, midiPan, synthChannel, midiTimestamp);
          midi.sendNote(synthNote, effectiveVelocity, synthChannel, Math.min(300, stepDurationMs * 0.85), midiTimestamp);

          // 2. Beépített szintetizátor hang (Arpeggiatorral, Filterrel, EQ-val és EFX-szel)
          if (synthEnabled && synth) {
            synth.triggerSynth(ev.track.id, synthNote, effectiveVelocity, ev.voiceParams, exactAudioTime, stepDurationMs);
          }
        } else {
          // Dob csatorna - Fixen MIDI Channel 10 (0-indexed 9)
          const drumChannel = ev.track.midiChannel !== undefined ? ev.track.midiChannel : 9;

          // 1. WebMIDI kimenet a fader szerinti skálázott velocity-vel
          midi.sendNote(ev.track.note, effectiveVelocity, drumChannel, Math.min(120, stepDurationMs * 0.7), midiTimestamp);

          // 2. Beépített dobhang szintetizátor (Mixer sávon és Master Buson át)
          if (synthEnabled && synth) {
            synth.trigger(ev.track.id, effectiveVelocity, profileKey, ev.voiceParams, exactAudioTime, ev.track);
          }
        }
      }
    });
  }
}

function onPlayStateChange(isPlaying) {
  ui.setPlayingState(isPlaying);

  if (isPlaying) {
    if (midi) midi.sendStart();
  } else {
    if (midi) {
      midi.sendStop();
      midi.allNotesOff();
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
    onPlayStateChange,
    onStepVisual: (globalStep) => {
      ui.updatePlayhead([], globalStep, true);
    },
    getAudioContext: () => {
      if (synth) {
        synth.ensureContext();
        return synth.ctx;
      }
      return null;
    }
  });

  // Master MIDI Clock (24 PPQN) küldése belső szinkronban hardveres timestamp-pel:
  sequencer.onMidiClockTick = (tickAudioTime) => {
    if (midi && midi.selectedOutput) {
      const audioCtx = synth ? synth.ctx : null;
      const nowAudio = audioCtx ? audioCtx.currentTime : (performance.now() / 1000);
      const deltaSec = tickAudioTime - nowAudio;
      const midiTimestamp = performance.now() + Math.max(0, deltaSec * 1000);
      midi.sendClock(midiTimestamp);
    }
  };

  synth.setBpm(sequencer.bpm);

  midi = new MidiService({
    onPortsChanged: ({ inputs, outputs, selectedInput, selectedOutput }) => {
      ui.populatePorts(ui.midiInSelectEl, inputs, selectedInput);
      ui.populatePorts(ui.midiOutSelectEl, outputs, selectedOutput);
      updateStatusDisplay();
    },
    onClockStep: (stepDurationMs) => {
      // Ha külső órajel érkezik, azonnal automatikusan external módba kapcsolunk:
      if (sequencer.syncMode !== "external") {
        sequencer.setSyncMode("external");
        ui.updateSyncMode(true);
        if (ui.syncModeSelectEl) ui.syncModeSelectEl.value = "external";
        updateStatusDisplay();
      }
      sequencer.triggerCurrentStep(stepDurationMs);
    },
    onStart: (isStart) => {
      if (synth) {
        synth.ensureContext();
        if (synth.ctx && synth.ctx.state === "suspended") {
          synth.ctx.resume();
        }
      }
      // Külső Start esetén automatikus external sync mód:
      if (sequencer.syncMode !== "external") {
        sequencer.setSyncMode("external");
        ui.updateSyncMode(true);
        if (ui.syncModeSelectEl) ui.syncModeSelectEl.value = "external";
      }
      if (isStart) {
        sequencer.currentStep = 0;
      }
      if (!sequencer.isPlaying) {
        sequencer.start();
      }
      ui.setPlayingState(true);
      updateStatusDisplay();
    },
    onStop: () => {
      if (sequencer.isPlaying) {
        sequencer.stop();
      }
      if (midi) {
        midi.allNotesOff();
      }
      ui.setPlayingState(false);
      updateStatusDisplay();
    },
    onBpmUpdate: () => {
      if (sequencer.syncMode === "external" && midi.measuredBpm) {
        const roundBpm = Math.round(midi.measuredBpm);
        synth.setBpm(midi.measuredBpm);
        sequencer.setBpm(roundBpm);
        ui.syncTempoControls(roundBpm);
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
      if (synth && trackId.startsWith("synth")) {
        const trackIdx = sequencer.tracks.findIndex((t) => t.id === trackId);
        const pitch = trackIdx !== -1 ? sequencer.tracks[trackIdx]?.defaultNote || 60 : 60;
        synth.triggerSynth(trackId, pitch, 105, null, 0, 250);
      }
    },
    onTrackMacroChange: (trackIdx, paramKey, val) => {
      sequencer.setTrackMacro(trackIdx, paramKey, val);
      if (synth && sequencer.tracks[trackIdx]) {
        const track = sequencer.tracks[trackIdx];
        const pDef = STEP_VOICE_PARAMS.find((p) => p.key === paramKey);
        if (pDef) {
          const eff127 = applyMacroWeight(pDef.default127, val);
          const realVal = pDef.toValue(eff127);
          synth.setVoiceParam(track.id, paramKey, realVal);
        }
      }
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
          ui.setSyncOffset(sequencer.syncOffsetMs || 0);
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
      if (synth && trackId !== "master") {
        const trackIdx = sequencer.tracks.findIndex((t) => t.id === trackId);
        const track = trackIdx !== -1 ? sequencer.tracks[trackIdx] : null;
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
        synth.trigger(trackId, auditionVel, ui.getProfileKey(), auditionVoiceParams, 0, track);
      }
    },
    onPlayToggle: () => {
      if (synth) {
        synth.ensureContext();
        if (synth.ctx && synth.ctx.state === "suspended") {
          synth.ctx.resume();
        }
      }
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
    onSyncOffsetChange: (offsetMs) => {
      sequencer.setSyncOffset(offsetMs);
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

        // Frissítjük a synth channels belső track referenciáit és strudelKey értékeit:
        if (synth) {
          sequencer.tracks.forEach((t) => {
            const ch = synth.getOrCreateChannel(t.id);
            ch.trackConfig = t;
            ch.strudelKey = t.strudelKey;
            ch.variation = t.variation || 0;
          });
          synth.preloadActiveTracks(sequencer.tracks);
        }

        ui.renderGrid(sequencer.pattern, sequencer.tracks, sequencer.currentPage, sequencer.tracks[0]?.id, sequencer.probabilities, sequencer);
        ui.renderMixer(sequencer.tracks, synth);
        ui.selectTrack(ui.selectedTrackId || sequencer.tracks[0]?.id);
      }
      updateStatusDisplay();

      // KÖTELEZŐ: Strudel Snippet azonnali frissítése az új dobgéphez!
      const outName = midi.selectedOutput ? midi.selectedOutput.name : "nincs kimenet";
      ui.updateStrudelSnippet(outName, profileKey);

      if (synth && sequencer.tracks[0]) {
        synth.trigger(sequencer.tracks[0].id, 120, profileKey, null, 0, sequencer.tracks[0]);
      }
    },
    onChannelChange: () => {},
    onTrackSoundChange: (trackId, machineId, soundId, variation, strudelKey, label) => {
      sequencer.updateTrackSound(trackId, machineId, soundId, variation, strudelKey, label);
      if (synth) {
        const ch = synth.getOrCreateChannel(trackId);
        ch.strudelKey = strudelKey;
        ch.variation = variation;
        const tr = sequencer.tracks.find(t => t.id === trackId);
        if (tr) ch.trackConfig = tr;
        synth.preloadActiveTracks(sequencer.tracks);
        synth.auditionDrum(strudelKey, variation, trackId);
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
