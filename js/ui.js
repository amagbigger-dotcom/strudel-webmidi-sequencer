import { STEPS, STRUDEL_EFX_CATALOG } from './constants.js';

export class SequencerUI {
  constructor({
    onStepClick,
    onStepRightClick,
    onStepVelocityChange,
    onPlayToggle,
    onClear,
    onPreset,
    onSyncChange,
    onBpmChange,
    onInputPortChange,
    onOutputPortChange,
    onProfileChange,
    onChannelChange,
    onAuditionVoice
  }) {
    // 1. Felső vezérlők
    this.playBtnEl = document.getElementById("playBtn");
    this.clearBtnEl = document.getElementById("clearBtn");
    this.presetBtnEl = document.getElementById("presetBtn");
    this.syncModeSelectEl = document.getElementById("syncModeSelect");
    this.bpmInputEl = document.getElementById("bpmInput");
    this.bpmSliderEl = document.getElementById("bpmSlider");
    this.drumMachineSelectEl = document.getElementById("drumMachineSelect");
    this.midiOutSelectEl = document.getElementById("midiOutSelect");
    this.midiInSelectEl = document.getElementById("midiInSelect");
    this.midiChannelEl = document.getElementById("midiChannel");
    this.synthToggleEl = document.getElementById("synthToggle");
    this.midiStatusEl = document.getElementById("midiStatus");

    // 2. Szekvenszer rács
    this.gridEl = document.getElementById("sequencerGrid");
    this.activeTrackTagEl = document.getElementById("activeTrackTag");

    // 3. Inspector elemek
    this.inspectorTrackLabelEl = document.getElementById("inspectorTrackLabel");
    this.inspectorQuickTracksEl = document.getElementById("inspectorQuickTracks");
    this.tabBtns = document.querySelectorAll(".tab-btn");
    this.tabContents = document.querySelectorAll(".tab-content");

    // Tab 1: Voice elemek
    this.voiceTuneEl = document.getElementById("voiceTune");
    this.voiceTuneValEl = document.getElementById("voiceTuneVal");
    this.voiceDecayEl = document.getElementById("voiceDecay");
    this.voiceDecayValEl = document.getElementById("voiceDecayVal");
    this.voiceToneEl = document.getElementById("voiceTone");
    this.voiceToneValEl = document.getElementById("voiceToneVal");
    this.voiceSnapEl = document.getElementById("voiceSnap");
    this.voiceSnapValEl = document.getElementById("voiceSnapVal");
    this.voiceAttackEl = document.getElementById("voiceAttack");
    this.voiceAttackValEl = document.getElementById("voiceAttackVal");
    this.voiceCharacterEl = document.getElementById("voiceCharacter");
    this.voiceCharacterValEl = document.getElementById("voiceCharacterVal");
    this.testVoiceBtnEl = document.getElementById("testVoiceBtn");
    this.resetVoiceBtnEl = document.getElementById("resetVoiceBtn");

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

    // Tab 3: Strudel EFX elemek
    this.channelEfxSelectEl = document.getElementById("channelEfxSelect");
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
    this.tracks = [];
    this.selectedTrackId = null;

    // Callbackek
    this.onStepClick = onStepClick;
    this.onStepRightClick = onStepRightClick;
    this.onStepVelocityChange = onStepVelocityChange;
    this.onAuditionVoice = onAuditionVoice;

    this.bindEvents({
      onPlayToggle,
      onClear,
      onPreset,
      onSyncChange,
      onBpmChange,
      onInputPortChange,
      onOutputPortChange,
      onProfileChange,
      onChannelChange
    });

    this.initInspectorTabs();
    this.initInspectorVoiceControls();
    this.initInspectorEqControls();
    this.initInspectorEfxControls();
    this.initStrudelFooter();
  }

  setSynth(synth) {
    this.synth = synth;
  }

