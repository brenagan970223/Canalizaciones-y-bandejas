// NTC 2050 Chapter 9, Table 5 - THHN/THWN-2 conductor data
// OD in mm, area_mm2 = cross-sectional area of conductor (metal), area_insulated = π*(OD)²/4

export const AWG_ORDER = [
  '14','12','10','8','6','4','3','2','1',
  '1/0','2/0','3/0','4/0',
  '250','300','350','400','500','600','700','750','800','900','1000'
];

// mm² of conductor metal (NTC 2050 Table 8, Chapter 9)
export const CONDUCTOR_DATA = {
  '14':   { awg: '14',   mm2: 2.08,   od_thhn: 3.63,  R_ac_75: 10.20, R_dc_75: 9.61,  X_pvc: 0.197, kcmil: null },
  '12':   { awg: '12',   mm2: 3.31,   od_thhn: 4.11,  R_ac_75: 6.57,  R_dc_75: 6.09,  X_pvc: 0.164, kcmil: null },
  '10':   { awg: '10',   mm2: 5.26,   od_thhn: 4.83,  R_ac_75: 4.14,  R_dc_75: 3.83,  X_pvc: 0.148, kcmil: null },
  '8':    { awg: '8',    mm2: 8.37,   od_thhn: 6.27,  R_ac_75: 2.57,  R_dc_75: 2.41,  X_pvc: 0.131, kcmil: null },
  '6':    { awg: '6',    mm2: 13.30,  od_thhn: 7.52,  R_ac_75: 1.62,  R_dc_75: 1.52,  X_pvc: 0.115, kcmil: null },
  '4':    { awg: '4',    mm2: 21.15,  od_thhn: 8.64,  R_ac_75: 1.02,  R_dc_75: 0.953, X_pvc: 0.098, kcmil: null },
  '3':    { awg: '3',    mm2: 26.67,  od_thhn: 9.40,  R_ac_75: 0.810, R_dc_75: 0.756, X_pvc: 0.095, kcmil: null },
  '2':    { awg: '2',    mm2: 33.62,  od_thhn: 10.21, R_ac_75: 0.641, R_dc_75: 0.599, X_pvc: 0.095, kcmil: null },
  '1':    { awg: '1',    mm2: 42.41,  od_thhn: 11.18, R_ac_75: 0.510, R_dc_75: 0.476, X_pvc: 0.082, kcmil: null },
  '1/0':  { awg: '1/0',  mm2: 53.49,  od_thhn: 12.37, R_ac_75: 0.405, R_dc_75: 0.378, X_pvc: 0.082, kcmil: 211  },
  '2/0':  { awg: '2/0',  mm2: 67.43,  od_thhn: 13.51, R_ac_75: 0.322, R_dc_75: 0.300, X_pvc: 0.066, kcmil: 266  },
  '3/0':  { awg: '3/0',  mm2: 85.01,  od_thhn: 14.73, R_ac_75: 0.254, R_dc_75: 0.238, X_pvc: 0.066, kcmil: 336  },
  '4/0':  { awg: '4/0',  mm2: 107.20, od_thhn: 16.10, R_ac_75: 0.201, R_dc_75: 0.190, X_pvc: 0.066, kcmil: 422  },
  '250':  { awg: '250',  mm2: 126.67, od_thhn: 17.91, R_ac_75: 0.171, R_dc_75: 0.161, X_pvc: 0.066, kcmil: 250  },
  '300':  { awg: '300',  mm2: 152.00, od_thhn: 19.18, R_ac_75: 0.143, R_dc_75: 0.134, X_pvc: 0.066, kcmil: 300  },
  '350':  { awg: '350',  mm2: 177.35, od_thhn: 20.60, R_ac_75: 0.122, R_dc_75: 0.115, X_pvc: 0.049, kcmil: 350  },
  '400':  { awg: '400',  mm2: 202.68, od_thhn: 21.72, R_ac_75: 0.108, R_dc_75: 0.101, X_pvc: 0.049, kcmil: 400  },
  '500':  { awg: '500',  mm2: 253.35, od_thhn: 24.00, R_ac_75: 0.0858,R_dc_75: 0.0808,X_pvc: 0.049, kcmil: 500  },
  '600':  { awg: '600',  mm2: 304.02, od_thhn: 26.19, R_ac_75: 0.0719,R_dc_75: 0.0675,X_pvc: 0.049, kcmil: 600  },
  '700':  { awg: '700',  mm2: 354.69, od_thhn: 27.94, R_ac_75: 0.0606,R_dc_75: 0.0579,X_pvc: 0.049, kcmil: 700  },
  '750':  { awg: '750',  mm2: 380.02, od_thhn: 28.70, R_ac_75: 0.0568,R_dc_75: 0.0541,X_pvc: 0.049, kcmil: 750  },
  '800':  { awg: '800',  mm2: 405.35, od_thhn: 29.64, R_ac_75: 0.0544,R_dc_75: 0.0507,X_pvc: 0.049, kcmil: 800  },
  '900':  { awg: '900',  mm2: 456.02, od_thhn: 31.24, R_ac_75: 0.0481,R_dc_75: 0.0452,X_pvc: 0.049, kcmil: 900  },
  '1000': { awg: '1000', mm2: 506.68, od_thhn: 32.54, R_ac_75: 0.0434,R_dc_75: 0.0407,X_pvc: 0.049, kcmil: 1000 },
};

// Threshold: >= 4/0 AWG for multiconductor large section rule
export function isLargeMulticonductor(awg) {
  const largeSet = new Set(['4/0','250','300','350','400','500','600','700','750','800','900','1000']);
  return largeSet.has(awg);
}

// Threshold: >= 1000 kcmil for monoconductor large section rule
export function isLargeMonoconductor(awg) {
  const largeSet = new Set(['1000']);
  return largeSet.has(awg);
}

export function getAreaInsulated(od_mm) {
  return Math.PI * Math.pow(od_mm, 2) / 4;
}

export function getKcmil(awg) {
  const d = CONDUCTOR_DATA[awg];
  return d ? d.kcmil : null;
}
