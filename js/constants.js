export const STEPS = 16;
export const TOTAL_STEPS = 64;
export const PAGE_STEPS = 16;
export const NUM_PAGES = 4;
export const LOOP_LENGTHS = [16, 32, 48, 64];

export const TEMPO_SYNC_DIVISIONS = [
  { id: "1/64", label: "1/64 (Hatvannegyed)", factor: 1 / 16 },
  { id: "1/32t", label: "1/32t (Harmincketted triola)", factor: (1 / 8) * (2 / 3) },
  { id: "1/32", label: "1/32 (Harmincketted)", factor: 1 / 8 },
  { id: "1/16t", label: "1/16t (Tizenhatod triola)", factor: (1 / 4) * (2 / 3) },
  { id: "1/16", label: "1/16 (Tizenhatod)", factor: 1 / 4 },
  { id: "1/16d", label: "1/16d (Pontozott tizenhatod)", factor: (1 / 4) * 1.5 },
  { id: "1/8t", label: "1/8t (Nyolcad triola)", factor: (1 / 2) * (2 / 3) },
  { id: "1/8", label: "1/8 (Nyolcad)", factor: 1 / 2 },
  { id: "1/8d", label: "1/8d (Pontozott nyolcad)", factor: (1 / 2) * 1.5 },
  { id: "1/4t", label: "1/4t (Negyed triola)", factor: 1 * (2 / 3) },
  { id: "1/4", label: "1/4 (Negyed)", factor: 1 },
  { id: "1/4d", label: "1/4d (Pontozott negyed)", factor: 1 * 1.5 },
  { id: "1/2", label: "1/2 (Fél)", factor: 2 },
  { id: "1/1", label: "1/1 (Egész ütem)", factor: 4 },
  { id: "2/1", label: "2/1 (Két ütem)", factor: 8 }
];

export const INTENSITY_VELOCITIES = [0, 55, 95, 127];
export const INTENSITY_LABELS = ["", "55", "95", "127"];

export const DEFAULT_MICROTIMING = 64; // Középérték, pontosan a griden (0 ms eltolás)

// Lépés Microtiming / Nudge eltolásának kiszámítása (0-127 skála)
// 64 = Griden (0 ms)
// 0 = Korábban (-64 sub-tick, -0.5 * stepDuration)
// 127 = Később (+63 sub-tick, +63/128 * stepDuration)
// Két lépés között (1. lépés 127-nél, 2. lépés 0-nál) pontosan 1 felosztási egység marad.
export function getMicrotimingOffsetMs(microtiming127, stepDurationMs) {
  const clamped = Math.max(0, Math.min(127, Number(microtiming127) ?? 64));
  return ((clamped - 64) / 128) * stepDurationMs;
}

// Súlyozó / Macro Szorzó Matematika:
// 0%: Teljes csillapítás 0-ra
// 100%: Alapértelmezett (1.0x), pontosan a szekvenszeren beállított érték
// 200%: Maximális boost (127-re)
export function applyMacroWeight(stepVal127, macroPercent) {
  const weight = Math.max(0, Math.min(200, Number(macroPercent) ?? 100)) / 100;
  if (weight <= 1.0) {
    return Math.round(stepVal127 * weight);
  }
  return Math.round(stepVal127 + (127 - stepVal127) * (weight - 1.0));
}

// A 3 Dedikált Szintetizátor Sáv (a mixer végén, egyedi színekkel)
export const DEFAULT_SYNTH_TRACKS = [
  {
    id: "synth1",
    label: "Synth 1: Acid Bass",
    shortLabel: "SYNTH 1",
    type: "synth",
    defaultNote: 36, // C2
    color: "#06b6d4",
    midiChannel: 1
  },
  {
    id: "synth2",
    label: "Synth 2: Poly Lead",
    shortLabel: "SYNTH 2",
    type: "synth",
    defaultNote: 60, // C4
    color: "#a855f7",
    midiChannel: 2
  },
  {
    id: "synth3",
    label: "Synth 3: Pluck Pad",
    shortLabel: "SYNTH 3",
    type: "synth",
    defaultNote: 67, // G4
    color: "#f59e0b",
    midiChannel: 3
  }
];

// Hangjegy segédfüggvények (MIDI 0-127 -> C-1 .. G9)
export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function midiNoteToName(midiNote) {
  const note = Math.max(0, Math.min(127, Math.round(Number(midiNote))));
  const name = NOTE_NAMES[note % 12];
  const octave = Math.floor(note / 12) - 1;
  return `${name}${octave}`;
}

