// NTC 2050 Table 250.122 - Equipment Grounding Conductor (EGC) sizing
// Based on OCPD rating (A)

export const EGC_TABLE = [
  { ocpd_max: 15,   copper_awg: '14',  copper_mm2: 2.08,   aluminum_awg: '12',  aluminum_mm2: 3.31  },
  { ocpd_max: 20,   copper_awg: '12',  copper_mm2: 3.31,   aluminum_awg: '10',  aluminum_mm2: 5.26  },
  { ocpd_max: 60,   copper_awg: '10',  copper_mm2: 5.26,   aluminum_awg: '8',   aluminum_mm2: 8.37  },
  { ocpd_max: 100,  copper_awg: '8',   copper_mm2: 8.37,   aluminum_awg: '6',   aluminum_mm2: 13.30 },
  { ocpd_max: 200,  copper_awg: '6',   copper_mm2: 13.30,  aluminum_awg: '4',   aluminum_mm2: 21.15 },
  { ocpd_max: 400,  copper_awg: '3',   copper_mm2: 26.67,  aluminum_awg: '1',   aluminum_mm2: 42.41 },
  { ocpd_max: 600,  copper_awg: '1',   copper_mm2: 42.41,  aluminum_awg: '2/0', aluminum_mm2: 67.43 },
  { ocpd_max: 800,  copper_awg: '1/0', copper_mm2: 53.49,  aluminum_awg: '3/0', aluminum_mm2: 85.01 },
  { ocpd_max: 1000, copper_awg: '2/0', copper_mm2: 67.43,  aluminum_awg: '4/0', aluminum_mm2: 107.20},
  { ocpd_max: 1200, copper_awg: '3/0', copper_mm2: 85.01,  aluminum_awg: '250', aluminum_mm2: 126.67},
  { ocpd_max: 1600, copper_awg: '4/0', copper_mm2: 107.20, aluminum_awg: '350', aluminum_mm2: 177.35},
  { ocpd_max: 2000, copper_awg: '250', copper_mm2: 126.67, aluminum_awg: '400', aluminum_mm2: 202.68},
];

export function getEGC(ocpd_A, material = 'copper') {
  for (const row of EGC_TABLE) {
    if (ocpd_A <= row.ocpd_max) {
      return {
        awg: material === 'aluminum' ? row.aluminum_awg : row.copper_awg,
        mm2: material === 'aluminum' ? row.aluminum_mm2 : row.copper_mm2,
      };
    }
  }
  // > 2000A: use Table 250.122 Note 1 - size per engineer
  return { awg: '>250', mm2: 200 };
}

// OD of EGC for fill calculation (THHN insulated)
import { CONDUCTOR_DATA } from './conductorData.js';
export function getEGC_OD(awg) {
  return CONDUCTOR_DATA[awg]?.od_thhn ?? 0;
}
