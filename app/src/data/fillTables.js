// RETIE 2024 (Resolución 40117) + NTC 2050 Section 392.22
// Fill area tables for cable trays
// Areas in mm² (converted from ×10³ mm² in the standard)
// Sd in METERS when used in mixed formulas

// Standard tray widths available
export const STANDARD_WIDTHS = [50, 100, 150, 200, 250, 300, 400];
export const STANDARD_HEIGHTS = [50, 75, 100, 150];

// Table 3.17.6.2.a - Multiconductor cables (≤ 2000V)
// col1: ladder/ventilated max area (mm²)
// col2_base: base value for mixed formula (ladder/ventilated) → col2_base - (30000 * Sd_m)
// col3: solid bottom max area (mm²)
// col4_base: base value for mixed formula (solid) → col4_base - (25000 * Sd_m)
// Note: ×10³ mm² × 1000 = mm², Sd in meters so (30 × Sd_m) × 1000 = 30000 × Sd_m
export const MULTI_FILL_TABLE = {
  50:  { col1: 1500,  col2_base: 1500,  col3: 1200, col4_base: 1200 },
  100: { col1: 3000,  col2_base: 3000,  col3: 2300, col4_base: 2300 },
  150: { col1: 4500,  col2_base: 4500,  col3: 3500, col4_base: 3500 },
  200: { col1: 5600,  col2_base: 5600,  col3: 4400, col4_base: 4400 },
  250: { col1: 6100,  col2_base: 6100,  col3: 4800, col4_base: 4800 },
  300: { col1: 8400,  col2_base: 8400,  col3: 6500, col4_base: 6500 },
  400: { col1: 11200, col2_base: 11200, col3: 8600, col4_base: 8600 },
};

// Table 3.17.6.2.b - Monoconductor cables (≤ 2000V), ladder/ventilated only
// col1: 250–900 kcmil area limit (mm²)
// col2_base: mixed formula base → col2_base - (28000 * Sd_m)
export const MONO_FILL_TABLE = {
  50:  { col1: 1400,  col2_base: 1400  },
  100: { col1: 2800,  col2_base: 2800  },
  150: { col1: 4200,  col2_base: 4200  },
  200: { col1: 5600,  col2_base: 5600  },
  250: { col1: 6100,  col2_base: 6100  },
  300: { col1: 8400,  col2_base: 8400  },
  400: { col1: 11200, col2_base: 11200 },
};

// NTC 2050 Section 392.22(A)(2) - Control/signal cables fill limits
// Ladder/ventilated: 50% of W*H (H capped at 150mm)
// Solid bottom: 40% of W*H (H capped at 150mm)
export function getControlFillLimit(width, height, trayType) {
  const h = Math.min(height, 150);
  if (trayType === 'solid') {
    return 0.40 * width * h;
  }
  return 0.50 * width * h;
}

// PV Wire fill limits (NTC 2050 690.31(C)(2))
// Ladder/ventilated: 50% of W*H
// Solid: 40% of W*H
export function getPVFillLimit(width, height, trayType) {
  if (trayType === 'solid') {
    return 0.40 * width * height;
  }
  return 0.50 * width * height;
}

// Get multiconductor fill limit for given scenario
// trayType: 'ladder'|'ventilated'|'solid'
// Sd_large: sum of diameters of large conductors (>=4/0 AWG) in METERS
// largeConductorCount: number of large conductors present
export function getMultiFillLimit(width, Sd_large_m, hasMixed, trayType) {
  const row = MULTI_FILL_TABLE[width];
  if (!row) return null;
  const isSolid = trayType === 'solid';

  if (!hasMixed) {
    return isSolid ? row.col3 : row.col1;
  } else {
    const limit = isSolid
      ? row.col4_base - (25000 * Sd_large_m)
      : row.col2_base - (30000 * Sd_large_m);
    return Math.max(0, limit);
  }
}

// Get monoconductor fill limit
// Sd_large_m: sum of diameters of conductors >= 1000 kcmil in METERS
export function getMonoFillLimit(width, Sd_large_m, hasMixed) {
  const row = MONO_FILL_TABLE[width];
  if (!row) return null;
  if (!hasMixed) {
    return row.col1;
  }
  return Math.max(0, row.col2_base - (28000 * Sd_large_m));
}
