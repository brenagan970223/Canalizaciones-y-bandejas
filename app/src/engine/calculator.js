import { CONDUCTOR_DATA, AWG_ORDER, getAreaInsulated, isLargeMulticonductor, isLargeMonoconductor } from '../data/conductorData.js';
import { getBaseAmpacity, getTempRef } from '../data/ampacityTables.js';
import { STANDARD_WIDTHS, STANDARD_HEIGHTS, getMultiFillLimit, getMonoFillLimit, getControlFillLimit, getPVFillLimit } from '../data/fillTables.js';
import { getEGC, getEGC_OD } from '../data/egcTable.js';

// ─── Temperature correction factor (NTC 2050 310.15(B)(2)) ───────────────────
function tempCorrectionFactor(T_c, T_amb_eff, T_ref) {
  const num = T_c - T_amb_eff;
  const den = T_c - T_ref;
  if (den <= 0 || num <= 0) return 0;
  return Math.sqrt(num / den);
}

// ─── Roof adder (NTC 2050 310.15(B)(3)(c)) ───────────────────────────────────
function getRoofAdder(distanceMM) {
  if (distanceMM <= 13)  return 33;
  if (distanceMM <= 90)  return 22;
  if (distanceMM <= 300) return 17;
  if (distanceMM <= 900) return 14;
  return 0;
}

// ─── Tray adjustment factor (NTC 2050 392.80) ─────────────────────────────────
function getTrayFactor(conductorType, arrangement, hasSolidCover) {
  // conductorType: 'multi' | 'mono'
  // arrangement: 'grouped' | 'single_layer' | 'trifoil' | 'large_grouped'
  if (conductorType === 'multi') {
    return hasSolidCover ? 0.95 : 1.00;
  }
  // monoconductor
  if (arrangement === 'large_grouped') return hasSolidCover ? 0.70 : 0.75;
  if (arrangement === 'grouped')       return hasSolidCover ? 0.60 : 0.65;
  if (arrangement === 'single_layer')  return 1.00;
  if (arrangement === 'trifoil')       return 1.00;
  return 0.65;
}

// ─── Voltage drop ─────────────────────────────────────────────────────────────
function calcVoltageDrop(systemType, phases, I_design, length_m, R_ohm_km, X_ohm_km, pf, V_nominal) {
  const R = R_ohm_km / 1000; // Ω/m
  const X = X_ohm_km / 1000;
  const cosTheta = pf;
  const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
  let Vd;
  if (systemType === 'dc') {
    Vd = 2 * I_design * length_m * R;
  } else if (phases === 3) {
    Vd = Math.sqrt(3) * I_design * length_m * (R * cosTheta + X * sinTheta);
  } else {
    Vd = 2 * I_design * length_m * (R * cosTheta + X * sinTheta);
  }
  return { Vd, pct: (Vd / V_nominal) * 100 };
}

// ─── Next AWG up ──────────────────────────────────────────────────────────────
function nextAWG(awg) {
  const idx = AWG_ORDER.indexOf(awg);
  if (idx < 0 || idx >= AWG_ORDER.length - 1) return null;
  return AWG_ORDER[idx + 1];
}