  bindEvents(handlers) {
    this.playBtnEl.addEventListener("click", handlers.onPlayToggle);
    this.clearBtnEl.addEventListener("click", handlers.onClear);
    this.presetBtnEl.addEventListener("click", handlers.onPreset);
    this.syncModeSelectEl.addEventListener("change", handlers.onSyncChange);

    this.bpmInputEl.addEventListener("input", (e) => handlers.onBpmChange(e.target.value));
    this.bpmSliderEl.addEventListener("input", (e) => handlers.onBpmChange(e.target.value));

    this.midiInSelectEl.addEventListener("change", handlers.onInputPortChange);
    this.midiOutSelectEl.addEventListener("change", handlers.onOutputPortChange);
    this.drumMachineSelectEl.addEventListener("change", handlers.onProfileChange);
    this.midiChannelEl.addEventListener("change", handlers.onChannelChange);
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

  // --- Fül 1: Dobhang / Hangszer paraméterek ---
  initInspectorVoiceControls() {
    const bindVoiceSlider = (slider, valEl, paramName, formatter) => {
      if (!slider || !valEl) return;
      slider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        valEl.textContent = formatter(val);
        if (this.synth && this.selectedTrackId) {
          this.synth.setVoiceParam(this.selectedTrackId, paramName, val);
        }
      });
    };

    bindVoiceSlider(this.voiceTuneEl, this.voiceTuneValEl, "tune", (v) => `${v > 0 ? "+" + v : v} st`);
    bindVoiceSlider(this.voiceDecayEl, this.voiceDecayValEl, "decay", (v) => `${v.toFixed(2)}x`);
    bindVoiceSlider(this.voiceToneEl, this.voiceToneValEl, "tone", (v) => `${v.toFixed(2)}x`);
    bindVoiceSlider(this.voiceSnapEl, this.voiceSnapValEl, "snap", (v) => `${v.toFixed(2)}x`);
    bindVoiceSlider(this.voiceAttackEl, this.voiceAttackValEl, "attack", (v) => `${Math.round(v * 1000)} ms`);
    bindVoiceSlider(this.voiceCharacterEl, this.voiceCharacterValEl, "character", (v) => `${v.toFixed(2)}x`);

    if (this.testVoiceBtnEl) {
      this.testVoiceBtnEl.addEventListener("click", () => {
        if (this.onAuditionVoice && this.selectedTrackId) {
          this.onAuditionVoice(this.selectedTrackId);
        }
      });
    }

