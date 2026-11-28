import { STEPS, TOTAL_STEPS, PAGE_STEPS, NUM_PAGES, LOOP_LENGTHS, TEMPO_SYNC_DIVISIONS, STRUDEL_EFX_CATALOG, STEP_VOICE_PARAMS, STEP_SYNTH_PARAMS, SYNTH_MODELS, ARP_PATTERNS, ARP_MODES, ARP_RATES, NOTE_NAMES, midiNoteToName } from './constants.js';
import { DRUM_CATALOG, DRUM_MACHINES_MAP } from './drum_catalog.js';

export class SequencerUI {
  constructor({
    onStepClick,
    onStepRightClick,
    onStepVelocityChange,
    onStepProbabilityChange,
    onStepVoiceParamChange,
    onStepMicrotimingChange,
    onStepPitchChange,
    onSynthModelChange,
    onSynthParamChange,
    onArpParamChange,
    onFilterParamChange,
    onAuditionSynth,
    onTrackMacroChange,
    onTrackLoopRangeChange,
    onTrackDirectionChange,
    onClearTrack,
    onPlayToggle,
    onClear,
    onPreset,
    onSaveProject,
    onLoadProject,
    onSyncChange,
    onBpmChange,
    onSwingChange,
    onPageChange,
    onAutoFollowChange,
    onClearPage,
    onInputPortChange,
    onOutputPortChange,
    onProfileChange,
    onChannelChange,
    onAuditionVoice,
    onTrackSoundChange
  }) {
    // 1. Felső vezérlők
    this.playBtnEl = document.getElementById("playBtn");
    this.clearBtnEl = document.getElementById("clearBtn");
    this.presetBtnEl = document.getElementById("presetBtn");
    this.saveProjectBtnEl = document.getElementById("saveProjectBtn");
    this.loadProjectBtnEl = document.getElementById("loadProjectBtn");
    this.loadProjectFileInputEl = document.getElementById("loadProjectFileInput");
    this.syncModeSelectEl = document.getElementById("syncModeSelect");
    this.syncOffsetGroupEl = document.getElementById("syncOffsetGroup");
    this.syncOffsetSliderEl = document.getElementById("syncOffsetSlider");
    this.syncOffsetDisplayEl = document.getElementById("syncOffsetDisplay");
    this.syncNudgeDownFastBtnEl = document.getElementById("syncNudgeDownFastBtn");
    this.syncNudgeDownBtnEl = document.getElementById("syncNudgeDownBtn");
    this.syncNudgeUpBtnEl = document.getElementById("syncNudgeUpBtn");
    this.syncNudgeUpFastBtnEl = document.getElementById("syncNudgeUpFastBtn");
    this.bpmInputEl = document.getElementById("bpmInput");
    this.bpmSliderEl = document.getElementById("bpmSlider");
    this.swingInputEl = document.getElementById("swingInput");
    this.swingSliderEl = document.getElementById("swingSlider");
    this.drumMachineSelectEl = document.getElementById("drumMachineSelect");
    this.midiOutSelectEl = document.getElementById("midiOutSelect");
    this.midiInSelectEl = document.getElementById("midiInSelect");
    this.midiChannelEl = document.getElementById("midiChannel");
    this.midiStatusEl = document.getElementById("midiStatus");

    // 2. Szekvenszer rács és Sáv-specifikus fejléc vezérlők (Polyrhythm, Körhatár, Irány)
    this.gridEl = document.getElementById("sequencerGrid");
    this.activeTrackTagEl = document.getElementById("activeTrackTag");
    this.trackStartStepEl = document.getElementById("trackStartStep");
    this.trackEndStepEl = document.getElementById("trackEndStep");
    this.trackLoopLengthBadgeEl = document.getElementById("trackLoopLengthBadge");
    this.trackDirectionSelectEl = document.getElementById("trackDirectionSelect");
    this.pageBtns = document.querySelectorAll(".page-btn");
    this.autoFollowToggleEl = document.getElementById("autoFollowToggle");
    this.clearPageBtnEl = document.getElementById("clearPageBtn");
    this.clearTrackBtnEl = document.getElementById("clearTrackBtn");
    this.laneFilterBtns = document.querySelectorAll(".lane-filter-btn");
    this.activeLaneFilter = "all";

    // 3. Inspector elemek
    this.inspectorTrackLabelEl = document.getElementById("inspectorTrackLabel");
    this.inspectorQuickTracksEl = document.getElementById("inspectorQuickTracks");
    this.tabBtns = document.querySelectorAll(".tab-btn");
    this.tabContents = document.querySelectorAll(".tab-content");
    this.tabBtnVoiceEl = document.querySelector('.tab-btn[data-tab="voice"]');
    this.masterVoiceNoticeEl = document.getElementById("masterVoiceNotice");
    this.voiceParamsContainerEl = document.getElementById("voiceParamsContainer");
    this.drumSoundSelectorBoxEl = document.getElementById("drumSoundSelectorBox");
    this.trackMachineSelectEl = document.getElementById("trackMachineSelect");
    this.trackSoundSelectEl = document.getElementById("trackSoundSelect");
    this.trackVariationSelectEl = document.getElementById("trackVariationSelect");
    this.auditionDrumBtnEl = document.getElementById("auditionDrumBtn");
    this.onTrackSoundChange = onTrackSoundChange;

    // Tab 1: Makró Súlyozó elemek (0% .. 100% .. 200%)
    this.macroSliders = {
      velocity: { slider: document.getElementById("macroVel"), valEl: document.getElementById("macroVelVal") },
      tune: { slider: document.getElementById("macroTune"), valEl: document.getElementById("macroTuneVal") },
      decay: { slider: document.getElementById("macroDecay"), valEl: document.getElementById("macroDecayVal") },
      tone: { slider: document.getElementById("macroTone"), valEl: document.getElementById("macroToneVal") },
      snap: { slider: document.getElementById("macroSnap"), valEl: document.getElementById("macroSnapVal") },
      attack: { slider: document.getElementById("macroAttack"), valEl: document.getElementById("macroAttackVal") },
      character: { slider: document.getElementById("macroCharacter"), valEl: document.getElementById("macroCharacterVal") }
    };
    this.testVoiceBtnEl = document.getElementById("testVoiceBtn");
    this.resetVoiceBtnEl = document.getElementById("resetVoiceBtn");

    // Tab 1: Szintetizátor, Arpeggiator és Filter elemek
    this.synthControlsContainerEl = document.getElementById("synthControlsContainer");
    this.synthModelSelectEl = document.getElementById("synthModelSelect");
    this.synthModelDescEl = document.getElementById("synthModelDesc");
    this.arpToggleBtnEl = document.getElementById("arpToggleBtn");
    this.arpRateSelectEl = document.getElementById("arpRateSelect");
    this.arpModeSelectEl = document.getElementById("arpModeSelect");
    this.arpPatternSelectEl = document.getElementById("arpPatternSelect");
    this.arpOctavesEl = document.getElementById("arpOctaves");
    this.arpOctavesValEl = document.getElementById("arpOctavesVal");
    this.arpGateEl = document.getElementById("arpGate");
    this.arpGateValEl = document.getElementById("arpGateVal");
    this.synthFilterTypeEl = document.getElementById("synthFilterType");
    this.synthFilterCutoffEl = document.getElementById("synthFilterCutoff");
    this.synthFilterCutoffValEl = document.getElementById("synthFilterCutoffVal");
    this.synthFilterResEl = document.getElementById("synthFilterRes");
    this.synthFilterResValEl = document.getElementById("synthFilterResVal");
    this.synthFilterEnvModEl = document.getElementById("synthFilterEnvMod");
    this.synthFilterEnvModValEl = document.getElementById("synthFilterEnvModVal");
    this.synthFilterDriveEl = document.getElementById("synthFilterDrive");
    this.synthFilterDriveValEl = document.getElementById("synthFilterDriveVal");
    this.synthFilterAttackEl = document.getElementById("synthFilterAttack");
    this.synthFilterAttackValEl = document.getElementById("synthFilterAttackVal");
    this.synthFilterDecayEl = document.getElementById("synthFilterDecay");
    this.synthFilterDecayValEl = document.getElementById("synthFilterDecayVal");
    this.synthFilterSustainEl = document.getElementById("synthFilterSustain");
    this.synthFilterSustainValEl = document.getElementById("synthFilterSustainVal");
    this.synthFilterReleaseEl = document.getElementById("synthFilterRelease");
    this.synthFilterReleaseValEl = document.getElementById("synthFilterReleaseVal");
    this.synthEngineControlsEl = document.getElementById("synthEngineControls");
    this.synthAuditionBtnEl = document.getElementById("synthAuditionBtn");
    this.synthResetBtnEl = document.getElementById("synthResetBtn");

    // Tab 2: EQ elemek
    this.eqLowGainEl = document.getElementById("eqLowGain");
    this.eqLowGainValEl = document.getElementById("eqLowGainVal");
    this.eqLowFreqEl = document.getElementById("eqLowFreq");
    this.eqLowFreqValEl = document.getElementById("eqLowFreqVal");

    this.eqMidGainEl = document.getElementById("eqMidGain");
    this.eqMidGainValEl = document.getElementById("eqMidGainVal");
    this.eqMidFreqEl = document.getElementById("eqMidFreq");
    this.eqMidFreqValEl = document.getElementById("eqMidFreqVal");

    this.eqHighGainEl = document.getElementById("eqHighGain");
    this.eqHighGainValEl = document.getElementById("eqHighGainVal");
    this.eqHighFreqEl = document.getElementById("eqHighFreq");
    this.eqHighFreqValEl = document.getElementById("eqHighFreqVal");
    this.resetEqBtnEl = document.getElementById("resetEqBtn");

    // Tab 3: Strudel EFX és Tempo Sync elemek
    this.channelEfxSelectEl = document.getElementById("channelEfxSelect");
    this.efxSyncBoxEl = document.getElementById("efxSyncBox");
    this.efxSyncToggleBtnEl = document.getElementById("efxSyncToggleBtn");
    this.efxSyncDivGroupEl = document.getElementById("efxSyncDivGroup");
    this.efxSyncDivSelectEl = document.getElementById("efxSyncDivSelect");

    this.channelEfxDryWetEl = document.getElementById("channelEfxDryWet");
    this.channelEfxDryWetValEl = document.getElementById("channelEfxDryWetVal");

    this.efxParam1LabelEl = document.getElementById("efxParam1Label");
    this.channelEfxP1El = document.getElementById("channelEfxP1");
    this.efxParam1ValEl = document.getElementById("efxParam1Val");

    this.efxParam2LabelEl = document.getElementById("efxParam2Label");
    this.channelEfxP2El = document.getElementById("channelEfxP2");
    this.efxParam2ValEl = document.getElementById("efxParam2Val");

    this.channelStrudelSnippetEl = document.getElementById("channelStrudelSnippet");

    // 4. Mixer
    this.mixerChannelsEl = document.getElementById("mixerChannels");

    // 5. Lábléc & Strudel
    this.strudelMiniSnippetEl = document.getElementById("strudelMiniSnippet");
    this.copyStrudelBtnEl = document.getElementById("copyStrudelBtn");
    this.openStrudelBtnEl = document.getElementById("openStrudelBtn");
    this.copySuccessMsgEl = document.getElementById("copySuccessMsg");

    // Állapot
    this.synth = null;
    this.sequencer = null;
    this.tracks = [];
    this.pattern = [];
    this.probabilities = [];
    this.selectedTrackId = null;
    this.currentPage = 0;
    this.autoFollow = false;

    // Callbackek
    this.onStepClick = onStepClick;
    this.onStepRightClick = onStepRightClick;
    this.onStepVelocityChange = onStepVelocityChange;
    this.onStepProbabilityChange = onStepProbabilityChange;
    this.onStepVoiceParamChange = onStepVoiceParamChange;
    this.onStepMicrotimingChange = onStepMicrotimingChange;
    this.onStepPitchChange = onStepPitchChange;
    this.onSynthModelChange = onSynthModelChange;
    this.onSynthParamChange = onSynthParamChange;
    this.onArpParamChange = onArpParamChange;
    this.onFilterParamChange = onFilterParamChange;
    this.onAuditionSynth = onAuditionSynth;
    this.onTrackMacroChange = onTrackMacroChange;
    this.onTrackLoopRangeChange = onTrackLoopRangeChange;
    this.onTrackDirectionChange = onTrackDirectionChange;
    this.onClearTrack = onClearTrack;
    this.onAuditionVoice = onAuditionVoice;
    this.onPageChange = onPageChange;
    this.onSaveProject = onSaveProject;
    this.onLoadProject = onLoadProject;

    this.bindEvents({
      onPlayToggle,
      onClear,
      onPreset,
      onSaveProject,
      onLoadProject,
      onSyncChange,
      onBpmChange,
      onSwingChange,
      onPageChange,
      onAutoFollowChange,
      onClearPage,
      onClearTrack,
      onTrackLoopRangeChange,
      onTrackDirectionChange,
      onInputPortChange,
      onOutputPortChange,
      onProfileChange,
      onChannelChange
    });

    this.initInspectorTabs();
    this.initInspectorVoiceControls();
    this.initInspectorSynthControls();
    this.initInspectorEqControls();
    this.initInspectorEfxControls();
    this.initStrudelFooter();
  }

  setSynth(synth) {
    this.synth = synth;
  }

  setSequencer(seq) {
    this.sequencer = seq;
  }