export function midiToFreq(midiNote) {
  return 440 * Math.pow(2, (midiNote - 69) / 12);
}

// Szintetizátor Modellek / Hangmotorok
export const SYNTH_MODELS = {
  acid303: {
    id: "acid303",
    name: "Roland TB-303 Acid Bass",
    desc: "Klasszikus analóg acid basszus agresszív szűrővel és drive-val",
    category: "Bass",
    defaultWave: "sawtooth",
    defaultFilterType: "lowpass",
    defaultCutoff: 650,
    defaultResonance: 12.0,
    defaultEnvMod: 0.65,
    defaultDecay: 0.28,
    defaultAttack: 0.003,
    defaultSustain: 0.0,
    defaultRelease: 0.1,
    defaultDrive: 0.45,
    defaultGlide: 0.05,
    defaultAccent: 0.5,
    defaultOctave: -1
  },
  juno: {
    id: "juno",
    name: "Roland Juno Poly Lead / Pad",
    desc: "Meleg dual-oszcillátoros szintetizátor sub-oszcillátorral",
    category: "Poly / Lead",
    defaultWave: "sawtooth",
    defaultFilterType: "lowpass",
    defaultCutoff: 1800,
    defaultResonance: 3.5,
    defaultEnvMod: 0.4,
    defaultDecay: 0.45,
    defaultAttack: 0.02,
    defaultSustain: 0.5,
    defaultRelease: 0.35,
    defaultDrive: 0.1,
    defaultDetune: 8,
    defaultSubOsc: 0.4,
    defaultChorus: 1,
    defaultOctave: 0
  },
  dx7: {
    id: "dx7",
    name: "Yamaha DX7 FM Digital",
    desc: "2-operátoros frekvenciamodulált FM szintézis csengő és perkusszív hangokhoz",
    category: "FM Digital",
    defaultWave: "sine",
    defaultFilterType: "lowpass",
    defaultCutoff: 3500,
    defaultResonance: 2.0,
    defaultEnvMod: 0.3,
    defaultDecay: 0.35,
    defaultAttack: 0.005,
    defaultSustain: 0.2,
    defaultRelease: 0.25,
    defaultFmRatio: 2.0,
    defaultFmIndex: 35,
    defaultDrive: 0.05,
    defaultOctave: 0
  },
  chiptune: {
    id: "chiptune",
    name: "8-Bit Retro Chiptune",
    desc: "Négyszög és pulzushullámú vintage konzol hangzás lo-fi karakterrel",
    category: "Retro / 8-Bit",
    defaultWave: "square",
    defaultFilterType: "lowpass",
    defaultCutoff: 4500,
    defaultResonance: 1.5,
    defaultEnvMod: 0.2,
    defaultDecay: 0.18,
    defaultAttack: 0.001,
    defaultSustain: 0.1,
    defaultRelease: 0.08,
    defaultPulseWidth: 0.25,
    defaultDrive: 0.2,
    defaultBitcrush: 8,
    defaultOctave: 0
  },
  pluck: {
    id: "pluck",
    name: "Acoustic / Glass Pluck",
    desc: "Pengetett fizikai modellezés és kristálytiszta harang/ambient hangok",
    category: "Pluck / Bell",
    defaultWave: "triangle",
    defaultFilterType: "lowpass",
    defaultCutoff: 2400,
    defaultResonance: 4.0,
    defaultEnvMod: 0.5,
    defaultDecay: 0.55,
    defaultAttack: 0.002,
    defaultSustain: 0.0,
    defaultRelease: 0.4,
    defaultDamping: 0.35,
    defaultDrive: 0.0,
    defaultOctave: 0
  }
};

// Arpeggiator Módok, Lépésközök és Akkordok
export const ARP_PATTERNS = [
  { id: "octaves", label: "Oktávok (Root, +12, +24)", intervals: [0, 12, 24] },
  { id: "fifth", label: "Kvint & Oktáv (0, 7, 12)", intervals: [0, 7, 12] },
  { id: "minor", label: "Moll Akkord (0, 3, 7, 12)", intervals: [0, 3, 7, 12] },
  { id: "major", label: "Dúr Akkord (0, 4, 7, 12)", intervals: [0, 4, 7, 12] },
  { id: "sus4", label: "Sus4 Akkord (0, 5, 7, 12)", intervals: [0, 5, 7, 12] },
  { id: "minor7", label: "Moll 7-es (0, 3, 7, 10, 12)", intervals: [0, 3, 7, 10, 12] },
  { id: "major7", label: "Dúr 7-es (0, 4, 7, 11, 12)", intervals: [0, 4, 7, 11, 12] }
];

