// Diámetros exteriores con aislamiento — fuente: Libro2.xlsx / NTC 2050 Cap. 9 Tabla 5

export const CONDUCTORES_MM2 = [
  { label: '1.5 mm²',     mm2: 1.5,    d_ext: 4.74  },
  { label: '2.5 mm²',     mm2: 2.5,    d_ext: 5.21  },
  { label: '4 mm²',       mm2: 4,      d_ext: 5.76  },
  { label: '6 mm²',       mm2: 6,      d_ext: 6.34  },
  { label: '10 mm²',      mm2: 10,     d_ext: 7.33  },
  { label: '16 mm²',      mm2: 16,     d_ext: 8.44  },
  { label: '25 mm²',      mm2: 25,     d_ext: 10.31 },
  { label: '35 mm²',      mm2: 35,     d_ext: 11.66 },
  { label: '50 mm²',      mm2: 50,     d_ext: 13.58 },
  { label: '70 mm²',      mm2: 70,     d_ext: 15.55 },
  { label: '95 mm²',      mm2: 95,     d_ext: 17.94 },
  { label: '120 mm²',     mm2: 120,    d_ext: 19.96 },
  { label: '150 mm²',     mm2: 150,    d_ext: 22.23 },
  { label: '185 mm²',     mm2: 185,    d_ext: 24.72 },
  { label: '240 mm²',     mm2: 240,    d_ext: 31.31 },
  { label: '253.35 mm²',  mm2: 253.35, d_ext: 34.85 },
];

export const CONDUCTORES_AWG = [
  { label: '14 AWG',   awg: '14',   d_ext: 2.89  },
  { label: '12 AWG',   awg: '12',   d_ext: 3.36  },
  { label: '10 AWG',   awg: '10',   d_ext: 4.21  },
  { label: '8 AWG',    awg: '8',    d_ext: 5.53  },
  { label: '6 AWG',    awg: '6',    d_ext: 6.47  },
  { label: '4 AWG',    awg: '4',    d_ext: 8.23  },
  { label: '2 AWG',    awg: '2',    d_ext: 9.72  },
  { label: '1 AWG',    awg: '1',    d_ext: 11.05 },
  { label: '1/0 AWG',  awg: '1/0',  d_ext: 12.03 },
  { label: '2/0 AWG',  awg: '2/0',  d_ext: 13.12 },
  { label: '3/0 AWG',  awg: '3/0',  d_ext: 14.35 },
  { label: '4/0 AWG',  awg: '4/0',  d_ext: 15.74 },
  { label: '250 MCM',  awg: '250',  d_ext: 17.86 },
  { label: '300 MCM',  awg: '300',  d_ext: 19.22 },
  { label: '350 MCM',  awg: '350',  d_ext: 20.46 },
  { label: '500 MCM',  awg: '500',  d_ext: 23.48 },
];

// Tuberías — diámetro interior en mm (NEC Chapter 9, Annex C)
export const TUBERIAS = [
  { label: '½"',   d_int: 15.8,  area: Math.PI * Math.pow(15.8 / 2, 2)  },
  { label: '¾"',   d_int: 20.0,  area: Math.PI * Math.pow(20.0 / 2, 2)  },
  { label: '1"',   d_int: 25.0,  area: Math.PI * Math.pow(25.0 / 2, 2)  },
  { label: '1¼"',  d_int: 34.0,  area: Math.PI * Math.pow(34.0 / 2, 2)  },
  { label: '1½"',  d_int: 39.0,  area: Math.PI * Math.pow(39.0 / 2, 2)  },
  { label: '2"',   d_int: 50.0,  area: Math.PI * Math.pow(50.0 / 2, 2)  },
  { label: '2½"',  d_int: 62.0,  area: Math.PI * Math.pow(62.0 / 2, 2)  },
  { label: '3"',   d_int: 81.0,  area: Math.PI * Math.pow(81.0 / 2, 2)  },
  { label: '4"',   d_int: 104.0, area: Math.PI * Math.pow(104.0 / 2, 2) },
  { label: '6"',   d_int: 151.2, area: Math.PI * Math.pow(151.2 / 2, 2) },
];

// Anchos estándar de bandeja escalera (mm)
export const ANCHOS_BANDEJA = [100, 150, 200, 250, 300, 400, 450, 500, 600];
export const ALTURAS_BANDEJA = [50, 80, 100, 150];

// Factor de llenado NEC/NTC 2050 para conduit (Capítulo 9, Tabla 1)
export function getFillFactor(totalConductors) {
  if (totalConductors === 1) return 0.53;
  if (totalConductors === 2) return 0.31;
  return 0.40; // 3 o más
}

export function getAreaConductor(d_ext) {
  return Math.PI * Math.pow(d_ext / 2, 2);
}
