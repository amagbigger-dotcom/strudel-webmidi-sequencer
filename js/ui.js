import { TRACKS, STEPS, INTENSITY_LABELS } from './constants.js';

export class SequencerUI {
  constructor({
    onStepClick,
    onStepRightClick,
    onPlayToggle,
    onClear,
    onPreset,
    onSyncChange,
    onBpmChange,
    onInputPortChange,
    onOutputPortChange,
    onProfileChange,
    onChannelChange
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

    this.onStepClick = onStepClick;
    this.onStepRightClick = onStepRightClick;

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

  updateStrudelSnippet(portName = "loopMIDI Port", profileKey = "tr808") {
    if (!this.strudelCodeDisplayEl) return;
    const cleanPort = portName || "loopMIDI Port";
    let bankName = "RolandTR808";
    if (profileKey === "tr909") bankName = "RolandTR909";
    if (profileKey === "linndrum") bankName = "LinnDrum";

    let code = `const kb = await midikeys('${cleanPort}');\nkb().bank('${bankName}')`;
    if (profileKey === "gm") {
      code = `const kb = await midikeys('${cleanPort}');\nkb().s('sawtooth')`;
    }

    this.strudelCodeDisplayEl.textContent = code;
  }

  isSynthEnabled() {
    return this.synthToggleEl ? this.synthToggleEl.checked : true;
  }

  renderGrid(pattern, activeNotes) {
    this.gridEl.innerHTML = "";

    const header = document.createElement("div");
    header.className = "step-header";

    const spacer = document.createElement("div");
    spacer.textContent = "Sáv / MIDI Note";
    spacer.style.fontSize = "0.78rem";
    spacer.style.color = "var(--muted)";
    header.appendChild(spacer);

    for (let s = 0; s < STEPS; s++) {
      const div = document.createElement("div");
      div.className = "beat-num";
      div.textContent = s + 1;
      header.appendChild(div);
    }
    this.gridEl.appendChild(header);

    TRACKS.forEach((track, tIdx) => {
      const row = document.createElement("div");
      row.className = "track-row";

      const meta = document.createElement("div");
      meta.className = "track-meta";

      const name = document.createElement("div");
      name.className = "track-name";
      name.textContent = track.label;

      const noteInfo = document.createElement("div");
      noteInfo.className = "track-note";
      noteInfo.textContent = `Note: ${activeNotes[track.id]}`;

      meta.appendChild(name);
      meta.appendChild(noteInfo);
      row.appendChild(meta);

      for (let s = 0; s < STEPS; s++) {
        const btn = document.createElement("button");
        btn.type = "button";
        const level = pattern[tIdx][s];

        btn.className = "step-btn";
        btn.setAttribute("aria-label", `${track.label} - ${s + 1}. lépés`);

        const labelSpan = document.createElement("span");
        labelSpan.className = "step-label";
        btn.appendChild(labelSpan);

        const bar = document.createElement("div");
        bar.className = "step-bar";
        btn.appendChild(bar);

        this.applyStepVisual(btn, level);

        btn.addEventListener("click", () => {
          this.onStepClick(tIdx, s, btn);
        });

        btn.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          this.onStepRightClick(tIdx, s, btn);
        });

        row.appendChild(btn);
      }

      this.gridEl.appendChild(row);
    });
  }

  applyStepVisual(btn, level) {
    btn.classList.remove("level-1", "level-2", "level-3");
    if (level > 0) {
      btn.classList.add(`level-${level}`);
    }
    const labelEl = btn.querySelector(".step-label");
    if (labelEl) {
      labelEl.textContent = INTENSITY_LABELS[level];
    }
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