export const ARP_MODES = [
  { id: "up", label: "⬆️ Felfelé (Up)" },
  { id: "down", label: "⬇️ Lefelé (Down)" },
  { id: "updown", label: "↕️ Fel és Le (Up-Down)" },
  { id: "downup", label: "↕️ Le és Fel (Down-Up)" },
  { id: "random", label: "🎲 Véletlen (Random)" },
  { id: "chord", label: "🎹 Akkord (Egyszerre)" }
];

export const ARP_RATES = [
  { id: "1/32", label: "1/32", factor: 1 / 8 },
  { id: "1/16t", label: "1/16 Triola", factor: (1 / 4) * (2 / 3) },
  { id: "1/16", label: "1/16 (Alap)", factor: 1 / 4 },
  { id: "1/8t", label: "1/8 Triola", factor: (1 / 2) * (2 / 3) },
  { id: "1/8", label: "1/8", factor: 1 / 2 },
  { id: "1/4", label: "1/4", factor: 1 }
];

// Szintetizátor P-Lock Paraméterek (Lépésenkénti szűrő és lecsengés automatizálás)
export const STEP_SYNTH_PARAMS = [
  {
    key: "cutoff",
    label: "Szűrő Vágás (Cutoff)",
    desc: "40 Hz .. 16 kHz (0–127)",
    unit: "Hz",
    default127: 64,
    color: "#06b6d4",
    toValue: (v127) => Math.round(40 * Math.pow(400, v127 / 127)),
    format: (v) => v >= 1000 ? `${(v / 1000).toFixed(1)} kHz` : `${v} Hz`
  },
  {
    key: "resonance",
    label: "Rezonancia (Q)",
    desc: "0.5 .. 20.0 rezonancia (0–127)",
    unit: "",
    default127: 40,
    color: "#a855f7",
    toValue: (v127) => 0.5 + (v127 / 127) * 19.5,
    format: (v) => Number(v).toFixed(1)
  },
  {
    key: "decay",
    label: "Lecsengés (Decay)",
    desc: "0.05s .. 2.5s hossz (0–127)",
    unit: "s",
    default127: 64,
    color: "#f59e0b",
    toValue: (v127) => 0.05 + (v127 / 127) * 2.45,
    format: (v) => `${Number(v).toFixed(2)} s`
  }
];

// A 6 dobhang-paraméter lépés-automatizálási (P-Lock) katalógusa (0-127 MIDI skálán)
export const STEP_VOICE_PARAMS = [
  {
    key: "tune",
    label: "Hangolás (Tune)",
    desc: "-12 .. +12 félhang (0–127)",
    unit: "st",
    default127: 64,
    color: "#38bdf8",
    toValue: (v127) => Math.round(((v127 - 64) / 64) * 12),
    format: (v) => `${v > 0 ? "+" + v : v} st`
  },
  {
    key: "decay",
    label: "Lecsengés (Decay)",
    desc: "0.2x .. 3.0x hossz (0–127)",
    unit: "x",
    default127: 64,
    color: "#22c55e",
    toValue: (v127) => v127 <= 64 ? (0.2 + (v127 / 64) * 0.8) : (1.0 + ((v127 - 64) / 63) * 2.0),
    format: (v) => `${Number(v).toFixed(2)}x`
  },
  {
    key: "tone",
    label: "Hangszín (Tone)",
    desc: "0.2x .. 3.0x fényesség (0–127)",
    unit: "x",
    default127: 64,
    color: "#f59e0b",
    toValue: (v127) => v127 <= 64 ? (0.2 + (v127 / 64) * 0.8) : (1.0 + ((v127 - 64) / 63) * 2.0),
    format: (v) => `${Number(v).toFixed(2)}x`
  },
  {
    key: "snap",
    label: "Csattanás (Snap)",
    desc: "0.0x .. 2.0x tranzienst (0–127)",
    unit: "x",
    default127: 64,
    color: "#f97316",
    toValue: (v127) => (v127 / 64),
    format: (v) => `${Number(v).toFixed(2)}x`
  },
  {
    key: "attack",
    label: "Felfutás (Attack)",
    desc: "1ms .. 40ms felfutás (0–127)",
    unit: "ms",
    default127: 64,
    color: "#ec4899",
    toValue: (v127) => (0.001 + (v127 / 127) * 0.040),
    format: (v) => `${Math.round(v * 1000)} ms`
  },
  {
    key: "character",
    label: "Karakter (Body)",
    desc: "0.2x .. 3.0x szub/test (0–127)",
    unit: "x",
    default127: 64,
    color: "#a855f7",
    toValue: (v127) => v127 <= 64 ? (0.2 + (v127 / 64) * 0.8) : (1.0 + ((v127 - 64) / 63) * 2.0),
    format: (v) => `${Number(v).toFixed(2)}x`
  }
];

