export const TRACKS = [
  { id: "bd",  label: "1. Kick (BD)" },
  { id: "sd",  label: "2. Snare (SD)" },
  { id: "hh",  label: "3. Closed Hat (HH)" },
  { id: "oh",  label: "4. Open Hat (OH)" },
  { id: "cp",  label: "5. Clap (CP)" },
  { id: "lt",  label: "6. Low Tom (LT)" },
  { id: "ht",  label: "7. High Tom (HT)" },
  { id: "rim", label: "8. Rim / Perc" }
];

export const DRUM_PROFILES = {
  gm: {
    name: "General MIDI Drums (Ch 10)",
    defaultChannel: 9,
    notes: { bd: 36, sd: 38, hh: 42, oh: 46, cp: 39, lt: 45, ht: 50, rim: 37 }
  },
  tr808: {
    name: "Roland TR-808 (Strudel / MIDI map)",
    defaultChannel: 9,
    notes: { bd: 35, sd: 38, hh: 42, oh: 46, cp: 39, lt: 41, ht: 48, rim: 37 }
  },
  tr909: {
    name: "Roland TR-909 (Strudel / MIDI map)",
    defaultChannel: 9,
    notes: { bd: 36, sd: 40, hh: 42, oh: 46, cp: 39, lt: 43, ht: 50, rim: 37 }
  },
  linndrum: {
    name: "LinnDrum (Strudel / MIDI map)",
    defaultChannel: 9,
    notes: { bd: 36, sd: 38, hh: 44, oh: 46, cp: 40, lt: 45, ht: 47, rim: 34 }
  }
};

export const INTENSITY_VELOCITIES = [0, 55, 95, 127];
export const INTENSITY_LABELS = ["", "55", "95", "127"];
export const STEPS = 16;
