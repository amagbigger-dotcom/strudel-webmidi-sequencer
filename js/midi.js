export class MidiService {
  constructor({ onPortsChanged, onClockStep, onStart, onStop, onBpmUpdate }) {
    this.midiAccess = null;
    this.selectedOutput = null;
    this.selectedInput = null;

    this.onPortsChanged = onPortsChanged;
    this.onClockStep = onClockStep;
    this.onStart = onStart;
    this.onStop = onStop;
    this.onBpmUpdate = onBpmUpdate;

    this.externalClockCount = 0;
    this.lastClockTimestamp = 0;
    this.measuredBpm = null;

    this.handleIncomingMidiMessage = this.handleIncomingMidiMessage.bind(this);
    this.refreshPorts = this.refreshPorts.bind(this);
  }

  async init() {
    if (!navigator.requestMIDIAccess) {
      throw new Error("A böngésző nem támogatja a WebMIDI API-t.");
    }
    this.midiAccess = await navigator.requestMIDIAccess();
    this.midiAccess.onstatechange = this.refreshPorts;
    this.refreshPorts();
    return this.midiAccess;
  }

  getInputs() {
    return this.midiAccess ? Array.from(this.midiAccess.inputs.values()) : [];
  }

  getOutputs() {
    return this.midiAccess ? Array.from(this.midiAccess.outputs.values()) : [];
  }

  setOutput(outputId) {
    if (!this.midiAccess) return null;
    this.selectedOutput = this.midiAccess.outputs.get(outputId) || null;
    return this.selectedOutput;
  }

  setInput(inputId) {
    if (this.selectedInput) {
      this.selectedInput.onmidimessage = null;
    }
    if (!this.midiAccess) return null;
    this.selectedInput = this.midiAccess.inputs.get(inputId) || null;
    if (this.selectedInput) {
      this.selectedInput.onmidimessage = this.handleIncomingMidiMessage;
    }
    return this.selectedInput;
  }

  refreshPorts() {
    if (!this.midiAccess) return;
    const inputs = this.getInputs();
    const outputs = this.getOutputs();

    const loopMidiOut = outputs.find((p) => p.name && p.name.toLowerCase().includes("loopmidi"));
    const currentOutId = this.selectedOutput ? this.selectedOutput.id : null;
    if (outputs.length > 0) {
      this.selectedOutput = this.midiAccess.outputs.get(currentOutId) || loopMidiOut || outputs[0];
    } else {
      this.selectedOutput = null;
    }

    const loopMidiIn = inputs.find((p) => p.name && p.name.toLowerCase().includes("loopmidi"));
    const currentInId = this.selectedInput ? this.selectedInput.id : null;
    if (inputs.length > 0) {
      const nextIn = this.midiAccess.inputs.get(currentInId) || loopMidiIn || inputs[0];
      this.setInput(nextIn.id);
    } else {
      this.setInput(null);
    }

    if (this.onPortsChanged) {
      this.onPortsChanged({
        inputs,
        outputs,
        selectedInput: this.selectedInput,
        selectedOutput: this.selectedOutput
      });
    }
  }

  handleIncomingMidiMessage(event) {
    if (!event || !event.data || event.data.length === 0) return;
    const data = event.data;
    const status = data[0];

    // 1. Realtime Start / Continue (0xFA / 0xFB)
    if (status === 0xFA || status === 0xFB) {
      this.externalClockCount = 0;
      if (this.onStart) this.onStart(status === 0xFA);
      return;
    }

    // 2. Realtime Stop (0xFC)
    if (status === 0xFC) {
      if (this.onStop) this.onStop();
      return;
    }

    // 3. MMC SysEx (MIDI Machine Control - pl. Arturia, Novation, Akai billentyűzetek Play/Stop gombjai)
    if (status === 0xF0 && data.length >= 6) {
      if (data[1] === 0x7F && data[3] === 0x06) {
        const cmd = data[4];
        if (cmd === 0x02) { // MMC Play / Deferred Play
          this.externalClockCount = 0;
          if (this.onStart) this.onStart(false);
          return;
        } else if (cmd === 0x01 || cmd === 0x09) { // MMC Stop / Pause
          if (this.onStop) this.onStop();
          return;
        }
      }
    }

    // 4. MIDI CC Transport (CC 41 = Play, CC 42 = Stop, CC 115/116/117 = Play/Stop)
    if ((status & 0xF0) === 0xB0 && data.length >= 3) {
      const cc = data[1];
      const val = data[2];
      if (val > 0) {
        if (cc === 41 || cc === 115) {
          this.externalClockCount = 0;
          if (this.onStart) this.onStart(false);
          return;
        } else if (cc === 42 || cc === 116 || cc === 117) {
          if (this.onStop) this.onStop();
          return;
        }
      }
    }

    // 5. Realtime Clock Pulse (24 PPQN - 0xF8)
    if (status === 0xF8) {
      const now = performance.now();
      if (!this.clockHistory) this.clockHistory = [];
      this.clockHistory.push(now);
      if (this.clockHistory.length > 25) {
        this.clockHistory.shift();
      }

      // Jitter-mentes BPM számítás 24 pulzuson (1 teljes negyed hangon) átlagolva:
      if (this.clockHistory.length >= 7) {
        const spanMs = now - this.clockHistory[0];
        const ticksInSpan = this.clockHistory.length - 1;
        const tickAvgMs = spanMs / ticksInSpan;
        const instantBpm = 60000 / (tickAvgMs * 24);
        if (instantBpm >= 30 && instantBpm <= 300) {
          const oldRounded = this.measuredBpm ? Math.round(this.measuredBpm) : 0;
          this.measuredBpm = instantBpm;
          const newRounded = Math.round(this.measuredBpm);
          if (newRounded !== oldRounded && this.onBpmUpdate) {
            this.onBpmUpdate(this.measuredBpm);
          }
        }
      }
      this.lastClockTimestamp = now;

      // 24 PPQN / 4 = 6 órajel pulzus egy 16-od lépésre
      if (this.externalClockCount % 6 === 0) {
        const estStepMs = this.measuredBpm ? (60 / this.measuredBpm / 4) * 1000 : (this.lastStepDurationMs || 100);
        this.lastStepDurationMs = estStepMs;
        if (this.onClockStep) this.onClockStep(estStepMs);
      }
      this.externalClockCount++;
    }
  }

  sendNote(note, velocity, channel, durationMs = 90, timestamp = 0) {
    if (!this.selectedOutput || velocity <= 0) return;
    const clampedNote = Math.max(0, Math.min(127, Number(note)));
    const clampedVel = Math.max(1, Math.min(127, Number(velocity)));
    const ch = Math.max(0, Math.min(15, Number(channel)));

    const noteOn = 0x90 + ch;
    const noteOff = 0x80 + ch;

    if (timestamp && timestamp > 0) {
      this.selectedOutput.send([noteOn, clampedNote, clampedVel], timestamp);
      this.selectedOutput.send([noteOff, clampedNote, 0], timestamp + durationMs);
    } else {
      this.selectedOutput.send([noteOn, clampedNote, clampedVel]);
      setTimeout(() => {
        if (this.selectedOutput) {
          this.selectedOutput.send([noteOff, clampedNote, 0]);
        }
      }, durationMs);
    }
  }

  sendCC(controller, value, channel = 0, timestamp = 0) {
    if (!this.selectedOutput) return;
    const ch = Math.max(0, Math.min(15, Number(channel)));
    const ccn = Math.max(0, Math.min(127, Number(controller)));
    const ccv = Math.max(0, Math.min(127, Math.round(Number(value))));
    const status = 0xB0 + ch;
    if (timestamp && timestamp > 0) {
      this.selectedOutput.send([status, ccn, ccv], timestamp);
    } else {
      this.selectedOutput.send([status, ccn, ccv]);
    }
  }

  allNotesOff() {
    if (!this.selectedOutput) return;
    try {
      for (let ch = 0; ch < 16; ch++) {
        // CC 123: All Notes Off, CC 120: All Sound Off, CC 121: Reset All Controllers
        this.selectedOutput.send([0xB0 + ch, 123, 0]);
        this.selectedOutput.send([0xB0 + ch, 120, 0]);
      }
    } catch (_) {}
  }

  sendStart() {
    if (this.selectedOutput) {
      try {
        this.selectedOutput.send([0xFA]);
      } catch (_) {}
    }
  }

  sendStop() {
    if (this.selectedOutput) {
      try {
        this.selectedOutput.send([0xFC]);
      } catch (_) {}
      this.allNotesOff();
    }
  }

  sendClock(timestamp = 0) {
    if (this.selectedOutput) {
      if (timestamp && timestamp > 0) {
        this.selectedOutput.send([0xF8], timestamp);
      } else {
        this.selectedOutput.send([0xF8]);
      }
    }
  }
}