export const DRUM_PROFILES = {
  // --- 1. ROLAND TR & RHYTHM SERIES ---
  tr808: {
    name: "Roland TR-808 (16 sáv)",
    bank: "RolandTR808",
    category: "Roland TR & Rhythm Series",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum (BD)", note: 35 },
      { id: "sd", label: "Snare Drum (SD)", note: 38 },
      { id: "lt", label: "Low Tom (LT)", note: 41 },
      { id: "mt", label: "Mid Tom (MT)", note: 45 },
      { id: "ht", label: "Hi Tom (HT)", note: 48 },
      { id: "lconga", label: "Low Conga (LC)", note: 64 },
      { id: "mconga", label: "Mid Conga (MC)", note: 63 },
      { id: "hconga", label: "Hi Conga (HC)", note: 62 },
      { id: "rim", label: "Rimshot (RS)", note: 37 },
      { id: "claves", label: "Claves (CL)", note: 75 },
      { id: "cp", label: "Hand Clap (CP)", note: 39 },
      { id: "maracas", label: "Maracas (MA)", note: 70 },
      { id: "cb", label: "Cowbell (CB)", note: 56 },
      { id: "cr", label: "Cymbal (CY)", note: 49 },
      { id: "oh", label: "Open Hi-Hat (OH)", note: 46 },
      { id: "hh", label: "Closed Hi-Hat (CH)", note: 42 }
    ]
  },
  tr909: {
    name: "Roland TR-909 (11 sáv)",
    bank: "RolandTR909",
    category: "Roland TR & Rhythm Series",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum (BD)", note: 36 },
      { id: "sd", label: "Snare Drum (SD)", note: 40 },
      { id: "rim", label: "Rimshot (RS)", note: 37 },
      { id: "cp", label: "Hand Clap (CP)", note: 39 },
      { id: "hh", label: "Closed Hi-Hat (CH)", note: 42 },
      { id: "oh", label: "Open Hi-Hat (OH)", note: 46 },
      { id: "lt", label: "Low Tom (LT)", note: 43 },
      { id: "mt", label: "Mid Tom (MT)", note: 47 },
      { id: "ht", label: "Hi Tom (HT)", note: 50 },
      { id: "cr", label: "Crash Cymbal (CC)", note: 49 },
      { id: "rd", label: "Ride Cymbal (RC)", note: 51 }
    ]
  },
  tr707: {
    name: "Roland TR-707 (12 sáv)",
    bank: "RolandTR707",
    category: "Roland TR & Rhythm Series",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum 1 (BD1)", note: 36 },
      { id: "sd", label: "Snare Drum 1 (SD1)", note: 38 },
      { id: "rim", label: "Rimshot (RS)", note: 37 },
      { id: "cp", label: "Hand Clap (CP)", note: 39 },
      { id: "hh", label: "Closed Hi-Hat (CH)", note: 42 },
      { id: "oh", label: "Open Hi-Hat (OH)", note: 46 },
      { id: "lt", label: "Low Tom (LT)", note: 41 },
      { id: "mt", label: "Mid Tom (MT)", note: 45 },
      { id: "ht", label: "Hi Tom (HT)", note: 48 },
      { id: "cb", label: "Cowbell (CB)", note: 56 },
      { id: "tb", label: "Tambourine (TB)", note: 54 },
      { id: "cr", label: "Crash Cymbal (CC)", note: 49 }
    ]
  },
  tr727: {
    name: "Roland TR-727 Latin (11 sáv)",
    bank: "RolandTR727",
    category: "Roland TR & Rhythm Series",
    defaultChannel: 9,
    tracks: [
      { id: "bongo_hi", label: "Hi Bongo", note: 60 },
      { id: "bongo_lo", label: "Low Bongo", note: 61 },
      { id: "conga_mute", label: "Mute Conga", note: 62 },
      { id: "conga_open", label: "Open Conga", note: 64 },
      { id: "timbale_hi", label: "Hi Timbale", note: 65 },
      { id: "timbale_lo", label: "Low Timbale", note: 66 },
      { id: "agogo_hi", label: "Hi Agogo", note: 67 },
      { id: "agogo_lo", label: "Low Agogo", note: 68 },
      { id: "cabasa", label: "Cabasa", note: 69 },
      { id: "maracas", label: "Maracas", note: 70 },
      { id: "quijada", label: "Quijada", note: 71 }
    ]
  },
  tr606: {
    name: "Roland TR-606 Drumatix (7 sáv)",
    bank: "RolandTR606",
    category: "Roland TR & Rhythm Series",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum (BD)", note: 36 },
      { id: "sd", label: "Snare Drum (SD)", note: 38 },
      { id: "lt", label: "Low Tom (LT)", note: 43 },
      { id: "ht", label: "Hi Tom (HT)", note: 50 },
      { id: "hh", label: "Closed Hi-Hat (CH)", note: 42 },
      { id: "oh", label: "Open Hi-Hat (OH)", note: 46 },
      { id: "cr", label: "Cymbal (CY)", note: 49 }
    ]
  },
  tr505: {
    name: "Roland TR-505 (10 sáv)",
    bank: "RolandTR505",
    category: "Roland TR & Rhythm Series",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum (BD)", note: 36 },
      { id: "sd", label: "Snare Drum (SD)", note: 38 },
      { id: "rim", label: "Rimshot (RS)", note: 37 },
      { id: "cp", label: "Hand Clap (CP)", note: 39 },
      { id: "lt", label: "Low Tom (LT)", note: 41 },
      { id: "mt", label: "Mid Tom (MT)", note: 45 },
      { id: "ht", label: "Hi Tom (HT)", note: 48 },
      { id: "hh", label: "Closed Hi-Hat (CH)", note: 42 },
      { id: "oh", label: "Open Hi-Hat (OH)", note: 46 },
      { id: "cr", label: "Crash Cymbal (CC)", note: 49 }
    ]
  },
  cr78: {
    name: "Roland CompuRhythm CR-78 (10 sáv)",
    bank: "RolandCR78",
    category: "Roland TR & Rhythm Series",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "bongo_hi", label: "Hi Bongo", note: 60 },
      { id: "bongo_lo", label: "Low Bongo", note: 61 },
      { id: "claves", label: "Claves", note: 75 },
      { id: "maracas", label: "Maracas", note: 70 },
      { id: "cb", label: "Cowbell", note: 56 },
      { id: "hh", label: "Hi-Hat", note: 42 },
      { id: "cr", label: "Cymbal", note: 49 }
    ]
  },

  // --- 2. LINN & OBERHEIM ---
  linndrum: {
    name: "LinnDrum LM-2 (13 sáv)",
    bank: "LinnDrum",
    category: "Linn & Oberheim",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Sidestick / Rim", note: 34 },
      { id: "cp", label: "Hand Clap", note: 40 },
      { id: "hh", label: "Closed Hi-Hat", note: 44 },
      { id: "oh", label: "Open Hi-Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 45 },
      { id: "mt", label: "Mid Tom", note: 47 },
      { id: "ht", label: "Hi Tom", note: 50 },
      { id: "cr", label: "Crash Cymbal", note: 49 },
      { id: "rd", label: "Ride Cymbal", note: 51 },
      { id: "cb", label: "Cowbell", note: 56 },
      { id: "tb", label: "Tambourine", note: 54 }
    ]
  },
  linn9000: {
    name: "Linn 9000 (12 sáv)",
    bank: "Linn9000",
    category: "Linn & Oberheim",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Sidestick", note: 37 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "mt", label: "Mid Tom", note: 45 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "rd", label: "Ride", note: 51 },
      { id: "tb", label: "Tambourine", note: 54 }
    ]
  },
  akailinn: {
    name: "Akai-Linn MPC60 (10 sáv)",
    bank: "AkaiLinn",
    category: "Linn & Oberheim",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Kick Drum", note: 36 },
      { id: "sd", label: "Fat Snare", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "sh", label: "Shaker", note: 70 },
      { id: "cr", label: "Crash", note: 49 }
    ]
  },
  oberheimdmx: {
    name: "Oberheim DMX (11 sáv)",
    bank: "OberheimDMX",
    category: "Linn & Oberheim",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash Cymbal", note: 49 },
      { id: "rd", label: "Ride Cymbal", note: 51 },
      { id: "sh", label: "Shaker", note: 70 }
    ]
  },
  oberheimdx: {
    name: "Oberheim DX (10 sáv)",
    bank: "OberheimDX",
    category: "Linn & Oberheim",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "sh", label: "Shaker", note: 70 }
    ]
  },

  // --- 3. E-MU SYSTEMS ---
  emusp12: {
    name: "E-Mu SP-12 12-Bit (10 sáv)",
    bank: "EmuSP12",
    category: "E-Mu Systems",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "12-Bit Kick", note: 36 },
      { id: "sd", label: "Gritty Snare", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cb", label: "Cowbell", note: 56 },
      { id: "cr", label: "Crash", note: 49 }
    ]
  },
  drumulator: {
    name: "E-Mu Drumulator (9 sáv)",
    bank: "EmuDrumulator",
    category: "E-Mu Systems",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Cymbal", note: 49 }
    ]
  },

  // --- 4. KORG ---
  korgkpr77: {
    name: "Korg KPR-77 (7 sáv)",
    bank: "KorgKPR77",
    category: "Korg",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 }
    ]
  },
  korgkr55: {
    name: "Korg KR-55 (8 sáv)",
    bank: "KorgKR55",
    category: "Korg",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "hh", label: "Hi-Hat", note: 42 },
      { id: "cr", label: "Cymbal", note: 49 },
      { id: "cb", label: "Cowbell", note: 56 },
      { id: "bongo_hi", label: "Hi Bongo", note: 60 },
      { id: "bongo_lo", label: "Low Bongo", note: 61 }
    ]
  },
  korgddd1: {
    name: "Korg DDD-1 (11 sáv)",
    bank: "KorgDDD1",
    category: "Korg",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "rd", label: "Ride", note: 51 },
      { id: "tb", label: "Tambourine", note: 54 }
    ]
  },

  // --- 5. BOSS DR. RHYTHM ---
  bossdr110: {
    name: "Boss DR-110 Graphic (6 sáv)",
    bank: "BossDR110",
    category: "Boss Dr. Rhythm",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "cr", label: "Cymbal", note: 49 }
    ]
  },
  bossdr220: {
    name: "Boss DR-220 (9 sáv)",
    bank: "BossDR220",
    category: "Boss Dr. Rhythm",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 }
    ]
  },
  bossdr55: {
    name: "Boss DR-55 Doctor Rhythm (4 sáv)",
    bank: "BossDR55",
    category: "Boss Dr. Rhythm",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "hh", label: "Hi-Hat", note: 42 }
    ]
  },

  // --- 6. ALESIS & YAMAHA ---
  alesishr16: {
    name: "Alesis HR-16 (12 sáv)",
    bank: "AlesisHR16",
    category: "Alesis & Yamaha",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Kick Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Sidestick", note: 37 },
      { id: "cp", label: "Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "mt", label: "Mid Tom", note: 45 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "rd", label: "Ride", note: 51 },
      { id: "cb", label: "Cowbell", note: 56 }
    ]
  },
  alesissr16: {
    name: "Alesis SR-16 (12 sáv)",
    bank: "AlesisSR16",
    category: "Alesis & Yamaha",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Punch Kick", note: 36 },
      { id: "sd", label: "Real Snare", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "mt", label: "Mid Tom", note: 45 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "rd", label: "Ride", note: 51 },
      { id: "tb", label: "Tambourine", note: 54 }
    ]
  },
  yamaharx5: {
    name: "Yamaha RX5 (12 sáv)",
    bank: "YamahaRX5",
    category: "Alesis & Yamaha",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "mt", label: "Mid Tom", note: 45 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "rd", label: "Ride", note: 51 },
      { id: "cb", label: "Cowbell", note: 56 }
    ]
  },
  yamaharx11: {
    name: "Yamaha RX11 (10 sáv)",
    bank: "YamahaRX11",
    category: "Alesis & Yamaha",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Hand Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "rd", label: "Ride", note: 51 }
    ]
  },

  // --- 7. SIMMONS & VINTAGE CLASSICS ---
  simmonssdsv: {
    name: "Simmons SDS-V Hexagon (5 sáv)",
    bank: "SimmonsSDSV",
    category: "Simmons & Vintage Classics",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Synth Bass Drum", note: 36 },
      { id: "sd", label: "Synth Snare", note: 38 },
      { id: "lt", label: "Low Tom (Space)", note: 41 },
      { id: "mt", label: "Mid Tom (Space)", note: 45 },
      { id: "ht", label: "Hi Tom (Space)", note: 48 }
    ]
  },
  rhythmace: {
    name: "Ace Tone Rhythm Ace (8 sáv)",
    bank: "RhythmAce",
    category: "Simmons & Vintage Classics",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum", note: 36 },
      { id: "sd", label: "Snare Drum", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "hh", label: "Hi-Hat", note: 42 },
      { id: "cr", label: "Cymbal", note: 49 },
      { id: "cb", label: "Cowbell", note: 56 },
      { id: "bongo_hi", label: "High Bongo", note: 60 },
      { id: "maracas", label: "Maracas", note: 70 }
    ]
  },
  viscospacedrum: {
    name: "Visco Space Drum (6 sáv)",
    bank: "ViscoSpaceDrum",
    category: "Simmons & Vintage Classics",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Sub Kick", note: 36 },
      { id: "sd", label: "Zap Snare", note: 38 },
      { id: "hh", label: "White Noise Hat", note: 42 },
      { id: "synth1", label: "Space Zap 1", note: 65 },
      { id: "synth2", label: "Space Zap 2", note: 67 },
      { id: "laser", label: "Laser Sweep", note: 72 }
    ]
  },
  akaixr10: {
    name: "Akai XR10 (11 sáv)",
    bank: "AkaiXR10",
    category: "Simmons & Vintage Classics",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Power Kick", note: 36 },
      { id: "sd", label: "Gated Snare", note: 38 },
      { id: "rim", label: "Rimshot", note: 37 },
      { id: "cp", label: "Dance Clap", note: 39 },
      { id: "hh", label: "Closed Hat", note: 42 },
      { id: "oh", label: "Open Hat", note: 46 },
      { id: "lt", label: "Low Tom", note: 41 },
      { id: "ht", label: "Hi Tom", note: 48 },
      { id: "cr", label: "Crash", note: 49 },
      { id: "rd", label: "Ride", note: 51 },
      { id: "perc", label: "Percussion", note: 58 }
    ]
  },
  gm: {
    name: "General MIDI Standard (12 sáv)",
    bank: "GeneralMIDI",
    category: "Simmons & Vintage Classics",
    defaultChannel: 9,
    tracks: [
      { id: "bd", label: "Bass Drum (BD)", note: 36 },
      { id: "rim", label: "Side Stick (Rim)", note: 37 },
      { id: "sd", label: "Acoustic Snare (SD)", note: 38 },
      { id: "cp", label: "Hand Clap (CP)", note: 39 },
      { id: "hh", label: "Closed Hi-Hat (CH)", note: 42 },
      { id: "lt", label: "Low Floor Tom (LT)", note: 43 },
      { id: "oh", label: "Open Hi-Hat (OH)", note: 46 },
      { id: "mt", label: "Low-Mid Tom (MT)", note: 47 },
      { id: "ht", label: "High Tom (HT)", note: 50 },
      { id: "cr", label: "Crash Cymbal 1 (CC)", note: 49 },
      { id: "rd", label: "Ride Cymbal 1 (RC)", note: 51 },
      { id: "tb", label: "Tambourine (TB)", note: 54 }
    ]
  }
};

