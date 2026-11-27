import { STEPS } from './constants.js';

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
    onFxChange
  }) {
    this.gridEl = document.getElementById("sequencerGrid");
    this.midiStatusEl = document.getElementById("midiStatus");
    this.syncModeSelectEl = document.getElementById("syncModeSelect");
    this.bpmInputEl = document.getElementById("bpmInput");
    this.bpmSliderEl = document.getElementById("bpmSlider");
    this.midiInSelectEl = document.getElementById("midiInSelect");
    this.midiOutSelectEl = document.getElementById("midiOutSelect");
    this.drumMachineSelectEl = document.getElementById("drumMachineSelect");
    this.midiChannelEl = document.getElementById("midiChannel");
    this.playBtnEl = document.getElementById("playBtn");
    this.clearBtnEl = document.getElementById("clearBtn");
    this.presetBtnEl = document.getElementById("presetBtn");
    this.synthToggleEl = document.getElementById("synthToggle");
    this.copyStrudelBtnEl = document.getElementById("copyStrudelBtn");
    this.openStrudelBtnEl = document.getElementById("openStrudelBtn");
    this.strudelCodeDisplayEl = document.getElementById("strudelCodeDisplay");
    this.copySuccessMsgEl = document.getElementById("copySuccessMsg");
    this.mixerChannelsEl = document.getElementById("mixerChannels");

    this.onStepClick = onStepClick;
    this.onStepRightClick = onStepRightClick;
    this.onStepVelocityChange = onStepVelocityChange;
    this.onFxChange = onFxChange;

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

    this.initStrudelControls();
    this.initFxControls();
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

  initStrudelControls() {
    if (this.copyStrudelBtnEl) {
      this.copyStrudelBtnEl.addEventListener("click", async () => {
        const code = this.strudelCodeDisplayEl ? this.strudelCodeDisplayEl.textContent : "";
        try {
          await navigator.clipboard.writeText(code);
          if (this.copySuccessMsgEl) {
            this.copySuccessMsgEl.style.display = "block";
            setTimeout(() => {
              this.copySuccessMsgEl.style.display = "none";
            }, 5000);
          }
        } catch (e) {
          alert("Kérlek másold ki a kódot kézzel a dobozból!");
        }
      });
    }

    if (this.openStrudelBtnEl) {
      this.openStrudelBtnEl.addEventListener("click", () => {
        window.open("https://strudel.cc", "_blank");
      });
    }
  }

  initFxControls() {
    const bindFx = (sliderId, labelId, formatter, handler) => {
      const slider = document.getElementById(sliderId);
      const label = document.getElementById(labelId);
      if (slider && label) {
        slider.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          label.textContent = formatter(val);
          handler(val);
        });
      }
    };

    // Drive
    bindFx("driveAmount", "driveAmountVal", (v) => `${Math.round(v * 100)}%`, (v) => {
      if (this.onFxChange) this.onFxChange("drive", "amount", v);
    });
    bindFx("driveDryWet", "driveDryWetVal", (v) => `${Math.round(v * 100)}%`, (v) => {
      if (this.onFxChange) this.onFxChange("drive", "dryWet", v);
    });

    // Filter
    bindFx("filterCutoff", "filterCutoffVal", (v) => v >= 1000 ? `${(v / 1000).toFixed(1)} kHz` : `${Math.round(v)} Hz`, (v) => {
      if (this.onFxChange) this.onFxChange("filter", "cutoff", v);
    });
    bindFx("filterDryWet", "filterDryWetVal", (v) => `${Math.round(v * 100)}%`, (v) => {
      if (this.onFxChange) this.onFxChange("filter", "dryWet", v);
    });

    // Delay
    bindFx("delayTime", "delayTimeVal", (v) => `${Math.round(v * 1000)} ms`, (v) => {
      if (this.onFxChange) this.onFxChange("delay", "time", v);
    });
    bindFx("delayDryWet", "delayDryWetVal", (v) => `${Math.round(v * 100)}%`, (v) => {
      if (this.onFxChange) this.onFxChange("delay", "dryWet", v);
    });

    // Reverb
    bindFx("reverbDecay", "reverbDecayVal", (v) => `${v.toFixed(1)}s`, (v) => {
      if (this.onFxChange) this.onFxChange("reverb", "decay", v);
    });
    bindFx("reverbDryWet", "reverbDryWetVal", (v) => `${Math.round(v * 100)}%`, (v) => {
      if (this.onFxChange) this.onFxChange("reverb", "dryWet", v);
    });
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

  updateStrudelSnippet(portName = "loopMIDI Port", profile = null) {
    if (!this.strudelCodeDisplayEl) return;
    const cleanPort = portName || "loopMIDI Port";

    let code = `const kb = await midikeys('${cleanPort}');\nkb().bank('RolandTR808')`;
    if (profile) {
      if (profile.bank === "GeneralMIDI" || profile.key === "gm") {
        code = `const kb = await midikeys('${cleanPort}');\nkb().s('sawtooth')`;
      } else {
        code = `const kb = await midikeys('${cleanPort}');\nkb().bank('${profile.bank}')`;
      }
    }

    this.strudelCodeDisplayEl.textContent = code;
  }

  isSynthEnabled() {
    return this.synthToggleEl ? this.synthToggleEl.checked : true;
  }

  // --- Kompakt szekvenszer rács 0-127 MIDI Velocity-vel ---
  renderGrid(pattern, tracks) {
    this.gridEl.innerHTML = "";

    const header = document.createElement("div");
    header.className = "step-header";

    const spacer = document.createElement("div");
    spacer.textContent = `Sávok (${tracks.length}) / Note`;
    spacer.style.fontSize = "0.74rem";
    spacer.style.color = "var(--muted)";
    header.appendChild(spacer);

    for (let s = 0; s < STEPS; s++) {
      const div = document.createElement("div");
      div.className = "beat-num";
      div.textContent = s + 1;
      header.appendChild(div);
    }
    this.gridEl.appendChild(header);

    tracks.forEach((track, tIdx) => {
      const row = document.createElement("div");
      row.className = "track-row";

      const meta = document.createElement("div");
      meta.className = "track-meta";

      const name = document.createElement("div");
      name.className = "track-name";
      name.textContent = track.label;

      const noteInfo = document.createElement("div");
      noteInfo.className = "track-note";
      noteInfo.textContent = `Note: ${track.note}`;

      meta.appendChild(name);
      meta.appendChild(noteInfo);
      row.appendChild(meta);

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
          if (e.button === 2) {
            // Jobb klikk: Törlés
            e.preventDefault();
            this.onStepRightClick(tIdx, s, btn);
            return;
          }

          if (e.button === 0) {
            let currentVel = pattern[tIdx] ? pattern[tIdx][s] : 0;
            // Ha 0 volt, 100-ra kapcsoljuk, ha aktív volt, a meglévő értékről indul a húzás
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

              // Ha nem húzták az egeret, sima kattintásként működik (toggle on/off)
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
  }

  // Folyamatos 0-127 vizuális megjelenítés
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
      const pct = Math.max(8, Math.min(100, Math.round((vel / 127) * 100)));
      if (bar) {
        bar.style.height = `${pct}%`;
        if (vel >= 106) {
          bar.style.background = "var(--vel-high)"; // Accent (106-127)
        } else if (vel >= 71) {
          bar.style.background = "var(--vel-med)";  // Normal (71-105)
        } else {
          bar.style.background = "var(--vel-soft)"; // Soft (1-70)
        }
      }
      if (label) label.textContent = String(vel);
    }
  }

  // --- Mixer Csatornasávok Kirajzolása ---
  renderMixer(tracks, synth) {
    if (!this.mixerChannelsEl) return;
    this.mixerChannelsEl.innerHTML = "";

    tracks.forEach((track) => {
      const ch = synth ? synth.getOrCreateChannel(track.id) : null;
      const strip = document.createElement("div");
      strip.className = "channel-strip";

      // 1. Cím és Note
      const title = document.createElement("div");
      title.className = "ch-title";
      title.title = track.label;
      title.textContent = track.label.split("(")[0].trim();

      const badge = document.createElement("div");
      badge.className = "ch-badge";
      badge.textContent = `N: ${track.note}`;

      // 2. Tune (-12 .. +12 félhang)
      const tuneGroup = document.createElement("div");
      tuneGroup.className = "ch-knob-group";
      const tuneLabel = document.createElement("label");
      tuneLabel.innerHTML = `Hangolás: <span class="ch-val">${ch ? (ch.tune > 0 ? "+" + ch.tune : ch.tune) : 0} st</span>`;
      const tuneSlider = document.createElement("input");
      tuneSlider.type = "range";
      tuneSlider.min = "-12";
      tuneSlider.max = "12";
      tuneSlider.value = ch ? String(ch.tune) : "0";
      tuneSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        tuneLabel.querySelector(".ch-val").textContent = `${val > 0 ? "+" + val : val} st`;
        if (synth) synth.setTrackTune(track.id, val);
      });
      tuneGroup.appendChild(tuneLabel);
      tuneGroup.appendChild(tuneSlider);

      // 3. Decay (0.3x .. 2.5x)
      const decayGroup = document.createElement("div");
      decayGroup.className = "ch-knob-group";
      const decayLabel = document.createElement("label");
      decayLabel.innerHTML = `Decay: <span class="ch-val">${ch ? ch.decay.toFixed(1) : "1.0"}x</span>`;
      const decaySlider = document.createElement("input");
      decaySlider.type = "range";
      decaySlider.min = "0.3";
      decaySlider.max = "2.5";
      decaySlider.step = "0.1";
      decaySlider.value = ch ? String(ch.decay) : "1.0";
      decaySlider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        decayLabel.querySelector(".ch-val").textContent = `${val.toFixed(1)}x`;
        if (synth) synth.setTrackDecay(track.id, val);
      });
      decayGroup.appendChild(decayLabel);
      decayGroup.appendChild(decaySlider);

      // 4. Pan (-1 .. +1)
      const panGroup = document.createElement("div");
      panGroup.className = "ch-knob-group";
      const panLabel = document.createElement("label");
      const formatPan = (p) => p === 0 ? "C" : (p < 0 ? `L${Math.round(Math.abs(p) * 50)}` : `R${Math.round(p * 50)}`);
      panLabel.innerHTML = `Pan: <span class="ch-val">${ch ? formatPan(ch.pan) : "C"}</span>`;
      const panSlider = document.createElement("input");
      panSlider.type = "range";
      panSlider.min = "-1";
      panSlider.max = "1";
      panSlider.step = "0.05";
      panSlider.value = ch ? String(ch.pan) : "0";
      panSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        panLabel.querySelector(".ch-val").textContent = formatPan(val);
        if (synth) synth.setTrackPan(track.id, val);
      });
      panGroup.appendChild(panLabel);
      panGroup.appendChild(panSlider);

      // 5. Mute & Solo gombok
      const btnRow = document.createElement("div");
      btnRow.className = "ch-btns";

      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.className = "btn-ms mute" + (ch && ch.muted ? " active" : "");
      muteBtn.textContent = "M";
      muteBtn.title = "Mute (Némítás)";
      muteBtn.addEventListener("click", () => {
        const newState = !muteBtn.classList.contains("active");
        muteBtn.classList.toggle("active", newState);
        if (synth) synth.setTrackMute(track.id, newState);
      });

      const soloBtn = document.createElement("button");
      soloBtn.type = "button";
      soloBtn.className = "btn-ms solo" + (ch && ch.soloed ? " active" : "");
      soloBtn.textContent = "S";
      soloBtn.title = "Solo (Szóló)";
      soloBtn.addEventListener("click", () => {
        const newState = !soloBtn.classList.contains("active");
        soloBtn.classList.toggle("active", newState);
        if (synth) synth.setTrackSolo(track.id, newState);
      });

      btnRow.appendChild(muteBtn);
      btnRow.appendChild(soloBtn);

      // 6. Volume Fader (0 .. 150%)
      const faderGroup = document.createElement("div");
      faderGroup.className = "fader-group";
      const volLabel = document.createElement("span");
      volLabel.className = "vol-label";
      const currentVol = ch ? ch.volume : 1.0;
      volLabel.textContent = `${Math.round(currentVol * 100)}%`;

      const volSlider = document.createElement("input");
      volSlider.type = "range";
      volSlider.min = "0";
      volSlider.max = "1.5";
      volSlider.step = "0.02";
      volSlider.value = String(currentVol);
      volSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        volLabel.textContent = `${Math.round(val * 100)}%`;
        if (synth) synth.setTrackVolume(track.id, val);
      });

      faderGroup.appendChild(volSlider);
      faderGroup.appendChild(volLabel);

      // Összeépítés
      strip.appendChild(title);
      strip.appendChild(badge);
      strip.appendChild(tuneGroup);
      strip.appendChild(decayGroup);
      strip.appendChild(panGroup);
      strip.appendChild(btnRow);
      strip.appendChild(faderGroup);

      this.mixerChannelsEl.appendChild(strip);
    });
  }

  updatePlayhead(activeStep, isPlaying) {
    const beatNums = this.gridEl.querySelectorAll(".beat-num");
    beatNums.forEach((el, idx) => {
      el.classList.toggle("current", isPlaying && idx === activeStep);
    });

    const rows = this.gridEl.querySelectorAll(".track-row");
    rows.forEach((row) => {
      const buttons = row.querySelectorAll(".step-btn");
      buttons.forEach((btn, sIdx) => {
        btn.classList.toggle("current", isPlaying && sIdx === activeStep);
      });
    });
  }

  setPlayingState(isPlaying) {
    this.playBtnEl.textContent = isPlaying ? "Megállítás" : "Lejátszás";
    this.playBtnEl.classList.toggle("playing", isPlaying);
    if (!isPlaying) {
      this.updatePlayhead(-1, false);
    }
  }

  syncTempoControls(bpm) {
    this.bpmInputEl.value = bpm;
    this.bpmSliderEl.value = bpm;
  }

  updateSyncMode(isExternal) {
    this.bpmInputEl.disabled = isExternal;
    this.bpmSliderEl.disabled = isExternal;
    this.midiInSelectEl.disabled = !isExternal;
  }

  populatePorts(selectEl, ports, selectedPort) {
    const prevVal = selectEl.value;
    selectEl.innerHTML = "";

    if (!ports || ports.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = selectEl === this.midiInSelectEl ? "Nincs MIDI bemenet" : "Nincs MIDI kimenet";
      selectEl.appendChild(opt);
      return;
    }

    const loopMidiPort = ports.find((p) => p.name && p.name.toLowerCase().includes("loopmidi"));
    const preferredId = selectedPort ? selectedPort.id : (loopMidiPort ? loopMidiPort.id : (prevVal || ports[0].id));

    ports.forEach((port) => {
      const opt = document.createElement("option");
      opt.value = port.id;
      opt.textContent = port.name;
      if (port.id === preferredId) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    });
  }

  setStatus(text) {
    this.midiStatusEl.innerHTML = text;
  }

  getChannel() {
    return Number(this.midiChannelEl.value);
  }

  setChannel(val) {
    this.midiChannelEl.value = String(val);
  }

  getProfileKey() {
    return this.drumMachineSelectEl.value;
  }

  getSyncMode() {
    return this.syncModeSelectEl.value;
  }
}