  bindEvents(handlers) {
    this.playBtnEl.addEventListener("click", handlers.onPlayToggle);
    this.clearBtnEl.addEventListener("click", handlers.onClear);
    this.presetBtnEl.addEventListener("click", handlers.onPreset);

    // Projekt Mentés & Betöltés gombok
    if (this.saveProjectBtnEl && handlers.onSaveProject) {
      this.saveProjectBtnEl.addEventListener("click", handlers.onSaveProject);
    }
    if (this.loadProjectBtnEl && this.loadProjectFileInputEl) {
      this.loadProjectBtnEl.addEventListener("click", () => {
        this.loadProjectFileInputEl.value = "";
        this.loadProjectFileInputEl.click();
      });
    }
    if (this.loadProjectFileInputEl && handlers.onLoadProject) {
      this.loadProjectFileInputEl.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
          handlers.onLoadProject(e.target.files[0]);
        }
      });
    }

    this.syncModeSelectEl.addEventListener("change", handlers.onSyncChange);

    // Sync Offset / Phase Align Nudge vezérlés
    const updateSyncOffsetUi = (val) => {
      const clamped = Math.max(-100, Math.min(100, Math.round(Number(val) || 0)));
      if (this.syncOffsetSliderEl) this.syncOffsetSliderEl.value = clamped;
      if (this.syncOffsetDisplayEl) {
        this.syncOffsetDisplayEl.textContent = clamped === 0 ? "0 ms" : (clamped > 0 ? `+${clamped} ms` : `${clamped} ms`);
        this.syncOffsetDisplayEl.style.color = clamped === 0 ? "#86efac" : (clamped > 0 ? "#38bdf8" : "#f59e0b");
      }
      if (handlers.onSyncOffsetChange) {
        handlers.onSyncOffsetChange(clamped);
      }
    };

    if (this.syncOffsetSliderEl) {
      this.syncOffsetSliderEl.addEventListener("input", (e) => {
        updateSyncOffsetUi(e.target.value);
      });
    }

    if (this.syncNudgeDownFastBtnEl) {
      this.syncNudgeDownFastBtnEl.addEventListener("click", () => {
        const cur = Number(this.syncOffsetSliderEl?.value || 0);
        updateSyncOffsetUi(cur - 10);
      });
    }

    if (this.syncNudgeDownBtnEl) {
      this.syncNudgeDownBtnEl.addEventListener("click", () => {
        const cur = Number(this.syncOffsetSliderEl?.value || 0);
        updateSyncOffsetUi(cur - 1);
      });
    }

    if (this.syncNudgeUpBtnEl) {
      this.syncNudgeUpBtnEl.addEventListener("click", () => {
        const cur = Number(this.syncOffsetSliderEl?.value || 0);
        updateSyncOffsetUi(cur + 1);
      });
    }

    if (this.syncNudgeUpFastBtnEl) {
      this.syncNudgeUpFastBtnEl.addEventListener("click", () => {
        const cur = Number(this.syncOffsetSliderEl?.value || 0);
        updateSyncOffsetUi(cur + 10);
      });
    }

    if (this.syncOffsetDisplayEl) {
      this.syncOffsetDisplayEl.addEventListener("click", () => {
        updateSyncOffsetUi(0);
      });
    }

    this.bpmInputEl.addEventListener("input", (e) => handlers.onBpmChange(e.target.value));
    this.bpmSliderEl.addEventListener("input", (e) => handlers.onBpmChange(e.target.value));

    // Swing vezérlés
    if (this.swingInputEl && handlers.onSwingChange) {
      this.swingInputEl.addEventListener("input", (e) => handlers.onSwingChange(e.target.value));
    }
    if (this.swingSliderEl && handlers.onSwingChange) {
      this.swingSliderEl.addEventListener("input", (e) => handlers.onSwingChange(e.target.value));
    }

    // Sáv-szűrő gombok (Mind, Fő, P-Locks)
    if (this.laneFilterBtns) {
      this.laneFilterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeLaneFilter = btn.dataset.filter || "all";
          this.laneFilterBtns.forEach((b) => b.classList.toggle("active", b === btn));
          if (this.pattern && this.tracks && this.sequencer) {
            this.renderGrid(this.pattern, this.tracks, this.currentPage, this.selectedTrackId, this.probabilities, this.sequencer);
          }
        });
      });
    }

    // 64 lépéses oldalak váltása (1-16, 17-32, 33-48, 49-64)
    if (this.pageBtns && handlers.onPageChange) {
      this.pageBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const page = Number(btn.dataset.page) || 0;
          handlers.onPageChange(page);
        });
      });
    }

    // Auto-követés kapcsoló
    if (this.autoFollowToggleEl && handlers.onAutoFollowChange) {
      this.autoFollowToggleEl.addEventListener("change", (e) => {
        this.autoFollow = e.target.checked;
        handlers.onAutoFollowChange(e.target.checked);
      });
    }

    // Csak a megjelenített 16 lépéses oldal törlése
    if (this.clearPageBtnEl && handlers.onClearPage) {
      this.clearPageBtnEl.addEventListener("click", handlers.onClearPage);
    }

    // A kiválasztott sáv teljes törlése
    if (this.clearTrackBtnEl && handlers.onClearTrack) {
      this.clearTrackBtnEl.addEventListener("click", handlers.onClearTrack);
    }

    // Sáv-specifikus Körhatár (Start - End)
    if (this.trackStartStepEl && handlers.onTrackLoopRangeChange) {
      this.trackStartStepEl.addEventListener("change", (e) => {
        handlers.onTrackLoopRangeChange(e.target.value, this.trackEndStepEl.value);
      });
    }
    if (this.trackEndStepEl && handlers.onTrackLoopRangeChange) {
      this.trackEndStepEl.addEventListener("change", (e) => {
        handlers.onTrackLoopRangeChange(this.trackStartStepEl.value, e.target.value);
      });
    }

    // Sáv-specifikus Lejátszási Irány (Forward, Reverse, Ping-Pong)
    if (this.trackDirectionSelectEl && handlers.onTrackDirectionChange) {
      this.trackDirectionSelectEl.addEventListener("change", (e) => {
        handlers.onTrackDirectionChange(e.target.value);
      });
    }

    this.midiInSelectEl.addEventListener("change", handlers.onInputPortChange);
    this.midiOutSelectEl.addEventListener("change", handlers.onOutputPortChange);
    this.drumMachineSelectEl.addEventListener("change", handlers.onProfileChange);
    this.midiChannelEl.addEventListener("change", handlers.onChannelChange);
  }

  // --- Hangerő / Decibel / Fader Matematika ---
  volToFrac(vol) {
    if (vol <= 0) return 0;
    if (vol <= 1.0) {
      return (vol / 1.0) * 0.70;
    }
    return 0.70 + Math.min(0.30, ((vol - 1.0) / 0.5) * 0.30);
  }

  fracToVol(frac) {
    if (frac <= 0.01) return 0;
    if (frac <= 0.70) {
      return (frac / 0.70) * 1.0;
    }
    return 1.0 + ((frac - 0.70) / 0.30) * 0.5;
  }

  volToDbText(vol) {
    if (vol <= 0.005) return "-∞ dB";
    const db = 20 * Math.log10(vol);
    if (Math.abs(db) < 0.08) return "0.0 dB";
    return (db > 0 ? "+" : "") + db.toFixed(1) + " dB";
  }

  // --- Swing és Oldal Vezérlők Szinkronizálása ---
  syncSwingControls(val) {
    if (this.swingInputEl) this.swingInputEl.value = val;
    if (this.swingSliderEl) this.swingSliderEl.value = val;
  }

  setActivePage(pageIndex) {
    this.currentPage = pageIndex;
    if (this.pageBtns) {
      this.pageBtns.forEach((btn) => {
        btn.classList.toggle("active", Number(btn.dataset.page) === pageIndex);
      });
    }
  }

  updateTrackLoopControls(settings) {
    if (!settings) return;
    if (this.trackStartStepEl) this.trackStartStepEl.value = settings.startStep;
    if (this.trackEndStepEl) this.trackEndStepEl.value = settings.endStep;
    if (this.trackDirectionSelectEl) this.trackDirectionSelectEl.value = settings.direction;

    const len = Math.abs(settings.endStep - settings.startStep) + 1;
    if (this.trackLoopLengthBadgeEl) {
      this.trackLoopLengthBadgeEl.textContent = `${len} lépés`;
    }
  }

  // --- Inspector Fülek kezelése ---
  initInspectorTabs() {
    this.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        this.tabBtns.forEach((b) => b.classList.remove("active"));
        this.tabContents.forEach((c) => c.classList.remove("active"));

        btn.classList.add("active");
        const activeContent = document.getElementById(`tabContent${tab.charAt(0).toUpperCase() + tab.slice(1)}`);
        if (activeContent) activeContent.classList.add("active");
      });
    });
  }

  // --- Fül 1: Makró Súlyozók Kezelése (0% .. 100% .. 200%) ---
  initInspectorVoiceControls() {
    // 1. Dobgép katalógus azonnali előtöltése a legördülőbe
    if (this.trackMachineSelectEl && this.trackMachineSelectEl.options.length === 0) {
      this.trackMachineSelectEl.innerHTML = "";
      DRUM_CATALOG.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = m.name;
        this.trackMachineSelectEl.appendChild(opt);
      });
    }

    // 2. Strudel Dobgép Modell váltás a kiválasztott sávon
    if (this.trackMachineSelectEl) {
      this.trackMachineSelectEl.addEventListener("change", (e) => {
        const machineId = e.target.value;
        const mObj = DRUM_MACHINES_MAP[machineId] || DRUM_CATALOG[0];
        if (!mObj || !this.selectedTrackId) return;

        const curTrack = this.sequencer ? this.sequencer.tracks.find(t => t.id === this.selectedTrackId) : null;
        const curSound = curTrack ? curTrack.sound : "bd";

        // Hangtípus választó újratöltése a gép elérhető hangjaival
        if (this.trackSoundSelectEl) {
          this.trackSoundSelectEl.innerHTML = "";
          mObj.sounds.forEach((s) => {
            const opt = document.createElement("option");
            opt.value = s.id;
            opt.textContent = `${s.label} (${s.variations} minta)`;
            this.trackSoundSelectEl.appendChild(opt);
          });
        }

        // MEGŐRIZZÜK a sáv hangtípusát (pl. Snare -> Snare maradjon az új gépben is!)
        let matchedSound = mObj.sounds.find((s) => s.id === curSound);
        if (!matchedSound && mObj.sounds.length > 0) {
          const prefix = curSound.slice(0, 2);
          matchedSound = mObj.sounds.find((s) => s.id.startsWith(prefix)) || mObj.sounds[0];
        }

        const soundId = matchedSound ? matchedSound.id : (mObj.sounds[0] ? mObj.sounds[0].id : "bd");
        const variationsCount = matchedSound ? matchedSound.variations : 1;

        if (this.trackSoundSelectEl) {
          this.trackSoundSelectEl.value = soundId;
        }

        // Variáció választó újratöltése
        if (this.trackVariationSelectEl) {
          this.trackVariationSelectEl.innerHTML = "";
          for (let i = 0; i < variationsCount; i++) {
            const opt = document.createElement("option");
            opt.value = i;
            opt.textContent = `${i + 1} / ${variationsCount}`;
            this.trackVariationSelectEl.appendChild(opt);
          }
          this.trackVariationSelectEl.value = 0;
        }

        const strudelKey = matchedSound ? matchedSound.strudelKey : `${machineId}_${soundId}`;
        const cleanSoundName = matchedSound ? matchedSound.label.split("(")[0].trim() : soundId.toUpperCase();
        const slotPrefix = this.selectedTrackId.replace("drum", "D");
        const newLabel = `${slotPrefix}: ${cleanSoundName}`;

        if (this.onTrackSoundChange) {
          this.onTrackSoundChange(this.selectedTrackId, machineId, soundId, 0, strudelKey, newLabel);
        }
        if (this.synth) {
          this.synth.auditionDrum(strudelKey, 0);
        }
        this.updateStrudelSnippet();
      });
    }

    // 2. Strudel Dobhang típus váltás a kiválasztott sávon
    if (this.trackSoundSelectEl) {
      this.trackSoundSelectEl.addEventListener("change", (e) => {
        const soundId = e.target.value;
        const machineId = this.trackMachineSelectEl ? this.trackMachineSelectEl.value : "rolandtr808";
        const mObj = DRUM_MACHINES_MAP[machineId] || DRUM_CATALOG[0];
        const soundObj = mObj ? mObj.sounds.find((s) => s.id === soundId) : null;
        const variationsCount = soundObj ? soundObj.variations : 1;

        if (this.trackVariationSelectEl) {
          this.trackVariationSelectEl.innerHTML = "";
          for (let i = 0; i < variationsCount; i++) {
            const opt = document.createElement("option");
            opt.value = i;
            opt.textContent = `${i + 1} / ${variationsCount}`;
            this.trackVariationSelectEl.appendChild(opt);
          }
          this.trackVariationSelectEl.value = 0;
        }

        const strudelKey = soundObj ? soundObj.strudelKey : `${machineId}_${soundId}`;
        const cleanSoundName = soundObj ? soundObj.label.split("(")[0].trim() : soundId.toUpperCase();
        const slotPrefix = this.selectedTrackId.replace("drum", "D");
        const newLabel = `${slotPrefix}: ${cleanSoundName}`;

        if (this.onTrackSoundChange) {
          this.onTrackSoundChange(this.selectedTrackId, machineId, soundId, 0, strudelKey, newLabel);
        }
        if (this.synth) {
          this.synth.auditionDrum(strudelKey, 0);
        }
        this.updateStrudelSnippet();
      });
    }

    // 3. Variáció váltás a kiválasztott sávon
    if (this.trackVariationSelectEl) {
      this.trackVariationSelectEl.addEventListener("change", (e) => {
        const variation = Number(e.target.value) || 0;
        const machineId = this.trackMachineSelectEl ? this.trackMachineSelectEl.value : "rolandtr808";
        const soundId = this.trackSoundSelectEl ? this.trackSoundSelectEl.value : "bd";
        const mObj = DRUM_MACHINES_MAP[machineId] || DRUM_CATALOG[0];
        const soundObj = mObj ? mObj.sounds.find((s) => s.id === soundId) : null;
        const strudelKey = soundObj ? soundObj.strudelKey : `${machineId}_${soundId}`;

        if (this.onTrackSoundChange) {
          this.onTrackSoundChange(this.selectedTrackId, machineId, soundId, variation, strudelKey);
        }
        if (this.synth) {
          this.synth.auditionDrum(strudelKey, variation);
        }
        this.updateStrudelSnippet();
      });
    }

    // 4. Meghallgatás gomb (Audition)
    if (this.auditionDrumBtnEl) {
      this.auditionDrumBtnEl.addEventListener("click", () => {
        const machineId = this.trackMachineSelectEl ? this.trackMachineSelectEl.value : "rolandtr808";
        const soundId = this.trackSoundSelectEl ? this.trackSoundSelectEl.value : "bd";
        const variation = this.trackVariationSelectEl ? Number(this.trackVariationSelectEl.value) || 0 : 0;
        const mObj = DRUM_MACHINES_MAP[machineId] || DRUM_CATALOG[0];
        const soundObj = mObj ? mObj.sounds.find((s) => s.id === soundId) : null;
        const strudelKey = soundObj ? soundObj.strudelKey : `${machineId}_${soundId}`;
        if (this.synth) {
          this.synth.auditionDrum(strudelKey, variation);
        }
      });
    }

    // 5. Makró Súlyozó csúszkák
    Object.entries(this.macroSliders).forEach(([key, item]) => {
      if (!item.slider || !item.valEl) return;
      item.slider.addEventListener("input", (e) => {
        const val = Math.max(0, Math.min(200, Number(e.target.value)));
        item.valEl.textContent = val === 100 ? "100% (Alap)" : (val === 200 ? "200% (Max)" : (val === 0 ? "0% (Min)" : `${val}%`));
        if (this.onTrackMacroChange && this.selectedTrackId && this.selectedTrackId !== "master") {
          const allTracks = (this.sequencer && this.sequencer.tracks) || this.tracks;
          const trackIdx = allTracks.findIndex((t) => t.id === this.selectedTrackId);
          if (trackIdx !== -1) {
            this.onTrackMacroChange(trackIdx, key, val);
            this.updateStrudelSnippet();
          }
        }
      });
    });

    if (this.testVoiceBtnEl) {
      this.testVoiceBtnEl.addEventListener("click", () => {
        if (this.onAuditionVoice && this.selectedTrackId && this.selectedTrackId !== "master") {
          this.onAuditionVoice(this.selectedTrackId);
        }
      });
    }

    if (this.resetVoiceBtnEl) {
      this.resetVoiceBtnEl.addEventListener("click", () => {
        if (!this.selectedTrackId || this.selectedTrackId === "master") return;
        const allTracks = (this.sequencer && this.sequencer.tracks) || this.tracks;
        const trackIdx = allTracks.findIndex((t) => t.id === this.selectedTrackId);
        if (trackIdx === -1) return;
        if (this.sequencer) {
          this.sequencer.resetTrackMacros(trackIdx);
        }
        Object.entries(this.macroSliders).forEach(([key, item]) => {
          if (item.slider) item.slider.value = 100;
          if (item.valEl) item.valEl.textContent = "100% (Alap)";
          if (this.onTrackMacroChange) {
            this.onTrackMacroChange(trackIdx, key, 100);
          }
        });
        this.updateStrudelSnippet();
      });
    }
  }

  loadVoiceParamsToInspector(trackId) {
    // Dobhang választó panel láthatósága és frissítése
    if (this.drumSoundSelectorBoxEl) {
      const isDrum = trackId && !trackId.startsWith("synth") && trackId !== "master";
      this.drumSoundSelectorBoxEl.style.display = isDrum ? "flex" : "none";

      if (isDrum) {
        const trackObj = (this.tracks && this.tracks.find((t) => t.id === trackId)) ||
                         (this.sequencer && this.sequencer.tracks && this.sequencer.tracks.find((t) => t.id === trackId));
        const curMachine = (trackObj && trackObj.machine) ? trackObj.machine : "rolandtr808";
        const curSound = (trackObj && trackObj.sound) ? trackObj.sound : "bd";
        const curVar = (trackObj && typeof trackObj.variation === "number") ? trackObj.variation : 0;

        // Dobgépek legördülő feltöltése ha még üres
        if (this.trackMachineSelectEl && this.trackMachineSelectEl.options.length === 0) {
          this.trackMachineSelectEl.innerHTML = "";
          DRUM_CATALOG.forEach((m) => {
            const opt = document.createElement("option");
            opt.value = m.id;
            opt.textContent = m.name;
            this.trackMachineSelectEl.appendChild(opt);
          });
        }
        if (this.trackMachineSelectEl) {
          this.trackMachineSelectEl.value = curMachine;
        }

        const mObj = DRUM_MACHINES_MAP[curMachine] || DRUM_CATALOG[0];

        // Hangtípus legördülő
        if (this.trackSoundSelectEl && mObj) {
          this.trackSoundSelectEl.innerHTML = "";
          mObj.sounds.forEach((s) => {
            const opt = document.createElement("option");
            opt.value = s.id;
            opt.textContent = `${s.label} (${s.variations} minta)`;
            this.trackSoundSelectEl.appendChild(opt);
          });
          this.trackSoundSelectEl.value = curSound;
        }

        // Variáció legördülő
        const sObj = mObj ? mObj.sounds.find((s) => s.id === curSound) : null;
        const varCount = sObj ? sObj.variations : 1;
        if (this.trackVariationSelectEl) {
          this.trackVariationSelectEl.innerHTML = "";
          for (let i = 0; i < varCount; i++) {
            const opt = document.createElement("option");
            opt.value = i;
            opt.textContent = `${i + 1} / ${varCount}`;
            this.trackVariationSelectEl.appendChild(opt);
          }
          this.trackVariationSelectEl.value = Math.min(curVar, varCount - 1);
        }
      }
    }

    if (trackId === "master") {
      Object.entries(this.macroSliders).forEach(([key, item]) => {
        if (item.valEl) item.valEl.textContent = "-";
        if (item.slider) item.slider.disabled = true;
      });
      return;
    }
    const allTracks = (this.sequencer && this.sequencer.tracks) || this.tracks;
    const trackIdx = allTracks.findIndex((t) => t.id === trackId);
    const macros = (trackIdx !== -1 && this.sequencer)
      ? this.sequencer.getTrackMacros(trackIdx)
      : { velocity: 100, tune: 100, decay: 100, tone: 100, snap: 100, attack: 100, character: 100 };

    Object.entries(this.macroSliders).forEach(([key, item]) => {
      if (!item.slider || !item.valEl) return;
      item.slider.disabled = false;
      const val = macros[key] ?? 100;
      item.slider.value = val;
      item.valEl.textContent = val === 100 ? "100% (Alap)" : (val === 200 ? "200% (Max)" : (val === 0 ? "0% (Min)" : `${val}%`));
    });
  }

  // --- Tab 1: Szintetizátor, Arpeggiator és Filter Vezérlők ---
  initInspectorSynthControls() {
    // 1. Hangmotor / Modell váltás
    if (this.synthModelSelectEl) {
      this.synthModelSelectEl.addEventListener("change", (e) => {
        const modelKey = e.target.value;
        if (this.onSynthModelChange && this.selectedTrackId) {
          this.onSynthModelChange(this.selectedTrackId, modelKey);
        }
        if (this.synth) {
          this.synth.setSynthModel(this.selectedTrackId, modelKey);
        }
        if (this.synthModelDescEl && SYNTH_MODELS[modelKey]) {
          this.synthModelDescEl.textContent = SYNTH_MODELS[modelKey].desc;
        }
        this.renderMixer(this.tracks, this.synth);
        this.loadSynthParamsToInspector(this.selectedTrackId);
      });
    }

    // 2. Arpeggiator kapcsoló és paraméterek
    if (this.arpToggleBtnEl) {
      this.arpToggleBtnEl.addEventListener("click", () => {
        if (!this.synth || !this.selectedTrackId) return;
        const settings = this.synth.getSynthSettings(this.selectedTrackId);
        const newActive = !settings.arpeggiator.enabled;
        this.arpToggleBtnEl.classList.toggle("active", newActive);
        this.arpToggleBtnEl.textContent = newActive ? "⚡ Arpeggiator: BE" : "⚡ Arpeggiator: KI";
        if (this.synth) this.synth.setArpParam(this.selectedTrackId, "enabled", newActive);
        if (this.onArpParamChange) this.onArpParamChange(this.selectedTrackId, "enabled", newActive);
      });
    }

    if (this.arpRateSelectEl) {
      this.arpRateSelectEl.addEventListener("change", (e) => {
        const val = e.target.value;
        if (this.synth && this.selectedTrackId) this.synth.setArpParam(this.selectedTrackId, "rate", val);
        if (this.onArpParamChange) this.onArpParamChange(this.selectedTrackId, "rate", val);
      });
    }

    if (this.arpModeSelectEl) {
      this.arpModeSelectEl.addEventListener("change", (e) => {
        const val = e.target.value;
        if (this.synth && this.selectedTrackId) this.synth.setArpParam(this.selectedTrackId, "mode", val);
        if (this.onArpParamChange) this.onArpParamChange(this.selectedTrackId, "mode", val);
      });
    }

    if (this.arpPatternSelectEl) {
      this.arpPatternSelectEl.addEventListener("change", (e) => {
        const val = e.target.value;
        if (this.synth && this.selectedTrackId) this.synth.setArpParam(this.selectedTrackId, "pattern", val);
        if (this.onArpParamChange) this.onArpParamChange(this.selectedTrackId, "pattern", val);
      });
    }

    if (this.arpOctavesEl) {
      this.arpOctavesEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.arpOctavesValEl) this.arpOctavesValEl.textContent = `${val} Oktáv`;
        if (this.synth && this.selectedTrackId) this.synth.setArpParam(this.selectedTrackId, "octaves", val);
        if (this.onArpParamChange) this.onArpParamChange(this.selectedTrackId, "octaves", val);
      });
    }

    if (this.arpGateEl) {
      this.arpGateEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.arpGateValEl) this.arpGateValEl.textContent = `${val}%`;
        if (this.synth && this.selectedTrackId) this.synth.setArpParam(this.selectedTrackId, "gate", val / 100);
        if (this.onArpParamChange) this.onArpParamChange(this.selectedTrackId, "gate", val / 100);
      });
    }

    // 3. Lánc végi Filter vezérlők
    if (this.synthFilterTypeEl) {
      this.synthFilterTypeEl.addEventListener("change", (e) => {
        const val = e.target.value;
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "type", val);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "type", val);
      });
    }

    if (this.synthFilterCutoffEl) {
      this.synthFilterCutoffEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterCutoffValEl) {
          this.synthFilterCutoffValEl.textContent = val >= 1000 ? `${(val / 1000).toFixed(1)} kHz` : `${Math.round(val)} Hz`;
        }
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "cutoff", val);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "cutoff", val);
      });
    }

    if (this.synthFilterResEl) {
      this.synthFilterResEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterResValEl) this.synthFilterResValEl.textContent = val.toFixed(1);
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "resonance", val);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "resonance", val);
      });
    }

    if (this.synthFilterEnvModEl) {
      this.synthFilterEnvModEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterEnvModValEl) this.synthFilterEnvModValEl.textContent = `${val}%`;
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "envMod", val / 100);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "envMod", val / 100);
      });
    }

    if (this.synthFilterDriveEl) {
      this.synthFilterDriveEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterDriveValEl) this.synthFilterDriveValEl.textContent = `${val}%`;
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "drive", val / 100);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "drive", val / 100);
      });
    }

    if (this.synthFilterAttackEl) {
      this.synthFilterAttackEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterAttackValEl) this.synthFilterAttackValEl.textContent = `${Math.round(val * 1000)} ms`;
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "attack", val);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "attack", val);
      });
    }

    if (this.synthFilterDecayEl) {
      this.synthFilterDecayEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterDecayValEl) this.synthFilterDecayValEl.textContent = `${val.toFixed(2)} s`;
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "decay", val);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "decay", val);
      });
    }

    if (this.synthFilterSustainEl) {
      this.synthFilterSustainEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterSustainValEl) this.synthFilterSustainValEl.textContent = `${Math.round(val * 100)}%`;
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "sustain", val);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "sustain", val);
      });
    }

    if (this.synthFilterReleaseEl) {
      this.synthFilterReleaseEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (this.synthFilterReleaseValEl) this.synthFilterReleaseValEl.textContent = `${val.toFixed(2)} s`;
        if (this.synth && this.selectedTrackId) this.synth.setFilterParam(this.selectedTrackId, "release", val);
        if (this.onFilterParamChange) this.onFilterParamChange(this.selectedTrackId, "release", val);
      });
    }

    // 4. Audition & Reset gombok
    if (this.synthAuditionBtnEl) {
      this.synthAuditionBtnEl.addEventListener("click", () => {
        if (this.onAuditionSynth && this.selectedTrackId) {
          this.onAuditionSynth(this.selectedTrackId);
        }
      });
    }

    if (this.synthResetBtnEl) {
      this.synthResetBtnEl.addEventListener("click", () => {
        if (!this.synth || !this.selectedTrackId) return;
        const settings = this.synth.getSynthSettings(this.selectedTrackId);
        if (!settings) return;
        this.synth.setSynthModel(this.selectedTrackId, settings.modelKey);
        this.loadSynthParamsToInspector(this.selectedTrackId);
      });
    }
  }

  renderEngineSpecificControls(trackId, settings) {
    if (!this.synthEngineControlsEl) return;
    this.synthEngineControlsEl.innerHTML = "";
    const modelKey = settings.modelKey;
    const p = settings.synthParams || {};

    const addEngineSlider = (label, paramKey, min, max, step, curVal, formatFn) => {
      const item = document.createElement("div");
      item.className = "param-item";

      const header = document.createElement("div");
      header.className = "param-header";
      header.innerHTML = `<label>${label}</label><span class="param-val">${formatFn(curVal)}</span>`;
      item.appendChild(header);

      const valEl = header.querySelector(".param-val");

      const slider = document.createElement("input");
      slider.type = "range";
      slider.min = String(min);
      slider.max = String(max);
      slider.step = String(step);
      slider.value = String(curVal);

      slider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        valEl.textContent = formatFn(val);
        if (this.synth) this.synth.setSynthParam(trackId, paramKey, val);
        if (this.onSynthParamChange) this.onSynthParamChange(trackId, paramKey, val);
      });

      item.appendChild(slider);
      this.synthEngineControlsEl.appendChild(item);
    };

    if (modelKey === "acid303") {
      addEngineSlider("Csúsztatás (Glide)", "defaultGlide", 0, 0.2, 0.01, p.defaultGlide ?? 0.05, (v) => `${Math.round(v * 1000)} ms`);
      addEngineSlider("Hangsúly (Accent)", "defaultAccent", 0, 1.0, 0.05, p.defaultAccent ?? 0.5, (v) => `${Math.round(v * 100)}%`);
    } else if (modelKey === "juno") {
      addEngineSlider("Lebegés (Detune)", "defaultDetune", 0, 25, 1, p.defaultDetune ?? 8, (v) => `${v} cent`);
      addEngineSlider("Mély Sub-Oszcillátor", "defaultSubOsc", 0, 1.0, 0.05, p.defaultSubOsc ?? 0.4, (v) => `${Math.round(v * 100)}%`);
      addEngineSlider("Juno Kórus (Chorus)", "defaultChorus", 0, 1, 1, p.defaultChorus ?? 1, (v) => v ? "Bekapcsolva" : "Kikapcsolva");
    } else if (modelKey === "dx7") {
      addEngineSlider("FM Harmonikus Arány (Ratio)", "defaultFmRatio", 0.5, 8.0, 0.25, p.defaultFmRatio ?? 2.0, (v) => `${v.toFixed(2)}x`);
      addEngineSlider("FM Modulációs Mélység (Index)", "defaultFmIndex", 0, 100, 2, p.defaultFmIndex ?? 35, (v) => `${Math.round(v)}`);
    } else if (modelKey === "chiptune") {
      addEngineSlider("Pulzusszélesség (Pulse Width)", "defaultPulseWidth", 0.1, 0.9, 0.05, p.defaultPulseWidth ?? 0.25, (v) => `${Math.round(v * 100)}%`);
      addEngineSlider("Lo-Fi Felbontás (Bitcrush)", "defaultBitcrush", 4, 16, 1, p.defaultBitcrush ?? 8, (v) => `${v} bit`);
    } else if (modelKey === "pluck") {
      addEngineSlider("Fizikai Csillapítás (Damping)", "defaultDamping", 0.05, 0.95, 0.05, p.defaultDamping ?? 0.35, (v) => `${Math.round(v * 100)}%`);
    }
  }

  loadSynthParamsToInspector(trackId) {
    if (!this.synth) return;
    const settings = this.synth.getSynthSettings(trackId);
    if (!settings) return;

    if (this.synthModelSelectEl) {
      this.synthModelSelectEl.value = settings.modelKey || "acid303";
    }
    if (this.synthModelDescEl && SYNTH_MODELS[settings.modelKey]) {
      this.synthModelDescEl.textContent = SYNTH_MODELS[settings.modelKey].desc;
    }

    const arp = settings.arpeggiator || {};
    if (this.arpToggleBtnEl) {
      this.arpToggleBtnEl.classList.toggle("active", Boolean(arp.enabled));
      this.arpToggleBtnEl.textContent = arp.enabled ? "⚡ Arpeggiator: BE" : "⚡ Arpeggiator: KI";
    }
    if (this.arpRateSelectEl) this.arpRateSelectEl.value = arp.rate || "1/16";
    if (this.arpModeSelectEl) this.arpModeSelectEl.value = arp.mode || "up";
    if (this.arpPatternSelectEl) this.arpPatternSelectEl.value = arp.pattern || "octaves";
    if (this.arpOctavesEl) {
      this.arpOctavesEl.value = arp.octaves || 2;
      if (this.arpOctavesValEl) this.arpOctavesValEl.textContent = `${arp.octaves || 2} Oktáv`;
    }
    if (this.arpGateEl) {
      const gPct = Math.round((arp.gate || 0.75) * 100);
      this.arpGateEl.value = gPct;
      if (this.arpGateValEl) this.arpGateValEl.textContent = `${gPct}%`;
    }

    const flt = settings.filter || {};
    if (this.synthFilterTypeEl) this.synthFilterTypeEl.value = flt.type || "lowpass";
    if (this.synthFilterCutoffEl) {
      this.synthFilterCutoffEl.value = flt.cutoff || 1200;
      if (this.synthFilterCutoffValEl) {
        const c = flt.cutoff || 1200;
        this.synthFilterCutoffValEl.textContent = c >= 1000 ? `${(c / 1000).toFixed(1)} kHz` : `${Math.round(c)} Hz`;
      }
    }
    if (this.synthFilterResEl) {
      this.synthFilterResEl.value = flt.resonance || 4.0;
      if (this.synthFilterResValEl) this.synthFilterResValEl.textContent = Number(flt.resonance || 4.0).toFixed(1);
    }
    if (this.synthFilterEnvModEl) {
      const em = Math.round((flt.envMod ?? 0.5) * 100);
      this.synthFilterEnvModEl.value = em;
      if (this.synthFilterEnvModValEl) this.synthFilterEnvModValEl.textContent = `${em}%`;
    }
    if (this.synthFilterDriveEl) {
      const dr = Math.round((flt.drive ?? 0.1) * 100);
      this.synthFilterDriveEl.value = dr;
      if (this.synthFilterDriveValEl) this.synthFilterDriveValEl.textContent = `${dr}%`;
    }
    if (this.synthFilterAttackEl) {
      this.synthFilterAttackEl.value = flt.attack || 0.01;
      if (this.synthFilterAttackValEl) this.synthFilterAttackValEl.textContent = `${Math.round((flt.attack || 0.01) * 1000)} ms`;
    }
    if (this.synthFilterDecayEl) {
      this.synthFilterDecayEl.value = flt.decay || 0.35;
      if (this.synthFilterDecayValEl) this.synthFilterDecayValEl.textContent = `${Number(flt.decay || 0.35).toFixed(2)} s`;
    }
    if (this.synthFilterSustainEl) {
      this.synthFilterSustainEl.value = flt.sustain ?? 0.2;
      if (this.synthFilterSustainValEl) this.synthFilterSustainValEl.textContent = `${Math.round((flt.sustain ?? 0.2) * 100)}%`;
    }
    if (this.synthFilterReleaseEl) {
      this.synthFilterReleaseEl.value = flt.release || 0.25;
      if (this.synthFilterReleaseValEl) this.synthFilterReleaseValEl.textContent = `${Number(flt.release || 0.25).toFixed(2)} s`;
    }

    this.renderEngineSpecificControls(trackId, settings);
  }

  // --- Fül 2: 3-Sávos Equalizer vezérlők (Masterre is!) ---
  initInspectorEqControls() {
    const bindEq = (gainSlider, gainValEl, freqSlider, freqValEl, band) => {
      if (gainSlider && gainValEl) {
        gainSlider.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          gainValEl.textContent = `${val > 0 ? "+" + val.toFixed(1) : val.toFixed(1)} dB`;
          if (this.synth && this.selectedTrackId) {
            this.synth.setChannelEq(this.selectedTrackId, band, val, null);
          }
          this.updateStrudelSnippet();
        });
      }
      if (freqSlider && freqValEl) {
        freqSlider.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          freqValEl.textContent = val >= 1000 ? `${(val / 1000).toFixed(1)} kHz` : `${Math.round(val)} Hz`;
          if (this.synth && this.selectedTrackId) {
            this.synth.setChannelEq(this.selectedTrackId, band, null, val);
          }
          this.updateStrudelSnippet();
        });
      }
    };

    bindEq(this.eqLowGainEl, this.eqLowGainValEl, this.eqLowFreqEl, this.eqLowFreqValEl, "low");
    bindEq(this.eqMidGainEl, this.eqMidGainValEl, this.eqMidFreqEl, this.eqMidFreqValEl, "mid");
    bindEq(this.eqHighGainEl, this.eqHighGainValEl, this.eqHighFreqEl, this.eqHighFreqValEl, "high");

    if (this.resetEqBtnEl) {
      this.resetEqBtnEl.addEventListener("click", () => {
        if (!this.synth || !this.selectedTrackId) return;
        this.synth.setChannelEq(this.selectedTrackId, "low", 0, 120);
        this.synth.setChannelEq(this.selectedTrackId, "mid", 0, 1200);
        this.synth.setChannelEq(this.selectedTrackId, "high", 0, 6500);
        this.loadEqParamsToInspector(this.selectedTrackId);
        this.updateStrudelSnippet();
      });
    }
  }

  loadEqParamsToInspector(trackId) {
    if (!this.synth) return;
    const eq = this.synth.getChannelEq(trackId);

    if (this.eqLowGainEl) {
      this.eqLowGainEl.value = eq.lowGain;
      this.eqLowGainValEl.textContent = `${eq.lowGain > 0 ? "+" + eq.lowGain.toFixed(1) : eq.lowGain.toFixed(1)} dB`;
      this.eqLowFreqEl.value = eq.lowFreq;
      this.eqLowFreqValEl.textContent = `${Math.round(eq.lowFreq)} Hz`;
    }

    if (this.eqMidGainEl) {
      this.eqMidGainEl.value = eq.midGain;
      this.eqMidGainValEl.textContent = `${eq.midGain > 0 ? "+" + eq.midGain.toFixed(1) : eq.midGain.toFixed(1)} dB`;
      this.eqMidFreqEl.value = eq.midFreq;
      this.eqMidFreqValEl.textContent = `${Math.round(eq.midFreq)} Hz`;
    }

    if (this.eqHighGainEl) {
      this.eqHighGainEl.value = eq.highGain;
      this.eqHighGainValEl.textContent = `${eq.highGain > 0 ? "+" + eq.highGain.toFixed(1) : eq.highGain.toFixed(1)} dB`;
      this.eqHighFreqEl.value = eq.highFreq;
      this.eqHighFreqValEl.textContent = eq.highFreq >= 1000 ? `${(eq.highFreq / 1000).toFixed(1)} kHz` : `${Math.round(eq.highFreq)} Hz`;
    }
  }

  // --- Fül 3: Strudel EFX Rack és Tempo Sync (Masterre is!) ---
  initInspectorEfxControls() {
    // 1. Effekt választó menü
    if (this.channelEfxSelectEl) {
      this.channelEfxSelectEl.innerHTML = "";
      Object.keys(STRUDEL_EFX_CATALOG).forEach((key) => {
        const item = STRUDEL_EFX_CATALOG[key];
        const opt = document.createElement("option");
        opt.value = key;
        opt.textContent = item.name;
        this.channelEfxSelectEl.appendChild(opt);
      });

      this.channelEfxSelectEl.addEventListener("change", (e) => {
        const efxKey = e.target.value;
        if (this.synth && this.selectedTrackId) {
          this.synth.setChannelEfxType(this.selectedTrackId, efxKey);
        }
        this.updateEfxParamControls(efxKey);
        this.updateEfxSyncVisibility(efxKey);
        if (this.channelEfxDryWetEl && this.synth && this.selectedTrackId) {
          const efx = this.synth.getChannelEfx(this.selectedTrackId);
          this.channelEfxDryWetEl.value = efx.dryWet;
          if (this.channelEfxDryWetValEl) {
            this.channelEfxDryWetValEl.textContent = `${Math.round(efx.dryWet * 100)}%`;
          }
        }
        this.updateChannelStrudelCodeSnippet();
        this.updateStrudelSnippet();
      });
    }

    // 2. Tempo Sync ritmusérték választó menü
    if (this.efxSyncDivSelectEl) {
      this.efxSyncDivSelectEl.innerHTML = "";
      TEMPO_SYNC_DIVISIONS.forEach((item) => {
        const opt = document.createElement("option");
        opt.value = item.id;
        opt.textContent = item.label;
        if (item.id === "1/8") opt.selected = true;
        this.efxSyncDivSelectEl.appendChild(opt);
      });

      this.efxSyncDivSelectEl.addEventListener("change", (e) => {
        const divId = e.target.value;
        if (this.synth && this.selectedTrackId) {
          this.synth.setChannelEfxParams(this.selectedTrackId, { syncDivision: divId });
        }
        this.updateChannelStrudelCodeSnippet();
        this.updateStrudelSnippet();
      });
    }

    // 3. Tempo Sync Be/Ki gomb
    if (this.efxSyncToggleBtnEl) {
      this.efxSyncToggleBtnEl.addEventListener("click", () => {
        if (!this.synth || !this.selectedTrackId) return;
        const curEfx = this.synth.getChannelEfx(this.selectedTrackId);
        const newSync = !curEfx.tempoSync;

        this.efxSyncToggleBtnEl.classList.toggle("active", newSync);
        this.efxSyncToggleBtnEl.textContent = newSync ? "🎵 Tempo Sync: BE" : "🎵 Tempo Sync: KI";
        if (this.efxSyncDivGroupEl) {
          this.efxSyncDivGroupEl.style.display = newSync ? "flex" : "none";
        }

        this.synth.setChannelEfxParams(this.selectedTrackId, { tempoSync: newSync });
        this.updateChannelStrudelCodeSnippet();
        this.updateStrudelSnippet();
      });
    }

    // 4. Dry / Wet
    if (this.channelEfxDryWetEl) {
      this.channelEfxDryWetEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        this.channelEfxDryWetValEl.textContent = `${Math.round(val * 100)}%`;
        if (this.synth && this.selectedTrackId) {
          this.synth.setChannelEfxParams(this.selectedTrackId, { dryWet: val });
        }
        this.updateChannelStrudelCodeSnippet();
        this.updateStrudelSnippet();
      });
    }

    // 5. Param 1
    if (this.channelEfxP1El) {
      this.channelEfxP1El.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        this.efxParam1ValEl.textContent = this.formatEfxParamValue(this.channelEfxSelectEl.value, 1, val);
        if (this.synth && this.selectedTrackId) {
          const norm = this.normalizeEfxParam(this.channelEfxSelectEl.value, 1, val);
          this.synth.setChannelEfxParams(this.selectedTrackId, { param1: norm });
        }
        this.updateChannelStrudelCodeSnippet();
        this.updateStrudelSnippet();
      });
    }

    // 6. Param 2
    if (this.channelEfxP2El) {
      this.channelEfxP2El.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        this.efxParam2ValEl.textContent = this.formatEfxParamValue(this.channelEfxSelectEl.value, 2, val);
        if (this.synth && this.selectedTrackId) {
          const norm = this.normalizeEfxParam(this.channelEfxSelectEl.value, 2, val);
          this.synth.setChannelEfxParams(this.selectedTrackId, { param2: norm });
        }
        this.updateChannelStrudelCodeSnippet();
        this.updateStrudelSnippet();
      });
    }
  }

  updateEfxSyncVisibility(efxKey) {
    const efxDef = STRUDEL_EFX_CATALOG[efxKey] || STRUDEL_EFX_CATALOG.none;
    if (this.efxSyncBoxEl) {
      this.efxSyncBoxEl.style.display = efxDef.syncSupported ? "flex" : "none";
    }
  }

  updateEfxParamControls(efxKey) {
    const efxDef = STRUDEL_EFX_CATALOG[efxKey] || STRUDEL_EFX_CATALOG.none;
    const p1 = efxDef.param1;
    const p2 = efxDef.param2;

    this.efxParam1LabelEl.textContent = p1.label;
    this.channelEfxP1El.min = p1.min;
    this.channelEfxP1El.max = p1.max;
    this.channelEfxP1El.step = p1.step || 1;
    this.channelEfxP1El.value = p1.default;
    this.efxParam1ValEl.textContent = `${p1.default} ${p1.unit}`;

    this.efxParam2LabelEl.textContent = p2.label;
    this.channelEfxP2El.min = p2.min;
    this.channelEfxP2El.max = p2.max;
    this.channelEfxP2El.step = p2.step || 1;
    this.channelEfxP2El.value = p2.default;
    this.efxParam2ValEl.textContent = `${p2.default} ${p2.unit}`;

    const isNone = efxKey === "none";
    this.channelEfxP1El.disabled = isNone;
    this.channelEfxP2El.disabled = isNone;
    this.channelEfxDryWetEl.disabled = isNone;
  }

  formatEfxParamValue(efxKey, paramIndex, rawVal) {
    const efxDef = STRUDEL_EFX_CATALOG[efxKey] || STRUDEL_EFX_CATALOG.none;
    const p = paramIndex === 1 ? efxDef.param1 : efxDef.param2;
    return `${rawVal} ${p.unit}`;
  }

  normalizeEfxParam(efxKey, paramIndex, rawVal) {
    const efxDef = STRUDEL_EFX_CATALOG[efxKey] || STRUDEL_EFX_CATALOG.none;
    const p = paramIndex === 1 ? efxDef.param1 : efxDef.param2;
    if (p.max === p.min) return 0;
    return Math.max(0, Math.min(1, (rawVal - p.min) / (p.max - p.min)));
  }

  loadEfxParamsToInspector(trackId) {
    if (!this.synth) return;
    const efx = this.synth.getChannelEfx(trackId);
    const efxKey = efx.type || "none";

    if (this.channelEfxSelectEl) {
      this.channelEfxSelectEl.value = efxKey;
    }

    this.updateEfxParamControls(efxKey);
    this.updateEfxSyncVisibility(efxKey);

    if (this.efxSyncToggleBtnEl) {
      this.efxSyncToggleBtnEl.classList.toggle("active", Boolean(efx.tempoSync));
      this.efxSyncToggleBtnEl.textContent = efx.tempoSync ? "🎵 Tempo Sync: BE" : "🎵 Tempo Sync: KI";
    }
    if (this.efxSyncDivGroupEl) {
      this.efxSyncDivGroupEl.style.display = efx.tempoSync ? "flex" : "none";
    }
    if (this.efxSyncDivSelectEl && efx.syncDivision) {
      this.efxSyncDivSelectEl.value = efx.syncDivision;
    }

    if (this.channelEfxDryWetEl) {
      this.channelEfxDryWetEl.value = efx.dryWet;
      this.channelEfxDryWetValEl.textContent = `${Math.round(efx.dryWet * 100)}%`;
    }

    const efxDef = STRUDEL_EFX_CATALOG[efxKey] || STRUDEL_EFX_CATALOG.none;
    const p1Raw = efxDef.param1.min + efx.param1 * (efxDef.param1.max - efxDef.param1.min);
    const p2Raw = efxDef.param2.min + efx.param2 * (efxDef.param2.max - efxDef.param2.min);

    if (this.channelEfxP1El) {
      this.channelEfxP1El.value = p1Raw;
      this.efxParam1ValEl.textContent = `${Math.round(p1Raw)} ${efxDef.param1.unit}`;
    }

    if (this.channelEfxP2El) {
      this.channelEfxP2El.value = p2Raw;
      this.efxParam2ValEl.textContent = `${p2Raw.toFixed(1)} ${efxDef.param2.unit}`;
    }

    this.updateChannelStrudelCodeSnippet();
  }

  updateChannelStrudelCodeSnippet() {
    if (!this.channelStrudelSnippetEl || !this.selectedTrackId || !this.synth) return;
    const efx = this.synth.getChannelEfx(this.selectedTrackId);
    const efxKey = this.channelEfxSelectEl.value;
    const efxDef = STRUDEL_EFX_CATALOG[efxKey] || STRUDEL_EFX_CATALOG.none;
    const p1Val = Number(this.channelEfxP1El.value);
    const p2Val = Number(this.channelEfxP2El.value);
    const dryWetPct = Math.round(Number(this.channelEfxDryWetEl.value) * 100);

    const syncDiv = (efxDef.syncSupported && efx.tempoSync) ? (efx.syncDivision || "1/8") : null;
    let snippet = efxDef.snippet(this.selectedTrackId, p1Val, p2Val, syncDiv);
    if (efxKey !== "none" && dryWetPct > 0) {
      snippet += `  // Dry/Wet: ${dryWetPct}%`;
    }
    this.channelStrudelSnippetEl.textContent = snippet;
  }

  // --- Sáv Kiválasztása & Szinkronizálása (Mixer, Szekvenszer, Inspector) ---
  selectTrack(trackId) {
    if (!trackId) return;
    this.selectedTrackId = trackId;

    if (trackId === "master") {
      // 1. Master csatorna kiemelése a mixeren
      if (this.mixerChannelsEl) {
        this.mixerChannelsEl.querySelectorAll(".channel-strip").forEach((strip) => {
          strip.classList.toggle("selected", strip.dataset.trackId === "master");
        });
      }

      // 2. Inspector címsor frissítése
      if (this.inspectorTrackLabelEl) {
        this.inspectorTrackLabelEl.textContent = "Master Bus Kimenet";
        this.inspectorTrackLabelEl.style.color = "#f59e0b";
      }

      // 3. Gyorsválasztó gombok deaktiválása
      if (this.inspectorQuickTracksEl) {
        this.inspectorQuickTracksEl.querySelectorAll(".quick-track-btn").forEach((btn) => {
          btn.classList.remove("active");
        });
      }

      // 4. Betöltjük a Master EQ-t és Master EFX-et
      this.loadEqParamsToInspector("master");
      this.loadEfxParamsToInspector("master");

      // 5. Master esetén elrejtjük a hang makró / szinti fület és értesítést jelenítünk meg
      if (this.tabBtnVoiceEl) {
        this.tabBtnVoiceEl.style.display = "none";
      }
      if (this.masterVoiceNoticeEl) {
        this.masterVoiceNoticeEl.style.display = "block";
      }
      if (this.voiceParamsContainerEl) {
        this.voiceParamsContainerEl.style.display = "none";
      }
      if (this.synthControlsContainerEl) {
        this.synthControlsContainerEl.style.display = "none";
      }

      // Ha a makró fül volt nyitva, váltsunk át automatikusan az EQ fülre
      const isVoiceActive = this.tabBtnVoiceEl && this.tabBtnVoiceEl.classList.contains("active");
      if (isVoiceActive) {
        this.tabBtns.forEach((b) => b.classList.remove("active"));
        this.tabContents.forEach((c) => c.classList.remove("active"));
        const eqBtn = document.querySelector('.tab-btn[data-tab="eq"]');
        if (eqBtn) eqBtn.classList.add("active");
        const eqContent = document.getElementById("tabContentEq");
        if (eqContent) eqContent.classList.add("active");
      }
      return;
    }

    const trackObj = this.tracks.find((t) => t.id === trackId);
    const isSynth = trackId.startsWith("synth") || (trackObj && trackObj.type === "synth");

    // Fül és vezérlő konténer láthatóság
    if (this.tabBtnVoiceEl) {
      this.tabBtnVoiceEl.style.display = "";
      this.tabBtnVoiceEl.textContent = isSynth ? "🎹 Szinti & Filter" : "🎛️ Súlyozó / Makró";
    }
    if (this.masterVoiceNoticeEl) {
      this.masterVoiceNoticeEl.style.display = "none";
    }
    if (this.voiceParamsContainerEl) {
      this.voiceParamsContainerEl.style.display = isSynth ? "none" : "";
    }
    if (this.synthControlsContainerEl) {
      this.synthControlsContainerEl.style.display = isSynth ? "" : "none";
    }

    const label = trackObj ? (trackObj.label || trackObj.name || trackId) : trackId;

    // 1. Frissítjük a szekvenszer aktív sáv nevét
    if (this.activeTrackTagEl) {
      this.activeTrackTagEl.textContent = label;
      this.activeTrackTagEl.style.color = (trackObj && trackObj.color) ? trackObj.color : "";
    }

    // 2. Frissítjük az Inspector címsorát
    if (this.inspectorTrackLabelEl) {
      this.inspectorTrackLabelEl.textContent = `${label}`;
      this.inspectorTrackLabelEl.style.color = (trackObj && trackObj.color) ? trackObj.color : "";
    }

    // 3. Kiemeljük a gyorsválasztó gombot
    if (this.inspectorQuickTracksEl) {
      this.inspectorQuickTracksEl.querySelectorAll(".quick-track-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.trackId === trackId);
      });
    }

    // 4. Kiemeljük a mixer csatornasávját
    if (this.mixerChannelsEl) {
      this.mixerChannelsEl.querySelectorAll(".channel-strip").forEach((strip) => {
        strip.classList.toggle("selected", strip.dataset.trackId === trackId);
      });
    }

    // 5. Betöltjük az Inspector mindhárom fülének paramétereit
    if (isSynth) {
      this.loadSynthParamsToInspector(trackId);
    } else {
      this.loadVoiceParamsToInspector(trackId);
    }
    this.loadEqParamsToInspector(trackId);
    this.loadEfxParamsToInspector(trackId);

    // 6. Újrarajzoljuk a fókuszált szekvenszer nézetet erre a sávra!
    if (this.pattern && this.tracks && this.sequencer) {
      this.renderGrid(this.pattern, this.tracks, this.currentPage, trackId, this.probabilities, this.sequencer);
    }
  }

  renderQuickTrackPills(tracks) {
    if (!this.inspectorQuickTracksEl) return;
    this.inspectorQuickTracksEl.innerHTML = "";

    tracks.forEach((track) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-track-btn";
      btn.dataset.trackId = track.id;
      btn.textContent = track.id.toUpperCase();
      btn.title = track.label || track.name || track.id;
      if (track.id === this.selectedTrackId) btn.classList.add("active");

      btn.addEventListener("click", () => {
        this.selectTrack(track.id);
      });

      this.inspectorQuickTracksEl.appendChild(btn);
    });
  }

  // --- FÓKUSZÁLT SZEKVENSZER NÉZET: 3 Különálló Sor (Gate, Velocity, Probability) ---
  renderGrid(pattern, tracks, currentPage = this.currentPage, selectedTrackId = this.selectedTrackId, probabilities = [], sequencer = null) {
    this.tracks = tracks;
    this.pattern = pattern;
    this.probabilities = probabilities;
    this.currentPage = currentPage;
    if (sequencer) this.sequencer = sequencer;
    this.gridEl.innerHTML = "";

    // Ha nincs kiválasztott sáv, az első hangszer sávot választjuk
    if ((!selectedTrackId || selectedTrackId === "master") && tracks.length > 0) {
      this.selectedTrackId = tracks[0].id;
    } else if (selectedTrackId) {
      this.selectedTrackId = selectedTrackId;
    }

    const trackIdx = Math.max(0, tracks.findIndex((t) => t.id === this.selectedTrackId));
    const currentTrack = tracks[trackIdx] || tracks[0];

    // Gyorsváltó gombok az Inspectorban
    this.renderQuickTrackPills(tracks);

    // Oldal gombok aktív állapotának frissítése
    this.setActivePage(this.currentPage);

    // Sáv körhatár beállításainak betöltése a fejlécbe
    const trackSettings = this.sequencer ? this.sequencer.getTrackSettings(trackIdx) : { startStep: 1, endStep: 16, direction: "forward" };
    this.updateTrackLoopControls(trackSettings);

    if (this.activeTrackTagEl && currentTrack) {
      this.activeTrackTagEl.textContent = currentTrack.label || currentTrack.name || currentTrack.id;
      this.activeTrackTagEl.style.color = currentTrack.color || "";
    }

    if (this.laneFilterBtns) {
      const isSynth = currentTrack && currentTrack.type === "synth";
      this.laneFilterBtns.forEach((btn) => {
        const filter = btn.dataset.filter;
        if (filter === "all") btn.textContent = isSynth ? "Mind (7 Sáv)" : "Mind (9 Sáv)";
        if (filter === "main") btn.textContent = isSynth ? "Fő (4 Sáv)" : "Fő (3 Sáv)";
        if (filter === "plocks") btn.textContent = isSynth ? "P-Locks (3 Szűrő)" : "P-Locks (6 Hangszín)";
      });
    }

    const stepOffset = this.currentPage * PAGE_STEPS;
    const minLoopS = Math.min(trackSettings.startStep, trackSettings.endStep) - 1;
    const maxLoopS = Math.max(trackSettings.startStep, trackSettings.endStep) - 1;

    // Fő konténer
    const container = document.createElement("div");
    container.className = "focused-seq-container";

    // FEJLÉC & MICROTIMING SOR: 0–127 Vízszintes Potméter (64 = Griden)
    const headerRow = document.createElement("div");
    headerRow.className = "focused-seq-row focused-seq-header";

    const headerMeta = document.createElement("div");
    headerMeta.className = "seq-row-meta";
    headerMeta.innerHTML = `
      <div class="seq-row-title">↔️ Lépések (Nudge)</div>
      <div class="seq-row-desc">±64 Szegmens (129 szegmens/step)</div>
    `;
    headerRow.appendChild(headerMeta);

    for (let s = 0; s < PAGE_STEPS; s++) {
      const stepIdx = stepOffset + s;
      let rawNudge = this.sequencer ? this.sequencer.getStepMicrotiming(trackIdx, stepIdx) : 0;
      if (rawNudge === 64) rawNudge = 0;
      else if (rawNudge > 64 && rawNudge <= 127) rawNudge = rawNudge - 64;
      const nudgeVal = Math.max(-64, Math.min(64, Number(rawNudge) || 0));

      const cell = document.createElement("div");
      cell.className = "beat-cell nudge-cell";
      cell.dataset.stepIndex = String(stepIdx);
      if (stepIdx >= minLoopS && stepIdx <= maxLoopS) {
        cell.classList.add("in-loop");
      } else {
        cell.classList.add("out-of-loop");
      }

      // 1. Lépésszám és eltolás felirat
      const cellHeader = document.createElement("div");
      cellHeader.className = "nudge-cell-header";

      const stepNumSpan = document.createElement("span");
      stepNumSpan.className = "nudge-step-num";
      stepNumSpan.textContent = String(stepIdx + 1);

      const offsetBadge = document.createElement("span");
      offsetBadge.className = "nudge-val-badge";
      const formatNudge = (n) => {
        const val = Math.max(-64, Math.min(64, Math.round(Number(n) || 0)));
        if (val === 0) return "0";
        return val > 0 ? `+${val}` : `${val}`;
      };
      offsetBadge.textContent = formatNudge(nudgeVal);
      if (nudgeVal > 0) offsetBadge.classList.add("late");
      if (nudgeVal < 0) offsetBadge.classList.add("early");

      cellHeader.appendChild(stepNumSpan);
      cellHeader.appendChild(offsetBadge);
      cell.appendChild(cellHeader);

      // 2. Vízszintes potméter sáv (Track + Bipolar Bar + Center Tick + Thumb)
      const track = document.createElement("div");
      track.className = "nudge-track";

      const centerTick = document.createElement("div");
      centerTick.className = "nudge-center-tick";
      track.appendChild(centerTick);

      const bar = document.createElement("div");
      bar.className = "nudge-bar";
      track.appendChild(bar);

      const thumb = document.createElement("div");
      thumb.className = "nudge-thumb";
      track.appendChild(thumb);

      const updateNudgeVisual = (val) => {
        const clampedVal = Math.max(-64, Math.min(64, Math.round(Number(val) || 0)));
        offsetBadge.textContent = formatNudge(clampedVal);
        offsetBadge.classList.toggle("late", clampedVal > 0);
        offsetBadge.classList.toggle("early", clampedVal < 0);

        // Pozíció 0% (-64 szegmens) .. 50% (0 szegmens) .. 100% (+64 szegmens)
        const pct = ((clampedVal + 64) / 128) * 100;
        thumb.style.left = `${pct}%`;

        if (clampedVal === 0) {
          bar.style.left = "50%";
          bar.style.width = "0%";
          bar.className = "nudge-bar center";
        } else if (clampedVal > 0) {
          const w = (clampedVal / 128) * 100;
          bar.style.left = "50%";
          bar.style.width = `${w}%`;
          bar.className = "nudge-bar late";
        } else {
          const w = (-clampedVal / 128) * 100;
          bar.style.left = `${50 - w}%`;
          bar.style.width = `${w}%`;
          bar.className = "nudge-bar early";
        }
        cell.title = clampedVal === 0 
          ? `Lépés ${stepIdx + 1}: Griden (0)` 
          : `Lépés ${stepIdx + 1} Eltolás: ${clampedVal > 0 ? "+" + clampedVal : clampedVal} szegmens / 129`;
      };

      updateNudgeVisual(nudgeVal);
      cell.appendChild(track);

      // Drag & Wheel események (-64 .. 0 .. +64 szegmens)
      let isDragging = false;
      const handleNudgePointer = (clientX) => {
        const rect = track.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const newNudge = Math.round((frac - 0.5) * 128);
        const clampedNudge = Math.max(-64, Math.min(64, newNudge));
        updateNudgeVisual(clampedNudge);
        if (this.onStepMicrotimingChange) {
          this.onStepMicrotimingChange(trackIdx, stepIdx, clampedNudge);
        }
      };

      cell.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        cell.setPointerCapture(e.pointerId);
        handleNudgePointer(e.clientX);
      });

      cell.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        handleNudgePointer(e.clientX);
      });

      const onPointerEnd = (e) => {
        if (!isDragging) return;
        isDragging = false;
        try { cell.releasePointerCapture(e.pointerId); } catch (_) { }
      };
      cell.addEventListener("pointerup", onPointerEnd);
      cell.addEventListener("pointercancel", onPointerEnd);

      // Dupla kattintás: Visszaállítás pontos gridre (0)
      cell.addEventListener("dblclick", () => {
        updateNudgeVisual(0);
        if (this.onStepMicrotimingChange) {
          this.onStepMicrotimingChange(trackIdx, stepIdx, 0);
        }
      });

      // Egérgörgő: +/- 1 finomhangolás (-64 .. 0 .. +64)
      cell.addEventListener("wheel", (e) => {
        e.preventDefault();
        let curNudge = this.sequencer ? this.sequencer.getStepMicrotiming(trackIdx, stepIdx) : 0;
        if (curNudge === 64) curNudge = 0;
        const delta = e.deltaY < 0 ? 1 : -1;
        const newNudge = Math.max(-64, Math.min(64, curNudge + delta));
        updateNudgeVisual(newNudge);
        if (this.onStepMicrotimingChange) {
          this.onStepMicrotimingChange(trackIdx, stepIdx, newNudge);
        }
      });

      headerRow.appendChild(cell);
    }
    container.appendChild(headerRow);

    // SZINTETIZÁTOR SÁV: 🎹 Melodikus Hangmagasság / Hangjegy (Pitch / Note) sor
    if (currentTrack.type === "synth") {
      const pitchRow = document.createElement("div");
      pitchRow.className = "focused-seq-row";

      const pitchMeta = document.createElement("div");
      pitchMeta.className = "seq-row-meta";
      pitchMeta.innerHTML = `
        <div class="seq-row-title" style="color:${currentTrack.color || '#a855f7'}">🎹 Hangjegy (Pitch)</div>
        <div class="seq-row-desc">MIDI 24–84 (C1 .. C6)</div>
      `;
      pitchRow.appendChild(pitchMeta);

      for (let s = 0; s < PAGE_STEPS; s++) {
        const stepIdx = stepOffset + s;
        const curPitch = this.sequencer ? this.sequencer.getStepPitch(trackIdx, stepIdx) : (currentTrack.defaultNote || 60);

        const slot = document.createElement("div");
        slot.className = "step-fader-slot pitch";
        slot.dataset.stepIndex = String(stepIdx);
        if (stepIdx < minLoopS || stepIdx > maxLoopS) slot.classList.add("out-of-loop");

        const fill = document.createElement("div");
        fill.className = "pitch-fill";
        const pitchFrac = Math.max(0, Math.min(1, (curPitch - 24) / (84 - 24)));
        fill.style.height = `${pitchFrac * 100}%`;
        slot.appendChild(fill);

        const valLabel = document.createElement("div");
        valLabel.className = "pitch-val";
        valLabel.textContent = midiNoteToName(curPitch);
        valLabel.title = `MIDI Note ${curPitch} (${midiNoteToName(curPitch)}) - Húzd fel/le a módosításhoz`;
        slot.appendChild(valLabel);

        const updatePitchVisual = (newNote) => {
          const clamped = Math.max(24, Math.min(84, Math.round(Number(newNote))));
          const frac = (clamped - 24) / (84 - 24);
          fill.style.height = `${frac * 100}%`;
          valLabel.textContent = midiNoteToName(clamped);
          valLabel.title = `MIDI Note ${clamped} (${midiNoteToName(clamped)})`;
          if (this.sequencer) {
            this.sequencer.setStepPitch(trackIdx, stepIdx, clamped);
          }
          if (this.onStepPitchChange) {
            this.onStepPitchChange(trackIdx, stepIdx, clamped);
          }
        };

        let isDragging = false;
        const handlePitchPointer = (clientY) => {
          const rect = slot.getBoundingClientRect();
          const frac = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
          const newNote = Math.round(24 + frac * (84 - 24));
          updatePitchVisual(newNote);
        };

        slot.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          isDragging = true;
          slot.setPointerCapture(e.pointerId);
          handlePitchPointer(e.clientY);
        });

        slot.addEventListener("pointermove", (e) => {
          if (!isDragging) return;
          handlePitchPointer(e.clientY);
        });

        const onPointerEnd = (e) => {
          if (!isDragging) return;
          isDragging = false;
          try { slot.releasePointerCapture(e.pointerId); } catch (_) { }
        };
        slot.addEventListener("pointerup", onPointerEnd);
        slot.addEventListener("pointercancel", onPointerEnd);

        slot.addEventListener("dblclick", () => {
          updatePitchVisual(currentTrack.defaultNote || 60);
        });

        slot.addEventListener("wheel", (e) => {
          e.preventDefault();
          const cur = this.sequencer ? this.sequencer.getStepPitch(trackIdx, stepIdx) : 60;
          const delta = e.deltaY < 0 ? 1 : -1;
          updatePitchVisual(cur + delta);
        });

        pitchRow.appendChild(slot);
      }
      container.appendChild(pitchRow);
    }

    // 1. SOR: 🥁 Lépés lerakás / Gate (ON / OFF)
    const gateRow = document.createElement("div");
    gateRow.className = "focused-seq-row";

    const gateMeta = document.createElement("div");
    gateMeta.className = "seq-row-meta";
    gateMeta.innerHTML = `
      <div class="seq-row-title">🥁 Lerakás (Gate)</div>
      <div class="seq-row-desc">Be / Ki kapcsolás</div>
    `;
    gateRow.appendChild(gateMeta);

    for (let s = 0; s < PAGE_STEPS; s++) {
      const stepIdx = stepOffset + s;
      const vel = pattern[trackIdx] ? pattern[trackIdx][stepIdx] : 0;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "step-gate-btn";
      btn.dataset.stepIndex = String(stepIdx);

      if (vel > 0) btn.classList.add("active");
      if (stepIdx < minLoopS || stepIdx > maxLoopS) btn.classList.add("out-of-loop");

      btn.innerHTML = `
        <span class="step-led"></span>
        <span style="font-size:0.75rem;font-weight:700;">${stepIdx + 1}</span>
      `;

      btn.addEventListener("click", () => {
        if (this.onStepClick) {
          const newVel = this.onStepClick(trackIdx, stepIdx, btn);
          btn.classList.toggle("active", newVel > 0);
          // Frissítjük a kapcsolódó velocity fader értéket is
          const velSlot = container.querySelector(`.step-fader-slot.velocity[data-step-index="${stepIdx}"]`);
          if (velSlot) {
            velSlot.querySelector(".step-fader-fill").style.height = `${(newVel / 127) * 100}%`;
            velSlot.querySelector(".step-fader-val").textContent = String(newVel);
          }
        }
      });

      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (this.onStepRightClick) {
          this.onStepRightClick(trackIdx, stepIdx, btn);
          btn.classList.remove("active");
          const velSlot = container.querySelector(`.step-fader-slot.velocity[data-step-index="${stepIdx}"]`);
          if (velSlot) {
            velSlot.querySelector(".step-fader-fill").style.height = "0%";
            velSlot.querySelector(".step-fader-val").textContent = "0";
          }
        }
      });

      gateRow.appendChild(btn);
    }
    container.appendChild(gateRow);

    // 2. SOR: ⚡ Velocity (0–127) KÜLÖN SORBAN
    const velRow = document.createElement("div");
    velRow.className = "focused-seq-row";

    const velMeta = document.createElement("div");
    velMeta.className = "seq-row-meta";
    velMeta.innerHTML = `
      <div class="seq-row-title">⚡ Velocity</div>
      <div class="seq-row-desc">0–127 MIDI Dinamika</div>
    `;
    velRow.appendChild(velMeta);

    for (let s = 0; s < PAGE_STEPS; s++) {
      const stepIdx = stepOffset + s;
      const vel = pattern[trackIdx] ? pattern[trackIdx][stepIdx] : 0;

      const slot = document.createElement("div");
      slot.className = "step-fader-slot velocity";
      slot.dataset.stepIndex = String(stepIdx);
      if (stepIdx < minLoopS || stepIdx > maxLoopS) slot.classList.add("out-of-loop");

      const fill = document.createElement("div");
      fill.className = "step-fader-fill";
      fill.style.height = `${(vel / 127) * 100}%`;
      slot.appendChild(fill);

      const valLabel = document.createElement("div");
      valLabel.className = "step-fader-val";
      valLabel.textContent = String(vel);
      slot.appendChild(valLabel);

      // Pointer húzás a velocity beállításához (0..127)
      let isDragging = false;
      const handleVelPointer = (clientY) => {
        const rect = slot.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
        const newVel = Math.round(frac * 127);
        fill.style.height = `${(newVel / 127) * 100}%`;
        valLabel.textContent = String(newVel);

        if (this.onStepVelocityChange) {
          this.onStepVelocityChange(trackIdx, stepIdx, newVel);
        }
        // Ha > 0, aktiváljuk a gate gombot is
        const gateBtn = container.querySelector(`.step-gate-btn[data-step-index="${stepIdx}"]`);
        if (gateBtn) {
          gateBtn.classList.toggle("active", newVel > 0);
        }
      };

      slot.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        slot.setPointerCapture(e.pointerId);
        handleVelPointer(e.clientY);
      });

      slot.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        handleVelPointer(e.clientY);
      });

      const onPointerEnd = (e) => {
        if (!isDragging) return;
        isDragging = false;
        try { slot.releasePointerCapture(e.pointerId); } catch (_) { }
      };
      slot.addEventListener("pointerup", onPointerEnd);
      slot.addEventListener("pointercancel", onPointerEnd);

      // Egérgörgő finomhangolás (+/- 5 velocity)
      slot.addEventListener("wheel", (e) => {
        e.preventDefault();
        const cur = pattern[trackIdx] ? pattern[trackIdx][stepIdx] : 0;
        const delta = e.deltaY < 0 ? 5 : -5;
        const newVel = Math.max(0, Math.min(127, cur + delta));
        fill.style.height = `${(newVel / 127) * 100}%`;
        valLabel.textContent = String(newVel);
        if (this.onStepVelocityChange) {
          this.onStepVelocityChange(trackIdx, stepIdx, newVel);
        }
        const gateBtn = container.querySelector(`.step-gate-btn[data-step-index="${stepIdx}"]`);
        if (gateBtn) {
          gateBtn.classList.toggle("active", newVel > 0);
        }
      });

      velRow.appendChild(slot);
    }

    // 3. SOR: 🎲 Valószínűség (0–100%) KÜLÖN SORBAN
    const probRow = document.createElement("div");
    probRow.className = "focused-seq-row";

    const probMeta = document.createElement("div");
    probMeta.className = "seq-row-meta";
    probMeta.innerHTML = `
      <div class="seq-row-title">🎲 Valószínűség</div>
      <div class="seq-row-desc">0–100% Lejátszási esély</div>
    `;
    probRow.appendChild(probMeta);

    for (let s = 0; s < PAGE_STEPS; s++) {
      const stepIdx = stepOffset + s;
      const prob = (probabilities && probabilities[trackIdx]) ? probabilities[trackIdx][stepIdx] : 100;

      const slot = document.createElement("div");
      slot.className = "step-fader-slot probability";
      slot.dataset.stepIndex = String(stepIdx);
      if (stepIdx < minLoopS || stepIdx > maxLoopS) slot.classList.add("out-of-loop");

      const fill = document.createElement("div");
      fill.className = "step-fader-fill";
      fill.style.height = `${prob}%`;
      slot.appendChild(fill);

      const valLabel = document.createElement("div");
      valLabel.className = "step-fader-val";
      valLabel.textContent = `${prob}%`;
      slot.appendChild(valLabel);

      // Pointer húzás a valószínűség beállításához (0..100%)
      let isDragging = false;
      const handleProbPointer = (clientY) => {
        const rect = slot.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
        const newProb = Math.round(frac * 100);
        fill.style.height = `${newProb}%`;
        valLabel.textContent = `${newProb}%`;

        if (this.onStepProbabilityChange) {
          this.onStepProbabilityChange(trackIdx, stepIdx, newProb);
        }
      };

      slot.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        slot.setPointerCapture(e.pointerId);
        handleProbPointer(e.clientY);
      });

      slot.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        handleProbPointer(e.clientY);
      });

      const onPointerEnd = (e) => {
        if (!isDragging) return;
        isDragging = false;
        try { slot.releasePointerCapture(e.pointerId); } catch (_) { }
      };
      slot.addEventListener("pointerup", onPointerEnd);
      slot.addEventListener("pointercancel", onPointerEnd);

      // Egérgörgő finomhangolás (+/- 5%)
      slot.addEventListener("wheel", (e) => {
        e.preventDefault();
        const cur = (probabilities && probabilities[trackIdx]) ? probabilities[trackIdx][stepIdx] : 100;
        const delta = e.deltaY < 0 ? 5 : -5;
        const newProb = Math.max(0, Math.min(100, cur + delta));
        fill.style.height = `${newProb}%`;
        valLabel.textContent = `${newProb}%`;
        if (this.onStepProbabilityChange) {
          this.onStepProbabilityChange(trackIdx, stepIdx, newProb);
        }
      });

      probRow.appendChild(slot);
    }

    const showMain = this.activeLaneFilter === "all" || this.activeLaneFilter === "main";
    const showPlocks = this.activeLaneFilter === "all" || this.activeLaneFilter === "plocks";

    if (showMain) {
      container.appendChild(velRow);
      container.appendChild(probRow);
    }

    // 4..9. SOROK: Lépés-automatizálási (P-Lock) sávok (0–127 MIDI skála)
    if (showPlocks) {
      const plockDefs = currentTrack.type === "synth" ? STEP_SYNTH_PARAMS : STEP_VOICE_PARAMS;
      plockDefs.forEach((paramDef) => {
        const pRow = document.createElement("div");
        pRow.className = "focused-seq-row";

        const pMeta = document.createElement("div");
        pMeta.className = "seq-row-meta";
        pMeta.innerHTML = `
          <div class="seq-row-title" style="color:${paramDef.color}">🎛️ ${paramDef.label}</div>
          <div class="seq-row-desc">${paramDef.desc}</div>
        `;
        pRow.appendChild(pMeta);

        for (let s = 0; s < PAGE_STEPS; s++) {
          const stepIdx = stepOffset + s;
          const val127 = this.sequencer
            ? this.sequencer.getStepVoiceParam(trackIdx, paramDef.key, stepIdx)
            : paramDef.default127;

          const slot = document.createElement("div");
          slot.className = `step-fader-slot p-lock ${paramDef.key}`;
          slot.dataset.stepIndex = String(stepIdx);
          slot.dataset.paramKey = paramDef.key;
          if (stepIdx < minLoopS || stepIdx > maxLoopS) slot.classList.add("out-of-loop");

          const fill = document.createElement("div");
          fill.className = "step-fader-fill";
          fill.style.height = `${(val127 / 127) * 100}%`;
          slot.appendChild(fill);

          const valLabel = document.createElement("div");
          valLabel.className = "step-fader-val";
          valLabel.textContent = String(val127);
          valLabel.title = paramDef.format(paramDef.toValue(val127));
          slot.appendChild(valLabel);

          let isDragging = false;
          const handleParamPointer = (clientY) => {
            const rect = slot.getBoundingClientRect();
            const frac = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
            const newVal127 = Math.round(frac * 127);
            fill.style.height = `${(newVal127 / 127) * 100}%`;
            valLabel.textContent = String(newVal127);
            valLabel.title = paramDef.format(paramDef.toValue(newVal127));

            if (this.onStepVoiceParamChange) {
              this.onStepVoiceParamChange(trackIdx, paramDef.key, stepIdx, newVal127);
            }
          };

          slot.addEventListener("pointerdown", (e) => {
            if (e.button !== 0) return;
            isDragging = true;
            slot.setPointerCapture(e.pointerId);
            handleParamPointer(e.clientY);
          });

          slot.addEventListener("pointermove", (e) => {
            if (!isDragging) return;
            handleParamPointer(e.clientY);
          });

          const onPointerEnd = (e) => {
            if (!isDragging) return;
            isDragging = false;
            try { slot.releasePointerCapture(e.pointerId); } catch (_) { }
          };
          slot.addEventListener("pointerup", onPointerEnd);
          slot.addEventListener("pointercancel", onPointerEnd);

          slot.addEventListener("wheel", (e) => {
            e.preventDefault();
            const curVal = this.sequencer
              ? this.sequencer.getStepVoiceParam(trackIdx, paramDef.key, stepIdx)
              : paramDef.default127;
            const delta = e.deltaY < 0 ? 4 : -4;
            const newVal127 = Math.max(0, Math.min(127, curVal + delta));
            fill.style.height = `${(newVal127 / 127) * 100}%`;
            valLabel.textContent = String(newVal127);
            valLabel.title = paramDef.format(paramDef.toValue(newVal127));
            if (this.onStepVoiceParamChange) {
              this.onStepVoiceParamChange(trackIdx, paramDef.key, stepIdx, newVal127);
            }
          });

          pRow.appendChild(slot);
        }
        container.appendChild(pRow);
      });
    }

    this.gridEl.appendChild(container);
  }

  // --- Mixer Konzol Kirajzolása (Dobhangok Neveivel és Dedikált MASTER sávval) ---
  renderMixer(tracks, synth) {
    if (!this.mixerChannelsEl) return;
    this.mixerChannelsEl.innerHTML = "";

    // 1. Dobhang és Szintetizátor csatornasávok kirajzolása
    tracks.forEach((track) => {
      const ch = synth ? synth.getOrCreateChannel(track.id) : null;
      const strip = document.createElement("div");
      strip.className = "channel-strip";
      strip.dataset.trackId = track.id;
      if (track.id === this.selectedTrackId) {
        strip.classList.add("selected");
      }

      const isSynth = track.type === "synth";
      if (isSynth) {
        strip.classList.add("synth-strip", `synth-${track.id.replace('synth', '')}`);
      }

      // Fejléc: Csak a hangszer neve! (NEM a note szám)
      const title = document.createElement("div");
      title.className = "ch-title";
      const lbl = track.label || track.name || track.id;
      title.title = lbl;
      if (isSynth) {
        title.style.color = track.color;
        const settings = synth ? synth.getSynthSettings(track.id) : null;
        const modelKey = settings ? settings.modelKey : (track.id === "synth1" ? "acid303" : (track.id === "synth2" ? "juno" : "pluck"));
        const modelName = SYNTH_MODELS[modelKey] ? SYNTH_MODELS[modelKey].name.split(" ")[1] || SYNTH_MODELS[modelKey].name : "Synth";
        title.innerHTML = `<span>${track.shortLabel || lbl}</span><span class="synth-model-tag">${modelName}</span>`;
      } else {
        title.textContent = lbl.split("(")[0].trim();
      }

      strip.addEventListener("click", (e) => {
        if (!e.target.closest(".fader-slot") && !e.target.closest("button") && !e.target.closest("input")) {
          this.selectTrack(track.id);
        }
      });

      strip.appendChild(title);

      // Panorama csúszka
      const panGroup = document.createElement("div");
      panGroup.className = "pan-group";

      const panHeader = document.createElement("div");
      panHeader.className = "pan-header";
      panHeader.innerHTML = `<span>Pan</span><span class="pan-val">C</span>`;

      const formatPan = (p) => p === 0 ? "C" : (p < 0 ? `L${Math.round(Math.abs(p) * 50)}` : `R${Math.round(p * 50)}`);

      const panSlider = document.createElement("input");
      panSlider.type = "range";
      panSlider.className = "pan-slider";
      panSlider.min = "-1";
      panSlider.max = "1";
      panSlider.step = "0.05";
      const initialPan = ch ? ch.pan : 0;
      panSlider.value = String(initialPan);
      panHeader.querySelector(".pan-val").textContent = formatPan(initialPan);

      panSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        panHeader.querySelector(".pan-val").textContent = formatPan(val);
        if (synth) synth.setTrackPan(track.id, val);
        this.updateStrudelSnippet();
      });

      panSlider.addEventListener("dblclick", () => {
        panSlider.value = "0";
        panHeader.querySelector(".pan-val").textContent = "C";
        if (synth) synth.setTrackPan(track.id, 0);
        this.updateStrudelSnippet();
      });

      panGroup.appendChild(panHeader);
      panGroup.appendChild(panSlider);
      strip.appendChild(panGroup);

      // DAW Fader
      const faderContainer = document.createElement("div");
      faderContainer.className = "fader-vertical-container";

      const scaleEl = document.createElement("div");
      scaleEl.className = "fader-scale";
      scaleEl.innerHTML = `
        <span class="plus">+3</span>
        <span class="zero">0</span>
        <span>-6</span>
        <span>-12</span>
        <span>-∞</span>
      `;
      faderContainer.appendChild(scaleEl);

      const faderSlot = document.createElement("div");
      faderSlot.className = "fader-slot";
      faderSlot.dataset.trackId = track.id;
      faderSlot.tabIndex = 0;

      const groove = document.createElement("div");
      groove.className = "fader-groove";
      faderSlot.appendChild(groove);

      const fill = document.createElement("div");
      fill.className = "fader-fill";
      faderSlot.appendChild(fill);

      const cap = document.createElement("div");
      cap.className = "fader-cap";
      const capLine = document.createElement("div");
      capLine.className = "fader-cap-line";
      cap.appendChild(capLine);
      faderSlot.appendChild(cap);

      faderContainer.appendChild(faderSlot);
      strip.appendChild(faderContainer);

      const dbBadge = document.createElement("div");
      dbBadge.className = "fader-db-badge";
      dbBadge.title = "Dupla kattintás: 0.0 dB";
      strip.appendChild(dbBadge);

      const initialVol = ch ? ch.volume : 1.0;
      const updateFaderVisual = (vol) => {
        const frac = this.volToFrac(vol);
        const pct = frac * 100;
        fill.style.height = `calc(${pct}% * 0.88)`;
        cap.style.bottom = `clamp(2px, calc(${pct}% - 8px), calc(100% - 18px))`;
        dbBadge.textContent = this.volToDbText(vol);
        faderSlot.setAttribute("aria-valuenow", vol.toFixed(2));
      };
      updateFaderVisual(initialVol);

      let isDragging = false;
      const handlePointer = (clientY) => {
        const rect = faderSlot.getBoundingClientRect();
        const usableTop = rect.top + 8;
        const usableBottom = rect.bottom - 8;
        const clampedY = Math.max(usableTop, Math.min(usableBottom, clientY));
        const frac = 1 - (clampedY - usableTop) / (usableBottom - usableTop);
        const newVol = Math.round(this.fracToVol(frac) * 100) / 100;

        updateFaderVisual(newVol);
        if (synth) synth.setTrackVolume(track.id, newVol);
      };

      faderSlot.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        faderSlot.setPointerCapture(e.pointerId);
        this.selectTrack(track.id);
        handlePointer(e.clientY);
      });

      faderSlot.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        handlePointer(e.clientY);
      });

      const onPointerEnd = (e) => {
        if (!isDragging) return;
        isDragging = false;
        try { faderSlot.releasePointerCapture(e.pointerId); } catch (_) { }
        this.updateStrudelSnippet();
      };
      faderSlot.addEventListener("pointerup", onPointerEnd);
      faderSlot.addEventListener("pointercancel", onPointerEnd);

      const resetToUnity = () => {
        updateFaderVisual(1.0);
        if (synth) synth.setTrackVolume(track.id, 1.0);
        this.updateStrudelSnippet();
      };
      faderSlot.addEventListener("dblclick", resetToUnity);
      dbBadge.addEventListener("dblclick", resetToUnity);

      faderSlot.addEventListener("wheel", (e) => {
        e.preventDefault();
        const currentChannel = synth ? synth.getOrCreateChannel(track.id) : null;
        const curVol = currentChannel ? currentChannel.volume : 1.0;
        const delta = e.deltaY < 0 ? 0.04 : -0.04;
        const newVol = Math.max(0, Math.min(1.5, Math.round((curVol + delta) * 100) / 100));
        updateFaderVisual(newVol);
        if (synth) synth.setTrackVolume(track.id, newVol);
        this.updateStrudelSnippet();
      });

      // Mute / Solo Gombok
      const btnsGroup = document.createElement("div");
      btnsGroup.className = "ch-bottom-btns";

      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.className = "btn-ms mute";
      muteBtn.textContent = "M";
      muteBtn.title = "Némítás (Mute)";
      if (ch && ch.muted) muteBtn.classList.add("active");

      muteBtn.addEventListener("click", () => {
        const isMuted = muteBtn.classList.toggle("active");
        if (synth) synth.setTrackMute(track.id, isMuted);
        this.updateStrudelSnippet();
      });

      const soloBtn = document.createElement("button");
      soloBtn.type = "button";
      soloBtn.className = "btn-ms solo";
      soloBtn.textContent = "S";
      soloBtn.title = "Szólózás (Solo)";
      if (ch && ch.soloed) soloBtn.classList.add("active");

      soloBtn.addEventListener("click", () => {
        const isSoloed = soloBtn.classList.toggle("active");
        if (synth) synth.setTrackSolo(track.id, isSoloed);
        this.updateStrudelSnippet();
      });

      btnsGroup.appendChild(muteBtn);
      btnsGroup.appendChild(soloBtn);
      strip.appendChild(btnsGroup);

      this.mixerChannelsEl.appendChild(strip);
    });

    // 2. DEDIKÁLT MASTER CSATORNASÁV A JOBB OLDALON
    const masterCh = synth ? synth.getOrCreateChannel("master") : null;
    const masterStrip = document.createElement("div");
    masterStrip.className = "channel-strip master-strip";
    masterStrip.dataset.trackId = "master";
    if (this.selectedTrackId === "master") {
      masterStrip.classList.add("selected");
    }

    const masterTitle = document.createElement("div");
    masterTitle.className = "ch-title";
    masterTitle.textContent = "MASTER BUS";
    masterTitle.title = "Kattints a Master effektek és EQ beállításához";
    masterStrip.appendChild(masterTitle);

    masterStrip.addEventListener("click", (e) => {
      if (!e.target.closest(".fader-slot") && !e.target.closest("button") && !e.target.closest("input")) {
        this.selectTrack("master");
      }
    });

    // Master Pan
    const mPanGroup = document.createElement("div");
    mPanGroup.className = "pan-group";
    const mPanHeader = document.createElement("div");
    mPanHeader.className = "pan-header";
    mPanHeader.innerHTML = `<span>Pan</span><span class="pan-val">C</span>`;

    const formatPan = (p) => p === 0 ? "C" : (p < 0 ? `L${Math.round(Math.abs(p) * 50)}` : `R${Math.round(p * 50)}`);

    const mPanSlider = document.createElement("input");
    mPanSlider.type = "range";
    mPanSlider.className = "pan-slider";
    mPanSlider.min = "-1";
    mPanSlider.max = "1";
    mPanSlider.step = "0.05";
    const initialMPan = masterCh ? masterCh.pan : 0;
    mPanSlider.value = String(initialMPan);
    mPanHeader.querySelector(".pan-val").textContent = formatPan(initialMPan);

    mPanSlider.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      mPanHeader.querySelector(".pan-val").textContent = formatPan(val);
      if (synth) synth.setTrackPan("master", val);
      this.updateStrudelSnippet();
    });

    mPanSlider.addEventListener("dblclick", () => {
      mPanSlider.value = "0";
      mPanHeader.querySelector(".pan-val").textContent = "C";
      if (synth) synth.setTrackPan("master", 0);
      this.updateStrudelSnippet();
    });

    mPanGroup.appendChild(mPanHeader);
    mPanGroup.appendChild(mPanSlider);
    masterStrip.appendChild(mPanGroup);

    // Master Fader
    const mFaderContainer = document.createElement("div");
    mFaderContainer.className = "fader-vertical-container";

    const mScaleEl = document.createElement("div");
    mScaleEl.className = "fader-scale";
    mScaleEl.innerHTML = `
      <span class="plus">+3</span>
      <span class="zero">0</span>
      <span>-6</span>
      <span>-12</span>
      <span>-∞</span>
    `;
    mFaderContainer.appendChild(mScaleEl);

    const mFaderSlot = document.createElement("div");
    mFaderSlot.className = "fader-slot";
    mFaderSlot.dataset.trackId = "master";
    mFaderSlot.tabIndex = 0;

    const mGroove = document.createElement("div");
    mGroove.className = "fader-groove";
    mFaderSlot.appendChild(mGroove);

    const mFill = document.createElement("div");
    mFill.className = "fader-fill";
    mFaderSlot.appendChild(mFill);

    const mCap = document.createElement("div");
    mCap.className = "fader-cap";
    const mCapLine = document.createElement("div");
    mCapLine.className = "fader-cap-line";
    mCap.appendChild(mCapLine);
    mFaderSlot.appendChild(mCap);

    mFaderContainer.appendChild(mFaderSlot);
    masterStrip.appendChild(mFaderContainer);

    const mDbBadge = document.createElement("div");
    mDbBadge.className = "fader-db-badge";
    mDbBadge.title = "Dupla kattintás: 0.0 dB";
    masterStrip.appendChild(mDbBadge);

    const initialMVol = masterCh ? masterCh.volume : 0.9;
    const updateMFaderVisual = (vol) => {
      const frac = this.volToFrac(vol);
      const pct = frac * 100;
      mFill.style.height = `calc(${pct}% * 0.88)`;
      mCap.style.bottom = `clamp(2px, calc(${pct}% - 8px), calc(100% - 18px))`;
      mDbBadge.textContent = this.volToDbText(vol);
      mFaderSlot.setAttribute("aria-valuenow", vol.toFixed(2));
    };
    updateMFaderVisual(initialMVol);

    let isMDragging = false;
    const handleMPointer = (clientY) => {
      const rect = mFaderSlot.getBoundingClientRect();
      const usableTop = rect.top + 8;
      const usableBottom = rect.bottom - 8;
      const clampedY = Math.max(usableTop, Math.min(usableBottom, clientY));
      const frac = 1 - (clampedY - usableTop) / (usableBottom - usableTop);
      const newVol = Math.round(this.fracToVol(frac) * 100) / 100;

      updateMFaderVisual(newVol);
      if (synth) synth.setTrackVolume("master", newVol);
    };

    mFaderSlot.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      isMDragging = true;
      mFaderSlot.setPointerCapture(e.pointerId);
      this.selectTrack("master");
      handleMPointer(e.clientY);
    });

    mFaderSlot.addEventListener("pointermove", (e) => {
      if (!isMDragging) return;
      handleMPointer(e.clientY);
    });

    const onMPointerEnd = (e) => {
      if (!isMDragging) return;
      isMDragging = false;
      try { mFaderSlot.releasePointerCapture(e.pointerId); } catch (_) { }
      this.updateStrudelSnippet();
    };
    mFaderSlot.addEventListener("pointerup", onMPointerEnd);
    mFaderSlot.addEventListener("pointercancel", onMPointerEnd);

    const resetMUnity = () => {
      updateMFaderVisual(1.0);
      if (synth) synth.setTrackVolume("master", 1.0);
      this.updateStrudelSnippet();
    };
    mFaderSlot.addEventListener("dblclick", resetMUnity);
    mDbBadge.addEventListener("dblclick", resetMUnity);

    mFaderSlot.addEventListener("wheel", (e) => {
      e.preventDefault();
      const curVol = masterCh ? masterCh.volume : 0.9;
      const delta = e.deltaY < 0 ? 0.04 : -0.04;
      const newVol = Math.max(0, Math.min(1.5, Math.round((curVol + delta) * 100) / 100));
      updateMFaderVisual(newVol);
      if (synth) synth.setTrackVolume("master", newVol);
      this.updateStrudelSnippet();
    });

    // Master Mute
    const mBtnsGroup = document.createElement("div");
    mBtnsGroup.className = "ch-bottom-btns";

    const mMuteBtn = document.createElement("button");
    mMuteBtn.type = "button";
    mMuteBtn.className = "btn-ms mute";
    mMuteBtn.textContent = "MUTE";
    mMuteBtn.style.flex = "1";
    mMuteBtn.title = "Master Némítás (Mute)";
    if (masterCh && masterCh.muted) mMuteBtn.classList.add("active");

    mMuteBtn.addEventListener("click", () => {
      const isMuted = mMuteBtn.classList.toggle("active");
      if (synth) synth.setTrackMute("master", isMuted);
      this.updateStrudelSnippet();
    });

    mBtnsGroup.appendChild(mMuteBtn);
    masterStrip.appendChild(mBtnsGroup);

    this.mixerChannelsEl.appendChild(masterStrip);
  }

  // --- Playhead lépés-kijelzés az aktuálisan kiválasztott sávhoz ---
  updatePlayhead(stepEvents, globalStep, isPlaying) {
    // Keressük meg a kiválasztott sáv aktuális lépését
    let activeStep = -1;
    if (isPlaying) {
      if (Array.isArray(stepEvents)) {
        const ev = stepEvents.find((e) => e.track && e.track.id === this.selectedTrackId);
        activeStep = ev ? ev.step : globalStep;
      } else {
        activeStep = globalStep;
      }
    }

    const playPage = activeStep >= 0 ? Math.floor(activeStep / PAGE_STEPS) : -1;

    // 1. Oldal gombok LED-jeinek frissítése
    if (this.pageBtns) {
      this.pageBtns.forEach((btn) => {
        const pIdx = Number(btn.dataset.page);
        const led = btn.querySelector(".page-led");
        if (led) {
          led.classList.toggle("current", isPlaying && pIdx === playPage);
        }
      });
    }

    // 2. Auto-követés
    if (this.autoFollow && isPlaying && playPage >= 0 && playPage !== this.currentPage) {
      if (this.onPageChange) {
        this.onPageChange(playPage);
      }
      return;
    }

    // 3. A rács aktuális lépésének kiemelése a látható oldalon
    const isCurrentPagePlaying = isPlaying && playPage === this.currentPage;
    const stepInPage = activeStep >= 0 ? (activeStep % PAGE_STEPS) : -1;

    const beatCells = this.gridEl.querySelectorAll(".beat-cell");
    beatCells.forEach((el, idx) => {
      if (isCurrentPagePlaying && idx === stepInPage) {
        el.classList.add("current");
      } else {
        el.classList.remove("current");
      }
    });

    const gateBtns = this.gridEl.querySelectorAll(".step-gate-btn");
    gateBtns.forEach((btn, idx) => {
      if (isCurrentPagePlaying && idx === stepInPage) {
        btn.classList.add("current");
      } else {
        btn.classList.remove("current");
      }
    });

    const faderSlots = this.gridEl.querySelectorAll(".step-fader-slot");
    faderSlots.forEach((slot) => {
      const stepIdx = Number(slot.dataset.stepIndex);
      if (isCurrentPagePlaying && stepIdx === activeStep) {
        slot.classList.add("current");
      } else {
        slot.classList.remove("current");
      }
    });
  }

  // --- Strudel Footer Másolás & Megnyitás ---
  initStrudelFooter() {
    if (this.copyStrudelBtnEl) {
      this.copyStrudelBtnEl.addEventListener("click", async () => {
        const code = this.strudelFullSnippet || (this.strudelMiniSnippetEl ? this.strudelMiniSnippetEl.textContent : "");
        try {
          await navigator.clipboard.writeText(code);
          if (this.copySuccessMsgEl) {
            this.copySuccessMsgEl.textContent = "✓ Strudel kód kimásolva! Illeszd be a strudel.cc oldalon és nyomj Ctrl+Enter-t!";
            this.copySuccessMsgEl.style.display = "block";
            setTimeout(() => {
              this.copySuccessMsgEl.style.display = "none";
            }, 6000);
          }
        } catch (e) {
          alert("Kérlek másold ki a kódot a vágólapra!");
        }
      });
    }

    if (this.openStrudelBtnEl) {
      this.openStrudelBtnEl.addEventListener("click", () => {
        window.open("https://strudel.cc", "_blank");
      });
    }
  }

  updateStrudelSnippet(portName = null, profile = null) {
    if (!this.strudelMiniSnippetEl) return;
    const outPort = portName || (this.midiOutSelectEl && this.midiOutSelectEl.selectedIndex >= 0 ? this.midiOutSelectEl.options[this.midiOutSelectEl.selectedIndex]?.text : null);
    let cleanPort = "loopMIDI Port";
    if (outPort && outPort !== "nincs kimenet" && outPort !== "nincs bemenet") {
      cleanPort = outPort.replace(/['"\\]/g, "").trim();
    }
    if (!cleanPort) cleanPort = "loopMIDI Port";

    const bankMap = {
      rolandtr808: "RolandTR808",
      rolandtr909: "RolandTR909",
      rolandtr707: "RolandTR707",
      rolandtr606: "RolandTR606",
      linndrum: "LinnDrum",
      linn9000: "Linn9000",
      linnlm1: "LinnLM1",
      akaimpc60: "AkaiMPC60",
      akaixr10: "AkaiXR10",
      alesishr16: "AlesisHR16",
      alesissr16: "AlesisSR16",
      bossdr110: "BossDR110",
      bossdr220: "BossDR220",
      bossdr55: "BossDR55",
      bossdr550: "BossDR550",
      casiorz1: "CasioRZ1",
      casiosk1: "CasioSK1",
      casiovl1: "CasioVL1",
      rolandcr78: "RolandCR78",
      cr78: "RolandCR78",
      oberheimdmx: "OberheimDMX",
      dmx: "OberheimDMX",
      emusp12: "EmuSP12",
      korgm1: "KorgM1",
      korgkr55: "KorgKR55",
      korgminipops: "KorgMiniPops",
      yamaharm50: "YamahaRM50",
      yamahary30: "YamahaRY30",
      simmonssds5: "SimmonsSDS5",
      tr808: "RolandTR808",
      tr909: "RolandTR909",
      tr707: "RolandTR707",
      tr606: "RolandTR606"
    };

    const activeTracks = (this.sequencer && this.sequencer.tracks && this.sequencer.tracks.length > 0)
      ? this.sequencer.tracks
      : (this.tracks && this.tracks.length > 0 ? this.tracks : []);

    const drumTracks = activeTracks.filter((t) => t.type !== "synth");
    const trackEntries = [];

    let anySolo = false;
    if (this.synth) {
      for (const ch of this.synth.channels.values()) {
        if (ch.soloed) { anySolo = true; break; }
      }
    }

    drumTracks.forEach((track, idx) => {
      const note = track.note || (36 + idx);
      const sound = track.sound || "bd";
      const mKey = (track.machine || "rolandtr808").toLowerCase().replace(/[^a-z0-9]/g, "");
      const bank = bankMap[mKey] || "RolandTR808";

      const ch = this.synth ? this.synth.getOrCreateChannel(track.id) : null;
      const pan = ch ? Math.round(((ch.pan + 1) / 2) * 100) / 100 : 0.5;

      const dMuted = ch ? ch.muted : false;
      const dSoloed = ch ? ch.soloed : false;
      let dGain = ch ? ch.volume : 1.0;
      if (dMuted || (anySolo && !dSoloed)) {
        dGain = 0;
      }

      const macros = this.sequencer ? this.sequencer.getTrackMacros(idx) : { tune: 100, decay: 100 };
      const tunePct = macros.tune !== undefined ? macros.tune : 100;
      const semitones = Math.round(((tunePct - 100) / 100) * 12);
      const speed = Math.round(Math.pow(2, semitones / 12) * 100) / 100;

      const decayPct = macros.decay !== undefined ? macros.decay : 100;
      const baseDecayMap = { bd: 0.6, sd: 0.35, hh: 0.1, oh: 0.45, cp: 0.25, lt: 0.5, ht: 0.4, rim: 0.1, cb: 0.2, cr: 1.2 };
      const baseDecay = baseDecayMap[sound] || 0.4;
      const decay = Math.round(baseDecay * (decayPct / 100) * 100) / 100;

      const soundKey = track.strudelKey || (bank ? `${bank}_${sound}` : sound);
      const cleanLabel = (track.label || track.name || track.id).replace(/['"\\]/g, "");

      // 3-Sávos Equalizer és Insert EFX beillesztése a sáv beállításai közé:
      const eq = ch ? this.synth.getChannelEq(track.id) : null;
      const efx = ch ? this.synth.getChannelEfx(track.id) : null;
      const extraProps = [];

      if (eq) {
        if (eq.highGain < -1.0) {
          const lpfCutoff = Math.round(Math.max(600, eq.highFreq * Math.pow(10, eq.highGain / 30)));
          extraProps.push(`lpf: ${lpfCutoff}`);
        }
        if (eq.lowGain < -1.0) {
          const hpfCutoff = Math.round(Math.min(800, eq.lowFreq * Math.pow(10, Math.abs(eq.lowGain) / 20)));
          extraProps.push(`hpf: ${hpfCutoff}`);
        }
      }

      if (efx && efx.type !== "none" && efx.dryWet > 0.05) {
        const wet = Math.round(efx.dryWet * 100) / 100;
        switch (efx.type) {
          case "lpf":
            extraProps.push(`lpf: ${Math.round(100 + Math.pow(efx.param1, 2) * 15900)}`);
            break;
          case "hpf":
            extraProps.push(`hpf: ${Math.round(40 + Math.pow(efx.param1, 2) * 5960)}`);
            break;
          case "bpf":
            extraProps.push(`bpf: ${Math.round(200 + Math.pow(efx.param1, 2) * 7800)}`);
            break;
          case "reverb":
            extraProps.push(`room: ${wet}`);
            break;
          case "delay":
            extraProps.push(`delay: ${wet}`);
            break;
          case "distort":
            extraProps.push(`distort: ${Math.round((efx.param1 * 2) * 10) / 10}`);
            break;
          case "crush":
            extraProps.push(`crush: ${Math.round(2 + efx.param1 * 14)}`);
            break;
        }
      }

      const extraStr = extraProps.length > 0 ? `, ${extraProps.join(", ")}` : "";
      trackEntries.push(`  ${note}: { s: '${soundKey}', pan: ${pan}, decay: ${decay}, speed: ${speed}, gain: ${dGain}${extraStr} } /* ${cleanLabel} */`);
    });

    // Szintetizátorok (Synth 1, Synth 2, Synth 3) beállításai a Strudel kódhoz:
    const buildSynthChain = (synthId, defaultSound, defaultCutoff, defaultRes) => {
      const sCh = this.synth ? this.synth.getOrCreateChannel(synthId) : null;
      const sSettings = this.synth ? this.synth.getSynthSettings(synthId) : null;
      const sFilter = sCh ? sCh.filter : { cutoff: defaultCutoff, resonance: defaultRes };
      const sModelKey = sSettings ? sSettings.modelKey : (synthId === "synth1" ? "acid303" : (synthId === "synth2" ? "juno" : "pluck"));
      const sSound = sModelKey === "juno" ? "triangle" : (sModelKey === "pluck" ? "sine" : "sawtooth");
      const sCutoff = Math.round(sFilter.cutoff || defaultCutoff);
      const sRes = Number(sFilter.resonance || defaultRes).toFixed(1);
      const sPan = sCh ? Math.round(((sCh.pan + 1) / 2) * 100) / 100 : 0.5;

      const sMuted = sCh ? sCh.muted : false;
      const sSoloed = sCh ? sCh.soloed : false;
      let sGain = sCh ? sCh.volume : 0.85;
      if (sMuted || (anySolo && !sSoloed)) {
        sGain = 0;
      }

      const sEfx = sCh ? this.synth.getChannelEfx(synthId) : null;
      let efxChain = "";
      if (sEfx && sEfx.type !== "none" && sEfx.dryWet > 0.05) {
        const wet = Math.round(sEfx.dryWet * 100) / 100;
        if (sEfx.type === "reverb") efxChain += `\n        .room(${wet})`;
        if (sEfx.type === "delay") efxChain += `\n        .delay(${wet})`;
        if (sEfx.type === "distort") efxChain += `\n        .distort(${Math.round((sEfx.param1 * 2) * 10) / 10})`;
        if (sEfx.type === "crush") efxChain += `\n        .crush(${Math.round(2 + sEfx.param1 * 14)})`;
      }

      const chanCondition = synthId === "synth1"
        ? "(v.midichan === 1 || v.midichan === 0)"
        : (synthId === "synth2"
          ? "v.midichan === 2"
          : "v.midichan === 3");

      return `midi().filterValues(v => ${chanCondition})
        .sound('${sSound}')
        .pan(${sPan})
        .gain(${sGain})
        .lpf(${sCutoff})
        .lpq(${sRes})
        .decay(0.35)${efxChain}`;
    };

    const synth1Chain = buildSynthChain("synth1", "sawtooth", 1200, 4.0);
    const synth2Chain = buildSynthChain("synth2", "triangle", 3000, 2.0);
    const synth3Chain = buildSynthChain("synth3", "sine", 2000, 1.5);

    // Master Bus EFX lánc
    const mEfx = this.synth ? this.synth.getChannelEfx("master") : null;
    let masterChain = "";
    if (mEfx && mEfx.type !== "none" && mEfx.dryWet > 0.05) {
      const wet = Math.round(mEfx.dryWet * 100) / 100;
      if (mEfx.type === "reverb") masterChain = `\n  .room(${wet})`;
      if (mEfx.type === "delay") masterChain = `\n  .delay(${wet})`;
      if (mEfx.type === "distort") masterChain = `\n  .distort(${Math.round((mEfx.param1 * 2) * 10) / 10})`;
      if (mEfx.type === "lpf") masterChain = `\n  .lpf(${Math.round(100 + Math.pow(mEfx.param1, 2) * 15900)})`;
    }

    const fullSnippet = `// === B166-sequenc-ER -> Strudel Live Studio ===
// 1. Illeszd be a strudel.cc szerkesztojebe
// 2. Nyomj Ctrl+Enter-t a lejatszashoz!
const midi = await midikeys('${cleanPort}');

// Sávonkénti egyedi dobgép modellek, panoráma, lecsengés, hangolás, EQ és EFX:
const trackMap = {
${trackEntries.join(",\n")}
};

stack(
  // 🥁 Dob sávok (MIDI Channel 10):
  midi().filterValues(v => (v.midichan === 10 || v.midichan === 9 || v.midichan === undefined) && (v.note in trackMap))
        .withValue(v => {
          const t = trackMap[v.note];
          const out = {
            ...v,
            s: t.s,
            pan: t.pan,
            decay: t.decay,
            speed: t.speed,
            gain: (v.velocity ? v.velocity : 1.0) * t.gain
          };
          if (t.lpf) out.lpf = t.lpf;
          if (t.hpf) out.hpf = t.hpf;
          if (t.bpf) out.bpf = t.bpf;
          if (t.room) out.room = t.room;
          if (t.delay) out.delay = t.delay;
          if (t.distort) out.distort = t.distort;
          if (t.crush) out.crush = t.crush;
          return out;
        }),

  // 🎹 Synth 1: Acid Bass (MIDI Channel 1):
  ${synth1Chain},

  // 🎹 Synth 2: Poly Lead (MIDI Channel 2):
  ${synth2Chain},

  // 🎹 Synth 3: Pluck Pad (MIDI Channel 3):
  ${synth3Chain}
)${masterChain}`;

    this.strudelFullSnippet = fullSnippet;
    this.strudelMiniSnippetEl.textContent = `const m = await midikeys('${cleanPort}'); stack(m().filterValues(v => v.note in trackMap).withValue(...), synth1, synth2, synth3)...`;
  }

  populateDrumMachines(profiles, selectedKey = "tr808") {
    this.drumMachineSelectEl.innerHTML = "";
    const categories = {};

    Object.keys(profiles).forEach((key) => {
      const p = profiles[key];
      const cat = p.category || "Egyéb dobgépek";
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push({ key, ...p });
    });

    Object.keys(categories).forEach((cat) => {
      const group = document.createElement("optgroup");
      group.label = cat;

      categories[cat].forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m.key;
        opt.textContent = m.name;
        if (m.key === selectedKey) {
          opt.selected = true;
        }
        group.appendChild(opt);
      });

      this.drumMachineSelectEl.appendChild(group);
    });
  }

  populatePorts(selectEl, ports, selectedPort) {
    selectEl.innerHTML = "";
    if (ports.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Nincs elérhető port";
      selectEl.appendChild(opt);
      return;
    }

    ports.forEach((port) => {
      const opt = document.createElement("option");
      opt.value = port.id;
      opt.textContent = port.name;
      if (selectedPort && port.id === selectedPort.id) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    });
  }

  setStatus(html) {
    if (this.midiStatusEl) this.midiStatusEl.innerHTML = html;
  }

  setPlayingState(isPlaying) {
    if (isPlaying) {
      this.playBtnEl.classList.add("playing");
      this.playBtnEl.textContent = "⏹ Leállítás";
    } else {
      this.playBtnEl.classList.remove("playing");
      this.playBtnEl.textContent = "▶ Lejátszás";
      this.updatePlayhead([], -1, false);
    }
  }

  setChannel(ch) {
    this.midiChannelEl.value = String(ch);
  }

  syncTempoControls(bpm) {
    this.bpmInputEl.value = bpm;
    this.bpmSliderEl.value = bpm;
  }

  updateSyncMode(isExternal) {
    this.bpmInputEl.disabled = isExternal;
    this.bpmSliderEl.disabled = isExternal;
  }

  setSyncOffset(val) {
    const clamped = Math.max(-100, Math.min(100, Math.round(Number(val) || 0)));
    if (this.syncOffsetSliderEl) this.syncOffsetSliderEl.value = clamped;
    if (this.syncOffsetDisplayEl) {
      this.syncOffsetDisplayEl.textContent = clamped === 0 ? "0 ms" : (clamped > 0 ? `+${clamped} ms` : `${clamped} ms`);
      this.syncOffsetDisplayEl.style.color = clamped === 0 ? "#86efac" : (clamped > 0 ? "#38bdf8" : "#f59e0b");
    }
  }

  getChannel() {
    return Number(this.midiChannelEl.value);
  }

  getProfileKey() {
    return this.drumMachineSelectEl.value || "tr808";
  }

  isSynthEnabled() {
    return true;
  }
}