export const STRUDEL_EFX_CATALOG = {
  none: {
    name: "Nincs effekt (Bypass)",
    param1: { label: "Nincs paraméter", min: 0, max: 100, step: 1, default: 0, unit: "%" },
    param2: { label: "Nincs paraméter", min: 0, max: 100, step: 1, default: 0, unit: "%" },
    snippet: (trackId) => `s("${trackId}")`
  },
  lpf: {
    name: "Lowpass Filter (.lpf)",
    param1: { label: "Vágási frekvencia", min: 100, max: 16000, step: 50, default: 2500, unit: "Hz" },
    param2: { label: "Rezonancia (Q)", min: 0.5, max: 12, step: 0.1, default: 2.0, unit: "Q" },
    snippet: (trackId, p1, p2) => `s("${trackId}").lpf(${Math.round(p1)}).lpq(${Number(p2).toFixed(1)})`
  },
  hpf: {
    name: "Highpass Filter (.hpf)",
    param1: { label: "Vágási frekvencia", min: 40, max: 6000, step: 20, default: 400, unit: "Hz" },
    param2: { label: "Rezonancia (Q)", min: 0.5, max: 10, step: 0.1, default: 1.5, unit: "Q" },
    snippet: (trackId, p1, p2) => `s("${trackId}").hpf(${Math.round(p1)}).hpq(${Number(p2).toFixed(1)})`
  },
  bpf: {
    name: "Bandpass Filter (.bpf)",
    param1: { label: "Középfrekvencia", min: 200, max: 8000, step: 50, default: 1200, unit: "Hz" },
    param2: { label: "Sávszélesség (Q)", min: 0.5, max: 8, step: 0.1, default: 2.0, unit: "Q" },
    snippet: (trackId, p1, p2) => `s("${trackId}").bpf(${Math.round(p1)}).bpq(${Number(p2).toFixed(1)})`
  },
  distort: {
    name: "Torzítás / Saturation (.distort)",
    param1: { label: "Drive erősség", min: 0, max: 100, step: 1, default: 40, unit: "%" },
    param2: { label: "Karakter", min: 0, max: 100, step: 1, default: 50, unit: "%" },
    snippet: (trackId, p1) => `s("${trackId}").distort(${(p1 / 50).toFixed(2)})`
  },
  crush: {
    name: "Bitcrusher (.crush)",
    param1: { label: "Felbontás (Bitek)", min: 2, max: 16, step: 1, default: 6, unit: "bit" },
    param2: { label: "Downsampling", min: 1, max: 16, step: 1, default: 3, unit: "x" },
    snippet: (trackId, p1) => `s("${trackId}").crush(${Math.round(p1)})`
  },
  delay: {
    name: "Sztereó Delay (.delay)",
    syncSupported: true,
    param1: { label: "Késleltetés ideje", min: 30, max: 800, step: 10, default: 250, unit: "ms" },
    param2: { label: "Feedback (Visszacsatolás)", min: 0, max: 90, step: 1, default: 45, unit: "%" },
    snippet: (trackId, p1, p2, syncDiv) => syncDiv ? `s("${trackId}").delay("${syncDiv}").delayfeedback(${(p2 / 100).toFixed(2)})` : `s("${trackId}").delay(${(p1 / 1000).toFixed(2)}).delayfeedback(${(p2 / 100).toFixed(2)})`
  },
  reverb: {
    name: "Térzengés / Reverb (.room)",
    syncSupported: false,
    param1: { label: "Szobaméret / Decay", min: 0.3, max: 5.0, step: 0.1, default: 2.2, unit: "s" },
    param2: { label: "Csillapítás (Damp)", min: 0, max: 100, step: 1, default: 35, unit: "%" },
    snippet: (trackId, p1) => `s("${trackId}").room(${(p1 / 5).toFixed(2)}).roomsize(${Number(p1).toFixed(1)})`
  },
  tremolo: {
    name: "Tremolo moduláció (.tremolo)",
    syncSupported: true,
    param1: { label: "Sebesség (Rate)", min: 0.5, max: 16, step: 0.2, default: 4.5, unit: "Hz" },
    param2: { label: "Moduláció mélység", min: 0, max: 100, step: 1, default: 60, unit: "%" },
    snippet: (trackId, p1, p2, syncDiv) => syncDiv ? `s("${trackId}").tremolo("${syncDiv}").tremolodepth(${(p2 / 100).toFixed(2)})` : `s("${trackId}").tremolo(${Number(p1).toFixed(1)}).tremolodepth(${(p2 / 100).toFixed(2)})`
  },
  flanger: {
    name: "Flanger / Chorus (.flanger)",
    syncSupported: true,
    param1: { label: "LFO Sebesség", min: 0.1, max: 8, step: 0.1, default: 1.2, unit: "Hz" },
    param2: { label: "Visszacsatolás", min: 0, max: 90, step: 1, default: 50, unit: "%" },
    snippet: (trackId, p1, p2, syncDiv) => syncDiv ? `s("${trackId}").flanger("${syncDiv}")` : `s("${trackId}").flanger(${Number(p1).toFixed(1)})`
  },
  phaser: {
    name: "Phaser moduláció (.phaser)",
    syncSupported: true,
    param1: { label: "LFO Sebesség", min: 0.1, max: 6, step: 0.1, default: 0.8, unit: "Hz" },
    param2: { label: "Fázis mélység", min: 0, max: 100, step: 1, default: 65, unit: "%" },
    snippet: (trackId, p1, p2, syncDiv) => syncDiv ? `s("${trackId}").phaser("${syncDiv}")` : `s("${trackId}").phaser(${Number(p1).toFixed(1)})`
  }
};

