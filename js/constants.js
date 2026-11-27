export const STEPS = 16;
export const INTENSITY_VELOCITIES = [0, 55, 95, 127];
export const INTENSITY_LABELS = ["", "55", "95", "127"];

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