// ─── Main calculation ─────────────────────────────────────────────────────────
export function calculate(inputs) {
  const {
    systemType,       // 'ac' | 'dc'
    phases,           // 1 | 3 (for AC)
    conductorType,    // 'multi' | 'mono' | 'control' | 'pv'
    awg,              // initial AWG
    quantity,         // number of phase conductors
    material,         // 'copper' | 'aluminum'
    insulTemp,        // 60 | 75 | 90
    I_cont,           // continuous current (A)
    I_noncont,        // non-continuous current (A)
    length,           // circuit length (m)
    V_nominal,        // nominal voltage (V)
    pf,               // power factor (0-1), for DC use 1
    trayType,         // 'ladder' | 'ventilated' | 'solid'
    trayHeight,       // mm (50, 75, 100, 150)
    hasSolidCover,    // bool
    arrangement,      // 'grouped' | 'single_layer' | 'trifoil' | 'large_grouped'
    T_amb,            // ambient temperature (°C)
    roofInstall,      // bool
    roofDistance,     // mm (if roofInstall)
    ocpd,             // overcurrent protection device rating (A)
    Vd_limit,         // voltage drop limit (%)
    includeEGC,       // bool
    egcMaterial,      // 'copper' | 'aluminum'
    hasNeutral,       // bool - add neutral conductor to fill
  } = inputs;

  const errors = [];
  const warnings = [];
  let currentAWG = awg;
  let iterations = 0;
  const maxIter = AWG_ORDER.length;

  let result = null;

  while (iterations < maxIter) {
    iterations++;
    const cd = CONDUCTOR_DATA[currentAWG];
    if (!cd) { errors.push(`Calibre ${currentAWG} no encontrado.`); break; }

    const T_c = parseInt(insulTemp);
    const T_ref = getTempRef(conductorType === 'mono');

    // Roof adder
    const T_adder = roofInstall ? getRoofAdder(roofDistance) : 0;
    const T_amb_eff = T_amb + T_adder;

    // Temperature correction
    const C_temp = tempCorrectionFactor(T_c, T_amb_eff, T_ref);
    if (C_temp <= 0) {
      errors.push(`Temperatura ambiente efectiva (${T_amb_eff}°C) supera la temperatura del aislamiento (${T_c}°C).`);
      break;
    }

    // Tray factor
    const C_tray = getTrayFactor(conductorType, arrangement, hasSolidCover);

    // Base ampacity (use 90°C column if insulation allows, then cap at 75°C terminal limit)
    const I_base_90 = getBaseAmpacity(currentAWG, 90, material, conductorType === 'mono');
    const I_base_75 = getBaseAmpacity(currentAWG, 75, material, conductorType === 'mono');
    const I_base_native = getBaseAmpacity(currentAWG, T_c, material, conductorType === 'mono');

    if (I_base_native === null) {
      errors.push(`Sin datos de ampacidad para ${currentAWG} AWG.`);
      break;
    }

    // NTC 2050 110.14(C): If using 90°C insulation, apply correction from 90°C base, then cap at 75°C value
    let I_base_for_correction;
    if (T_c === 90 && I_base_90 !== null) {
      I_base_for_correction = I_base_90;
    } else {
      I_base_for_correction = I_base_native;
    }

    const I_corrected_raw = I_base_for_correction * C_temp * C_tray;
    // Cap at 75°C terminal limit
    const I_allowed = T_c === 90 && I_base_75 !== null
      ? Math.min(I_corrected_raw, I_base_75)
      : I_corrected_raw;

    // Design current (NTC 2050 215.2: 125% of continuous + non-continuous)
    const I_design = I_cont * 1.25 + I_noncont;

    // ── Geometry ─────────────────────────────────────────────────────────────
    const OD = cd.od_thhn;
    const A_c = getAreaInsulated(OD); // mm²

    // EGC
    let egcResult = null;
    let A_egc = 0;
    let OD_egc = 0;
    if (includeEGC && ocpd > 0) {
      egcResult = getEGC(ocpd, egcMaterial);
      OD_egc = getEGC_OD(egcResult.awg);
      A_egc = getAreaInsulated(OD_egc);
    }

    // Neutral
    const neutralCount = hasNeutral ? 1 : 0;
    const totalConductors = quantity + neutralCount;
    const Sa_phase = A_c * quantity;
    const Sa_neutral = A_c * neutralCount;
    const Sa_egc = A_egc;
    const Sa_total = Sa_phase + Sa_neutral + Sa_egc;

    // Sum of ODs for large conductors (used in mixed formula)
    let Sd_large_m = 0;
    let hasMixed = false;

    if (conductorType === 'multi') {
      const isLarge = isLargeMulticonductor(currentAWG);
      if (isLarge) {
        Sd_large_m = (OD / 1000) * totalConductors + (OD_egc / 1000);
        hasMixed = false; // all large: single layer rule (sum of ODs ≤ W)
      }
    } else if (conductorType === 'mono') {
      const isLarge = isLargeMonoconductor(currentAWG); // >= 1000 kcmil
      if (isLarge) {
        Sd_large_m = (OD / 1000) * totalConductors + (OD_egc / 1000);
        hasMixed = false;
      }
    }

    // Find minimum tray width
    let selectedWidth = null;
    let fillArea = null;
    let fillLimit = null;
    let fillPct = null;
    let geometryOk = false;
    let geometryNote = '';

    for (const w of STANDARD_WIDTHS) {
      let limit = 0;

      if (conductorType === 'multi') {
        const isLarge = isLargeMulticonductor(currentAWG);
        if (isLarge) {
          // Single layer rule: sum of ODs ≤ W
          const sumOD = OD * quantity + OD * neutralCount + OD_egc;
          if (trayType === 'solid') {
            // 90% rule
            limit = w * 0.90;
            fillArea = sumOD;
            geometryNote = 'Capa única (≥4/0 AWG): ΣOD ≤ 0.90×W (fondo sólido)';
          } else {
            limit = w;
            fillArea = sumOD;
            geometryNote = 'Capa única (≥4/0 AWG): ΣOD ≤ W';
          }
        } else {
          limit = getMultiFillLimit(w, Sd_large_m, hasMixed, trayType);
          fillArea = Sa_total;
          geometryNote = 'Área de llenado (NTC 2050 392.22(A))';
        }
      } else if (conductorType === 'mono') {
        const kcmil = cd.kcmil;
        const isLarge1000 = (kcmil !== null && kcmil >= 1000);
        if (isLarge1000) {
          const sumOD = OD * quantity + OD * neutralCount + OD_egc;
          limit = w;
          fillArea = sumOD;
          geometryNote = 'Capa única (≥1000 kcmil): ΣOD ≤ W';
        } else {
          limit = getMonoFillLimit(w, Sd_large_m, hasMixed);
          fillArea = Sa_total;
          geometryNote = 'Área de llenado monoconductor (NTC 2050 392.22(B))';
        }
      } else if (conductorType === 'control') {
        limit = getControlFillLimit(w, trayHeight, trayType);
        fillArea = Sa_total;
        geometryNote = 'Llenado cables de control (NTC 2050 392.22(A)(2))';
      } else if (conductorType === 'pv') {
        limit = getPVFillLimit(w, trayHeight, trayType);
        fillArea = Sa_total;
        geometryNote = 'Llenado PV Wire (NTC 2050 690.31(C)(2))';
      }

      if (fillArea <= limit && limit > 0) {
        selectedWidth = w;
        fillLimit = limit;
        fillPct = (fillArea / limit) * 100;
        geometryOk = true;
        break;
      }
    }

    if (!geometryOk) {
      errors.push('El llenado supera el límite para todos los anchos estándar disponibles (hasta 400mm). Revise la cantidad o tipo de conductores.');
      break;
    }

    // ── Ampacity check ───────────────────────────────────────────────────────
    const ampacityOk = I_allowed >= I_design;
    if (!ampacityOk) {
      const next = nextAWG(currentAWG);
      if (next) {
        currentAWG = next;
        continue;
      } else {
        errors.push('Ampacidad insuficiente incluso en el calibre máximo disponible.');
        break;
      }
    }

    // ── Voltage drop ─────────────────────────────────────────────────────────
    let vdResult = null;
    let vdOk = true;
    if (length > 0 && V_nominal > 0) {
      const R = systemType === 'dc' ? cd.R_dc_75 : cd.R_ac_75;
      const X = systemType === 'dc' ? 0 : cd.X_pvc;
      const pfVal = systemType === 'dc' ? 1 : pf;
      vdResult = calcVoltageDrop(systemType, phases, I_design, length, R, X, pfVal, V_nominal);
      vdOk = vdResult.pct <= Vd_limit;
      if (!vdOk) {
        const next = nextAWG(currentAWG);
        if (next) {
          currentAWG = next;
          continue;
        } else {
          warnings.push(`Caída de tensión (${vdResult.pct.toFixed(2)}%) supera el límite (${Vd_limit}%) incluso en el calibre máximo.`);
          vdOk = true; // allow result but with warning
        }
      }
    }

    // ── Build result ─────────────────────────────────────────────────────────
    result = {
      ok: true,
      errors,
      warnings,
      selectedAWG: currentAWG,
      inputAWG: awg,
      awgUpgraded: currentAWG !== awg,
      selectedWidth,
      trayHeight,
      trayDimensions: `${selectedWidth} mm × ${trayHeight} mm`,
      fillArea: parseFloat(fillArea.toFixed(2)),
      fillLimit: parseFloat(fillLimit.toFixed(2)),
      fillPct: parseFloat(fillPct.toFixed(1)),
      geometryOk,
      geometryNote,
      OD_conductor: OD,
      A_conductor: parseFloat(A_c.toFixed(2)),
      I_base: parseFloat(I_base_for_correction.toFixed(1)),
      C_temp: parseFloat(C_temp.toFixed(4)),
      C_tray: parseFloat(C_tray.toFixed(2)),
      T_amb_eff,
      T_adder,
      I_allowed: parseFloat(I_allowed.toFixed(1)),
      I_design: parseFloat(I_design.toFixed(1)),
      ampacityOk,
      vd: vdResult ? {
        Vd: parseFloat(vdResult.Vd.toFixed(2)),
        pct: parseFloat(vdResult.pct.toFixed(2)),
        ok: vdOk,
        limit: Vd_limit,
      } : null,
      egc: egcResult ? {
        awg: egcResult.awg,
        mm2: egcResult.mm2,
        OD: parseFloat(OD_egc.toFixed(2)),
        area: parseFloat(A_egc.toFixed(2)),
        material: egcMaterial,
      } : null,
    };
    break;
  }

  if (!result) {
    return { ok: false, errors, warnings };
  }

  if (errors.length > 0) {
    result.ok = false;
  }

  return result;
}
