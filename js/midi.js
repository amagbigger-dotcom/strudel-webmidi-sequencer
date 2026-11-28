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
    const status = event.data[0];

    // Realtime Start / Continue
    if (status === 0xFA || status === 0xFB) {
      this.externalClockCount = 0;
      if (this.onStart) this.onStart(status === 0xFA);
      return;
    }

    // Realtime Stop
    if (status === 0xFC) {
      if (this.onStop) this.onStop();
      return;
    }

    // Realtime Clock Pulse (24 PPQN)
    if (status === 0xF8) {
      const now = performance.now();
      if (this.lastClockTimestamp > 0) {
        const deltaMs = now - this.lastClockTimestamp;
        const instantBpm = 60000 / (deltaMs * 24);
        if (instantBpm >= 30 && instantBpm <= 300) {
          this.measuredBpm = this.measuredBpm ? this.measuredBpm * 0.85 + instantBpm * 0.15 : instantBpm;
          if (this.onBpmUpdate) this.onBpmUpdate(this.measuredBpm);
        }
      }
      this.lastClockTimestamp = now;

      // 24 PPQN / 4 = 6 órajel pulzus egy 16-od lépésre
      if (this.externalClockCount % 6 === 0) {
        const estStepMs = this.measuredBpm ? (60 / this.measuredBpm / 4) * 1000 : 100;
        if (this.onClockStep) this.onClockStep(estStepMs);
      }
      this.externalClockCount++;
    }
  }

  sendNote(note, velocity, channel, durationMs = 90) {
    if (!this.selectedOutput || velocity <= 0) return;
    const clampedNote = Math.max(0, Math.min(127, Number(note)));
    const clampedVel = Math.max(1, Math.min(127, Number(velocity)));
    const ch = Math.max(0, Math.min(15, Number(channel)));

    const noteOn = 0x90 + ch;
    const noteOff = 0x80 + ch;

    this.selectedOutput.send([noteOn, clampedNote, clampedVel]);
    setTimeout(() => {
      if (this.selectedOutput) {
        this.selectedOutput.send([noteOff, clampedNote, 0]);
      }
    }, durationMs);
  }

  sendCC(controller, value, channel = 0) {
    if (!this.selectedOutput) return;
    const ch = Math.max(0, Math.min(15, Number(channel)));
    const ccn = Math.max(0, Math.min(127, Number(controller)));
    const ccv = Math.max(0, Math.min(127, Math.round(Number(value))));
    const status = 0xB0 + ch;
    this.selectedOutput.send([status, ccn, ccv]);
  }

  sendStart() {
    if (this.selectedOutput) {
      this.selectedOutput.send([0xFA]);
    }
  }

  sendStop() {
    if (this.selectedOutput) {
      this.selectedOutput.send([0xFC]);
    }
  }

  sendClock() {
    if (this.selectedOutput) {
      this.selectedOutput.send([0xF8]);
    }
  }
}
