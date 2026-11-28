import { DRUM_CATALOG, DRUM_MACHINES_MAP } from "./drum_catalog.js";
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

export const DEFAULT_MICROTIMING = 0;  // 0 szegmens: pontosan a griden (0 ms eltolás)
export const STEP_SEGMENTS = 129;      // 1 step = 129 szegmens
export const TOTAL_CYCLE_SEGMENTS = 2064; // 16 step * 129 szegmens = 2064 szegmens a teljes körre

// Lépés Microtiming / Nudge eltolásának kiszámítása a 2064 szegmenses vonalzó alapján:
// 1 step = 129 szegmens.
// 0 = Griden (0 ms eltolás, 0 szegmens).
// -64 = Korábban (-64 szegmens).
// +64 = Később (+64 szegmens).
// Két szomszédos lépésnél (1. lépés max +64 szegmens, 2. lépés max -64 szegmens):
// Távolságuk: 129 - 64 - 64 = PONTOSAN 1 SZEGMENSNYI KÖZ MARAD KÖZTÜK.
// 116 BPM-nél a teljes 16 lépéses körre (2064 szegmens) pontosan 1 ms jut szegmensenként.
export function getMicrotimingOffsetMs(segmentVal, stepDurationMs) {
  let seg = Number(segmentVal);
  if (isNaN(seg)) seg = 0;
  // Régi 0..127-es projekt kompatibilitás (ha 64 volt a közép):
  if (seg === 64) seg = 0;
  else if (seg > 64 && seg <= 127) seg = seg - 64;

  const clamped = Math.max(-64, Math.min(64, Math.round(seg)));
  return (clamped / STEP_SEGMENTS) * stepDurationMs;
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
    name: "Synth 1: Acid Bass",
    label: "Synth 1: Acid Bass",
    shortLabel: "SYNTH 1",
    type: "synth",
    defaultNote: 36, // C2
    color: "#06b6d4",
    midiChannel: 0
  },
  {
    id: "synth2",
    name: "Synth 2: Poly Lead",
    label: "Synth 2: Poly Lead",
    shortLabel: "SYNTH 2",
    type: "synth",
    defaultNote: 60, // C4
    color: "#a855f7",
    midiChannel: 1
  },
  {
    id: "synth3",
    name: "Synth 3: Pluck Pad",
    label: "Synth 3: Pluck Pad",
    shortLabel: "SYNTH 3",
    type: "synth",
    defaultNote: 67, // G4
    color: "#f59e0b",
    midiChannel: 2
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

export const DEFAULT_DRUM_TRACKS = [
  { id: "drum1", name: "1: Kick (BD)", label: "1: Kick (BD)", type: "drum", machine: "rolandtr808", sound: "bd", variation: 0, strudelKey: "RolandTR808_bd", note: 36, color: "#ef4444", midiChannel: 9 },
  { id: "drum2", name: "2: Snare (SD)", label: "2: Snare (SD)", type: "drum", machine: "rolandtr808", sound: "sd", variation: 0, strudelKey: "RolandTR808_sd", note: 38, color: "#f97316", midiChannel: 9 },
  { id: "drum3", name: "3: Closed Hat", label: "3: Closed Hat", type: "drum", machine: "rolandtr808", sound: "hh", variation: 0, strudelKey: "RolandTR808_hh", note: 42, color: "#eab308", midiChannel: 9 },
  { id: "drum4", name: "4: Open Hat", label: "4: Open Hat", type: "drum", machine: "rolandtr808", sound: "oh", variation: 0, strudelKey: "RolandTR808_oh", note: 46, color: "#84cc16", midiChannel: 9 },
  { id: "drum5", name: "5: Hand Clap", label: "5: Hand Clap", type: "drum", machine: "rolandtr808", sound: "cp", variation: 0, strudelKey: "RolandTR808_cp", note: 39, color: "#10b981", midiChannel: 9 },
  { id: "drum6", name: "6: Low Tom", label: "6: Low Tom", type: "drum", machine: "rolandtr808", sound: "lt", variation: 0, strudelKey: "RolandTR808_lt", note: 41, color: "#06b6d4", midiChannel: 9 },
  { id: "drum7", name: "7: High Tom", label: "7: High Tom", type: "drum", machine: "rolandtr808", sound: "ht", variation: 0, strudelKey: "RolandTR808_ht", note: 48, color: "#3b82f6", midiChannel: 9 },
  { id: "drum8", name: "8: Rimshot", label: "8: Rimshot", type: "drum", machine: "rolandtr808", sound: "rim", variation: 0, strudelKey: "RolandTR808_rim", note: 37, color: "#8b5cf6", midiChannel: 9 },
  { id: "drum9", name: "9: Cowbell", label: "9: Cowbell", type: "drum", machine: "rolandtr808", sound: "cb", variation: 0, strudelKey: "RolandTR808_cb", note: 56, color: "#ec4899", midiChannel: 9 },
  { id: "drum10", name: "10: Crash", label: "10: Crash", type: "drum", machine: "rolandtr808", sound: "cr", variation: 0, strudelKey: "RolandTR808_cr", note: 49, color: "#f43f5e", midiChannel: 9 }
];

export const DEFAULT_TRACKS = [
  ...DEFAULT_DRUM_TRACKS,
  ...DEFAULT_SYNTH_TRACKS
];

function makeKitPreset(key, name, category, machineId, soundMap = {}, defaultChannel = 9) {
  const defaultSlots = [
    { id: "drum1", name: "1: Kick (BD)", sound: "bd", note: 36, color: "#ef4444" },
    { id: "drum2", name: "2: Snare (SD)", sound: "sd", note: 38, color: "#f97316" },
    { id: "drum3", name: "3: Closed Hat", sound: "hh", note: 42, color: "#eab308" },
    { id: "drum4", name: "4: Open Hat", sound: "oh", note: 46, color: "#84cc16" },
    { id: "drum5", name: "5: Hand Clap", sound: "cp", note: 39, color: "#10b981" },
    { id: "drum6", name: "6: Low Tom", sound: "lt", note: 41, color: "#06b6d4" },
    { id: "drum7", name: "7: High Tom", sound: "ht", note: 48, color: "#3b82f6" },
    { id: "drum8", name: "8: Rimshot", sound: "rim", note: 37, color: "#8b5cf6" },
    { id: "drum9", name: "9: Cowbell", sound: "cb", note: 56, color: "#ec4899" },
    { id: "drum10", name: "10: Crash", sound: "cr", note: 49, color: "#f43f5e" }
  ];

  const mObj = DRUM_MACHINES_MAP[machineId];
  const drumTracks = defaultSlots.map((slot) => {
    const sId = soundMap[slot.sound] || slot.sound;
    let matched = mObj ? mObj.sounds.find(s => s.id === sId) : null;
    if (!matched && mObj && mObj.sounds.length > 0) {
      matched = mObj.sounds[0];
    }
    const sKey = matched ? matched.strudelKey : `${machineId}_${sId}`;
    const cleanLabel = `${slot.id.replace("drum", "D")}: ${matched ? matched.label.split("(")[0].trim() : sId.toUpperCase()}`;
    return {
      id: slot.id,
      name: cleanLabel,
      label: cleanLabel,
      type: "drum",
      machine: machineId,
      sound: matched ? matched.id : sId,
      variation: 0,
      strudelKey: sKey,
      note: slot.note,
      color: slot.color,
      midiChannel: defaultChannel
    };
  });

  const tracks = [
    ...drumTracks,
    ...DEFAULT_SYNTH_TRACKS
  ];

  return { key, name, category, defaultChannel, tracks };
}

export const KIT_PRESETS = {
  tr808: makeKitPreset("tr808", "Roland TR-808 (Klasszikus Analóg)", "Roland TR & Rhythm Series", "rolandtr808"),
  tr909: makeKitPreset("tr909", "Roland TR-909 (Club Techno)", "Roland TR & Rhythm Series", "rolandtr909"),
  tr707: makeKitPreset("tr707", "Roland TR-707 (Digital Vintage)", "Roland TR & Rhythm Series", "rolandtr707"),
  tr606: makeKitPreset("tr606", "Roland TR-606 (Acid Drumatix)", "Roland TR & Rhythm Series", "rolandtr606"),
  linndrum: makeKitPreset("linndrum", "LinnDrum LM-2 (80s Pop)", "Linn & E-mu Heritage", "linndrum"),
  mpc60: makeKitPreset("mpc60", "Akai MPC-60 (BoomBap Hip-Hop)", "Akai Samplers", "akaimpc60"),
  xr10: makeKitPreset("xr10", "Akai XR-10 (Electro Punch)", "Akai Samplers", "akaixr10"),
  rm50: makeKitPreset("rm50", "Yamaha RM-50 (Rich Studio PCM)", "Yamaha & Digital Classics", "yamaharm50"),
  dr550: makeKitPreset("dr550", "Boss DR-550 (90s Beatbox)", "Boss DR Series", "bossdr550"),
  dr110: makeKitPreset("dr110", "Boss DR-110 (Dr. Rhythm)", "Boss DR Series", "bossdr110"),
  sp1200: makeKitPreset("sp1200", "E-mu SP-1200 (Gritty 12-Bit)", "Linn & E-mu Heritage", "emusp12"),
  dmx: makeKitPreset("dmx", "Oberheim DMX (Classic Hip-Hop)", "Linn & E-mu Heritage", "oberheimdmx"),
  simmonssdsv: makeKitPreset("simmonssdsv", "Simmons SDS-V (Space Synth Drums)", "Simmons & Vintage Classics", "simmonssds5"),
  korgminipops: makeKitPreset("korgminipops", "Korg Minipops (Vintage Electro)", "Korg Drum Machines", "korgminipops"),
  korgm1: makeKitPreset("korgm1", "Korg M1 (House & Dance)", "Korg Drum Machines", "korgm1"),
  casiorz1: makeKitPreset("casiorz1", "Casio RZ-1 (Sampled 80s Beat)", "Casio Classics", "casiorz1"),
  hybrid: {
    key: "hybrid",
    name: "🔥 Hibrid Modern Kit (A Legjobb Válogatás)",
    category: "Speciális Hibrid Szettek",
    defaultChannel: 9,
    tracks: [
      { id: "drum1", name: "D1: RM-50 Heavy Kick", label: "D1: RM-50 Heavy Kick", type: "drum", machine: "yamaharm50", sound: "bd", variation: 2, strudelKey: "YamahaRM50_bd", note: 36, color: "#ef4444" },
      { id: "drum2", name: "D2: 909 Snappy Snare", label: "D2: 909 Snappy Snare", type: "drum", machine: "rolandtr909", sound: "sd", variation: 0, strudelKey: "RolandTR909_sd", note: 38, color: "#f97316" },
      { id: "drum3", name: "D3: 808 Tight Hat", label: "D3: 808 Tight Hat", type: "drum", machine: "rolandtr808", sound: "hh", variation: 0, strudelKey: "RolandTR808_hh", note: 42, color: "#eab308" },
      { id: "drum4", name: "D4: 909 Open Hat", label: "D4: 909 Open Hat", type: "drum", machine: "rolandtr909", sound: "oh", variation: 0, strudelKey: "RolandTR909_oh", note: 46, color: "#84cc16" },
      { id: "drum5", name: "D5: 808 Hand Clap", label: "D5: 808 Hand Clap", type: "drum", machine: "rolandtr808", sound: "cp", variation: 0, strudelKey: "RolandTR808_cp", note: 39, color: "#10b981" },
      { id: "drum6", name: "D6: Simmons Low Tom", label: "D6: Simmons Low Tom", type: "drum", machine: "simmonssds5", sound: "lt", variation: 0, strudelKey: "SimmonsSDS5_lt", note: 41, color: "#06b6d4" },
      { id: "drum7", name: "D7: Simmons High Tom", label: "D7: Simmons High Tom", type: "drum", machine: "simmonssds5", sound: "ht", variation: 0, strudelKey: "SimmonsSDS5_ht", note: 48, color: "#3b82f6" },
      { id: "drum8", name: "D8: LinnDrum Rimshot", label: "D8: LinnDrum Rimshot", type: "drum", machine: "linndrum", sound: "rim", variation: 0, strudelKey: "LinnDrum_rim", note: 37, color: "#8b5cf6" },
      { id: "drum9", name: "D9: 808 Cowbell", label: "D9: 808 Cowbell", type: "drum", machine: "rolandtr808", sound: "cb", variation: 0, strudelKey: "RolandTR808_cb", note: 56, color: "#ec4899" },
      { id: "drum10", name: "D10: Korg M1 Crash", label: "D10: Korg M1 Crash", type: "drum", machine: "korgm1", sound: "cr", variation: 0, strudelKey: "KorgM1_cr", note: 49, color: "#f43f5e" },
      ...DEFAULT_SYNTH_TRACKS
    ]
  }
};

export const DRUM_PROFILES = KIT_PRESETS;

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