    if (this.resetVoiceBtnEl) {
      this.resetVoiceBtnEl.addEventListener("click", () => {
        if (!this.synth || !this.selectedTrackId) return;
        const defaults = { tune: 0, decay: 1.0, tone: 1.0, snap: 1.0, attack: 0.003, character: 1.0 };
        Object.entries(defaults).forEach(([k, v]) => {
          this.synth.setVoiceParam(this.selectedTrackId, k, v);
        });
        this.loadVoiceParamsToInspector(this.selectedTrackId);
      });
    }
  }

  loadVoiceParamsToInspector(trackId) {
    if (!this.synth) return;
    const vp = this.synth.getVoiceParams(trackId);

    if (this.voiceTuneEl) {
      this.voiceTuneEl.value = vp.tune;
      this.voiceTuneValEl.textContent = `${vp.tune > 0 ? "+" + vp.tune : vp.tune} st`;
    }
    if (this.voiceDecayEl) {
      this.voiceDecayEl.value = vp.decay;
      this.voiceDecayValEl.textContent = `${Number(vp.decay).toFixed(2)}x`;
    }
    if (this.voiceToneEl) {
      this.voiceToneEl.value = vp.tone;
      this.voiceToneValEl.textContent = `${Number(vp.tone).toFixed(2)}x`;
    }
    if (this.voiceSnapEl) {
      this.voiceSnapEl.value = vp.snap;
      this.voiceSnapValEl.textContent = `${Number(vp.snap).toFixed(2)}x`;
    }
    if (this.voiceAttackEl) {
      this.voiceAttackEl.value = vp.attack;
      this.voiceAttackValEl.textContent = `${Math.round(vp.attack * 1000)} ms`;
    }
    if (this.voiceCharacterEl) {
      this.voiceCharacterEl.value = vp.character !== undefined ? vp.character : 1.0;
      this.voiceCharacterValEl.textContent = `${Number(this.voiceCharacterEl.value).toFixed(2)}x`;
    }
  }

  // --- Fül 2: 3-Sávos Equalizer vezérlők ---
  initInspectorEqControls() {
    const bindEq = (gainSlider, gainValEl, freqSlider, freqValEl, band) => {
      if (gainSlider && gainValEl) {
        gainSlider.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          gainValEl.textContent = `${val > 0 ? "+" + val.toFixed(1) : val.toFixed(1)} dB`;
          if (this.synth && this.selectedTrackId) {
            this.synth.setChannelEq(this.selectedTrackId, band, val, null);
          }
        });
      }
      if (freqSlider && freqValEl) {
        freqSlider.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          freqValEl.textContent = val >= 1000 ? `${(val / 1000).toFixed(1)} kHz` : `${Math.round(val)} Hz`;
          if (this.synth && this.selectedTrackId) {
            this.synth.setChannelEq(this.selectedTrackId, band, null, val);
          }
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

  // --- Fül 3: Strudel EFX Rack vezérlők ---
  initInspectorEfxControls() {
    // Effekt választó legördülő menü feltöltése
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
        this.updateChannelStrudelCodeSnippet();
      });
    }

    // Dry / Wet
    if (this.channelEfxDryWetEl) {
      this.channelEfxDryWetEl.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        this.channelEfxDryWetValEl.textContent = `${Math.round(val * 100)}%`;
        if (this.synth && this.selectedTrackId) {
          this.synth.setChannelEfxParams(this.selectedTrackId, { dryWet: val });
        }
        this.updateChannelStrudelCodeSnippet();
      });
    }

    // Param 1
    if (this.channelEfxP1El) {
      this.channelEfxP1El.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        this.efxParam1ValEl.textContent = this.formatEfxParamValue(this.channelEfxSelectEl.value, 1, val);
        if (this.synth && this.selectedTrackId) {
          const norm = this.normalizeEfxParam(this.channelEfxSelectEl.value, 1, val);
          this.synth.setChannelEfxParams(this.selectedTrackId, { param1: norm });
        }
        this.updateChannelStrudelCodeSnippet();
      });
    }

    // Param 2
    if (this.channelEfxP2El) {
      this.channelEfxP2El.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        this.efxParam2ValEl.textContent = this.formatEfxParamValue(this.channelEfxSelectEl.value, 2, val);
        if (this.synth && this.selectedTrackId) {
          const norm = this.normalizeEfxParam(this.channelEfxSelectEl.value, 2, val);
          this.synth.setChannelEfxParams(this.selectedTrackId, { param2: norm });
        }
        this.updateChannelStrudelCodeSnippet();
      });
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

    // Ha "none", inaktiváljuk a csúszkákat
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
    if (!this.channelStrudelSnippetEl || !this.selectedTrackId) return;
    const efxKey = this.channelEfxSelectEl.value;
    const efxDef = STRUDEL_EFX_CATALOG[efxKey] || STRUDEL_EFX_CATALOG.none;
    const p1Val = Number(this.channelEfxP1El.value);
    const p2Val = Number(this.channelEfxP2El.value);
    const dryWetPct = Math.round(Number(this.channelEfxDryWetEl.value) * 100);

    let snippet = efxDef.snippet(this.selectedTrackId, p1Val, p2Val);
    if (efxKey !== "none" && dryWetPct > 0) {
      snippet += `  // Dry/Wet: ${dryWetPct}%`;
    }
    this.channelStrudelSnippetEl.textContent = snippet;
  }

  // --- Sáv Kiválasztása & Szinkronizálása (Inspector, Grid, Mixer) ---
  selectTrack(trackId) {
    if (!trackId) return;
    this.selectedTrackId = trackId;

    const trackObj = this.tracks.find((t) => t.id === trackId);
    const label = trackObj ? trackObj.label : trackId;
    const note = trackObj ? trackObj.note : "";

    // 1. Frissítjük a szekvenszer aktív sáv feliratát
    if (this.activeTrackTagEl) {
      this.activeTrackTagEl.textContent = label;
    }

    // 2. Frissítjük az Inspector címsorát
    if (this.inspectorTrackLabelEl) {
      this.inspectorTrackLabelEl.textContent = `${label} [Note ${note}]`;
    }

    // 3. Kiemeljük a gyorsválasztó gombot
    if (this.inspectorQuickTracksEl) {
      this.inspectorQuickTracksEl.querySelectorAll(".quick-track-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.trackId === trackId);
      });
    }

    // 4. Kiemeljük a szekvenszer rács sorát
    if (this.gridEl) {
      this.gridEl.querySelectorAll(".track-row").forEach((row) => {
        row.classList.toggle("selected", row.dataset.trackId === trackId);
      });
    }

    // 5. Kiemeljük a mixer csatornasávját
    if (this.mixerChannelsEl) {
      this.mixerChannelsEl.querySelectorAll(".channel-strip").forEach((strip) => {
        strip.classList.toggle("selected", strip.dataset.trackId === trackId);
      });
    }

    // 6. Betöltjük az Inspector mindhárom fülének paramétereit
    this.loadVoiceParamsToInspector(trackId);
    this.loadEqParamsToInspector(trackId);
    this.loadEfxParamsToInspector(trackId);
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
      btn.title = track.label;
      if (track.id === this.selectedTrackId) btn.classList.add("active");

      btn.addEventListener("click", () => {
        this.selectTrack(track.id);
      });

      this.inspectorQuickTracksEl.appendChild(btn);
    });
  }

  // --- Szekvenszer rács kirajzolása ---
  renderGrid(pattern, tracks) {
    this.tracks = tracks;
    this.gridEl.innerHTML = "";

    if (!this.selectedTrackId && tracks.length > 0) {
      this.selectedTrackId = tracks[0].id;
    }

    // Gyorsváltó gombok az Inspectorban
    this.renderQuickTrackPills(tracks);

    // Lépésszámozás fejléc (1..16)
    const header = document.createElement("div");
    header.className = "step-header";

    const spacer = document.createElement("div");
    spacer.textContent = `Sávok (${tracks.length}) / Note`;
    spacer.style.fontSize = "0.68rem";
    spacer.style.color = "var(--muted)";
    spacer.style.paddingLeft = "4px";
    header.appendChild(spacer);

    for (let s = 0; s < STEPS; s++) {
      const div = document.createElement("div");
      div.className = "beat-num";
      div.textContent = s + 1;
      header.appendChild(div);
    }
    this.gridEl.appendChild(header);

    // Sávok sora
    tracks.forEach((track, tIdx) => {
      const row = document.createElement("div");
      row.className = "track-row";
      row.dataset.trackId = track.id;
      if (track.id === this.selectedTrackId) {
        row.classList.add("selected");
      }

      // Sávnév és kattintás a kiválasztáshoz
      const meta = document.createElement("div");
      meta.className = "track-meta";
      meta.title = `Kattints a kiválasztáshoz: ${track.label}`;

      const name = document.createElement("div");
      name.className = "track-name";
      name.textContent = track.label.split("(")[0].trim();

      const noteInfo = document.createElement("div");
      noteInfo.className = "track-note";
      noteInfo.textContent = `Note: ${track.note}`;

      meta.appendChild(name);
      meta.appendChild(noteInfo);

      meta.addEventListener("click", () => {
        this.selectTrack(track.id);
      });

      row.appendChild(meta);

      // 16 Lépés gomb (0-127 MIDI Velocity)
      for (let s = 0; s < STEPS; s++) {
        const btn = document.createElement("button");
        btn.type = "button";
        const vel = pattern[tIdx] ? pattern[tIdx][s] : 0;

        btn.className = "step-btn";
        btn.setAttribute("aria-label", `${track.label} - ${s + 1}. lépés (Velocity: ${vel})`);

        const labelSpan = document.createElement("span");
        labelSpan.className = "step-label";
        btn.appendChild(labelSpan);

        const bar = document.createElement("div");
        bar.className = "step-bar";
        btn.appendChild(bar);

        this.applyStepVelocityVisual(btn, vel);

        // Kattintás és egérhúzás (Drag-to-velocity 0..127)
        btn.addEventListener("mousedown", (e) => {
          this.selectTrack(track.id);

          if (e.button === 2) {
            e.preventDefault();
            this.onStepRightClick(tIdx, s, btn);
            return;
          }

          if (e.button === 0) {
            let currentVel = pattern[tIdx] ? pattern[tIdx][s] : 0;
            let startVel = currentVel > 0 ? currentVel : 100;
            const startY = e.clientY;
            let moved = false;

            const onMouseMove = (moveEvent) => {
              const deltaY = startY - moveEvent.clientY;
              if (Math.abs(deltaY) > 3) moved = true;
              const newVel = Math.max(1, Math.min(127, Math.round(startVel + deltaY * 1.5)));
              this.onStepVelocityChange(tIdx, s, newVel, btn);
            };

            const onMouseUp = () => {
              window.removeEventListener("mousemove", onMouseMove);
              window.removeEventListener("mouseup", onMouseUp);

              if (!moved) {
                this.onStepClick(tIdx, s, btn);
              }
            };

            window.addEventListener("mousemove", onMouseMove);
            window.addEventListener("mouseup", onMouseUp);
          }
        });

        // Egérgörgő finomhangolás (+/- 5 velocity)
        btn.addEventListener("wheel", (e) => {
          e.preventDefault();
          const cur = pattern[tIdx] ? pattern[tIdx][s] : 0;
          const delta = e.deltaY < 0 ? 5 : -5;
          const target = Math.max(0, Math.min(127, cur + delta));
          this.onStepVelocityChange(tIdx, s, target, btn);
        });

        btn.addEventListener("contextmenu", (e) => {
          e.preventDefault();
        });

        row.appendChild(btn);
      }

      this.gridEl.appendChild(row);
    });

    // Frissítjük a kiválasztott sáv adatait az Inspectorban
    this.selectTrack(this.selectedTrackId);
  }

  // 0-127 MIDI Velocity vizuális magasság és szám
  applyStepVelocityVisual(btn, vel) {
    const bar = btn.querySelector(".step-bar");
    const label = btn.querySelector(".step-label");

    if (vel <= 0) {
      if (bar) {
        bar.style.height = "0%";
        bar.style.background = "transparent";
      }
      if (label) label.textContent = "";
      btn.classList.remove("active");
    } else {
      btn.classList.add("active");
      const pct = Math.max(10, Math.min(100, Math.round((vel / 127) * 100)));
      if (bar) {
        bar.style.height = `${pct}%`;
        if (vel >= 106) {
          bar.style.background = "var(--vel-high)";
        } else if (vel >= 71) {
          bar.style.background = "var(--vel-med)";
        } else {
          bar.style.background = "var(--vel-soft)";
        }
      }
      if (label) label.textContent = String(vel);
    }
  }

  // --- Mixer Konzol Kirajzolása (Vízszintes Pan, Függőleges Hangerő, Mute/Solo alul) ---
  renderMixer(tracks, synth) {
    if (!this.mixerChannelsEl) return;
    this.mixerChannelsEl.innerHTML = "";

    tracks.forEach((track) => {
      const ch = synth ? synth.getOrCreateChannel(track.id) : null;
      const strip = document.createElement("div");
      strip.className = "channel-strip";
      strip.dataset.trackId = track.id;
      if (track.id === this.selectedTrackId) {
        strip.classList.add("selected");
      }

      // 1. Fejléc: Név és Note (kattintásra kiválasztja a sávot az Inspectorban)
      const title = document.createElement("div");
      title.className = "ch-title";
      title.title = track.label;
      title.textContent = track.label.split("(")[0].trim();

      const badge = document.createElement("div");
      badge.className = "ch-badge";
      badge.textContent = `N: ${track.note}`;

      strip.addEventListener("click", (e) => {
        // Ha nem faderen vagy gombon kattintottak, kijelöljük
        if (!e.target.closest("input") && !e.target.closest("button")) {
          this.selectTrack(track.id);
        }
      });

      strip.appendChild(title);
      strip.appendChild(badge);

      // 2. Panorama csúszka: VÍZSZINTESEN MOZOG (◄ L | C | R ►)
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
      });

      // Dupla kattintás a Pan-ra: visszaugrik Center-re
      panSlider.addEventListener("dblclick", () => {
        panSlider.value = "0";
        panHeader.querySelector(".pan-val").textContent = "C";
        if (synth) synth.setTrackPan(track.id, 0);
      });

      panGroup.appendChild(panHeader);
      panGroup.appendChild(panSlider);
      strip.appendChild(panGroup);

      // 3. Hangerő Fader: FÜGGŐLEGES LE-FEL CSÚSZKA (▲ Fel | Le ▼)
      const faderGroup = document.createElement("div");
      faderGroup.className = "fader-vertical-group";

      const volVal = document.createElement("div");
      volVal.className = "vol-val";
      const initialVol = ch ? ch.volume : 1.0;
      volVal.textContent = initialVol === 0 ? "OFF" : `${Math.round(initialVol * 100)}%`;

      const volSlider = document.createElement("input");
      volSlider.type = "range";
      volSlider.className = "vol-fader";
      volSlider.min = "0";
      volSlider.max = "1.5";
      volSlider.step = "0.02";
      volSlider.value = String(initialVol);

      volSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        volVal.textContent = val === 0 ? "OFF" : `${Math.round(val * 100)}%`;
        if (synth) synth.setTrackVolume(track.id, val);
      });

      faderGroup.appendChild(volSlider);
      faderGroup.appendChild(volVal);
      strip.appendChild(faderGroup);

      // 4. Mute és Solo gombok SZIGORÚAN ALUL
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
      });

      btnsGroup.appendChild(muteBtn);
      btnsGroup.appendChild(soloBtn);
      strip.appendChild(btnsGroup);

      this.mixerChannelsEl.appendChild(strip);
    });
  }

  // --- Playhead lépés-kijelzés ---
  updatePlayhead(currentStep, isPlaying) {
    const beatNums = this.gridEl.querySelectorAll(".beat-num");
    beatNums.forEach((el, idx) => {
      if (isPlaying && idx === currentStep) {
        el.classList.add("current");
      } else {
        el.classList.remove("current");
      }
    });

    const stepBtns = this.gridEl.querySelectorAll(".step-btn");
    stepBtns.forEach((btn, idx) => {
      const stepIdx = idx % STEPS;
      if (isPlaying && stepIdx === currentStep) {
        btn.classList.add("current");
      } else {
        btn.classList.remove("current");
      }
    });
  }

  // --- Strudel Footer Másolás & Megnyitás ---
  initStrudelFooter() {
    if (this.copyStrudelBtnEl) {
      this.copyStrudelBtnEl.addEventListener("click", async () => {
        const code = this.strudelMiniSnippetEl ? this.strudelMiniSnippetEl.textContent : "";
        try {
          await navigator.clipboard.writeText(code);
          if (this.copySuccessMsgEl) {
            this.copySuccessMsgEl.style.display = "block";
            setTimeout(() => {
              this.copySuccessMsgEl.style.display = "none";
            }, 5000);
          }
        } catch (e) {
          alert("Kérlek másold ki a kódot a mezőből!");
        }
      });
    }

    if (this.openStrudelBtnEl) {
      this.openStrudelBtnEl.addEventListener("click", () => {
        window.open("https://strudel.cc", "_blank");
      });
    }
  }

  updateStrudelSnippet(portName = "loopMIDI Port", profile = null) {
    if (!this.strudelMiniSnippetEl) return;
    const cleanPort = portName || "loopMIDI Port";

    let code = `const kb = await midikeys('${cleanPort}'); kb().bank('RolandTR808')`;
    if (profile) {
      if (profile.bank === "GeneralMIDI" || profile.key === "gm") {
        code = `const kb = await midikeys('${cleanPort}'); kb().s('sawtooth')`;
      } else {
        code = `const kb = await midikeys('${cleanPort}'); kb().bank('${profile.bank}')`;
      }
    }

    this.strudelMiniSnippetEl.textContent = code;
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
      this.updatePlayhead(-1, false);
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

  getChannel() {
    return Number(this.midiChannelEl.value);
  }

  getProfileKey() {
    return this.drumMachineSelectEl.value || "tr808";
  }

  isSynthEnabled() {
    return this.synthToggleEl ? this.synthToggleEl.checked : true;
  }
}
