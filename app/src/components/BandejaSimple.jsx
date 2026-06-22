import { CONDUCTORES_MM2, CONDUCTORES_AWG, getAreaConductor } from '../data/conduitData.js';

// RETIE 2024 Tabla 3.17.6.2.a — Multiconductor < 4/0 AWG (mm²)
// col1: escalera/ventilado | col3: fondo sólido
const FILL_TABLE_MULTI = {
  100: { escalera: 3000,  solido: 2300 },
  150: { escalera: 4500,  solido: 3500 },
  200: { escalera: 5600,  solido: 4400 },
  250: { escalera: 6100,  solido: 4800 },
  300: { escalera: 8400,  solido: 6500 },
  400: { escalera: 11200, solido: 8600 },
  450: { escalera: 12600, solido: 9700 },
  500: { escalera: 14000, solido: 10700 },
  600: { escalera: 16800, solido: 12900 },
};

const ANCHOS = [100, 150, 200, 250, 300, 400, 450, 500, 600];
const ALTURAS = [50, 80, 100, 150];

const CONDUCTORES_KCMIL = CONDUCTORES_AWG.filter(c =>
  ['250 MCM', '300 MCM', '350 MCM', '500 MCM'].includes(c.label)
);

// Umbral grande: >= 4/0 AWG (120 mm² IEC / d_ext >= 15.74 mm AWG)
function esGrande(unidad, calibre) {
  if (unidad === 'mm²') {
    const c = CONDUCTORES_MM2.find(x => x.label === calibre);
    return c ? c.mm2 >= 107.21 : false;
  }
  const largeAWG = new Set(['4/0 AWG', '250 MCM', '300 MCM', '350 MCM', '500 MCM']);
  return largeAWG.has(calibre);
}

function resolveD(unidad, calibre) {
  if (unidad === 'mm²') return CONDUCTORES_MM2.find(c => c.label === calibre)?.d_ext ?? 6.34;
  // AWG and kcmil both come from CONDUCTORES_AWG list
  return CONDUCTORES_AWG.find(c => c.label === calibre)?.d_ext ?? 6.47;
}

function getDefaultCalibre(unidad) {
  if (unidad === 'mm²') return CONDUCTORES_MM2[3].label;   // 6 mm²
  if (unidad === 'kcmil') return CONDUCTORES_KCMIL[0].label; // 250 MCM
  return CONDUCTORES_AWG[4].label; // 6 AWG
}

const TIPOS = [
  { value: 'potencia', label: 'Potencia (fase)', color: '#2980b9' },
  { value: 'tierra',   label: 'Puesta a tierra (EGC)', color: '#27ae60' },
  { value: 'neutro',   label: 'Neutro', color: '#8e44ad' },
  { value: 'control',  label: 'Control / señal', color: '#e67e22' },
  { value: 'pv',       label: 'PV Wire (Solar DC)', color: '#f39c12' },
];

function newId() { return Date.now() + Math.floor(Math.random() * 1000); }

function newConductor(tipo) {
  return { id: newId(), tipo: tipo || 'potencia', unidad: 'AWG', calibre: '6 AWG', cantidad: 3, d_ext: 6.47 };
}

export function defaultTramoBandeja() {
  return {
    id: newId(),
    nombre: '',
    tipoTandeja: 'escalera',
    alto: 80,
    conductores: [newConductor('potencia'), { ...newConductor('tierra'), cantidad: 1 }],
    resultado: null,
  };
}

// ── Cálculo ────────────────────────────────────────────────────────────────
function calcular(tramo) {
  const { conductores, tipoTandeja, alto } = tramo;

  const totalConds = conductores.reduce((s, c) => s + c.cantidad, 0);
  const areaTotal = conductores.reduce((s, c) => s + getAreaConductor(c.d_ext) * c.cantidad, 0);

  const hayGrandes = conductores.some(c => esGrande(c.unidad, c.calibre) && c.tipo !== 'tierra');
  const soloControl = conductores.every(c => c.tipo === 'control' || c.tipo === 'tierra');
  const soloPV = conductores.every(c => c.tipo === 'pv' || c.tipo === 'tierra');

  let regla, articulo, limitePct;

  if (soloControl) {
    regla = 'control';
    articulo = 'NTC 2050 Art.392.22(A)(2)';
    limitePct = tipoTandeja === 'solido' ? 40 : 50;
  } else if (soloPV) {
    regla = 'pv';
    articulo = 'NTC 2050 Art.690.31(C)(2)';
    limitePct = tipoTandeja === 'solido' ? 40 : 50;
  } else if (hayGrandes && !soloControl) {
    regla = 'grandes';
    articulo = 'NTC 2050 Art.392.22(A)(1)';
    limitePct = tipoTandeja === 'solido' ? 90 : 100;
  } else {
    regla = 'tabla';
    articulo = 'RETIE 2024 Tab. 3.17.6.2.a · NTC 2050 Art.392.22(A)';
    limitePct = 40;
  }

  // Caso: conductores grandes → capa única, ΣOD <= W
  if (regla === 'grandes') {
    const sumOD = conductores.reduce((s, c) => s + c.d_ext * c.cantidad, 0);
    const factor = tipoTandeja === 'solido' ? 0.9 : 1.0;
    for (const w of ANCHOS) {
      if (sumOD <= w * factor) {
        const fillPct = (sumOD / (w * factor)) * 100;
        return {
          ok: true, regla, articulo,
          ancho: w, alto,
          areaTotal: areaTotal.toFixed(1),
          fillPct: fillPct.toFixed(1),
          limitePct: (factor * 100).toFixed(0),
          metrica: 'ΣOD',
          valorOcupado: sumOD.toFixed(1),
          valorLimite: (w * factor).toFixed(1),
          areaLimite: null,
          unidadMetrica: 'mm (suma de diámetros)',
          nota: `Capa única obligatoria — sin apilamiento. ΣOD = ${sumOD.toFixed(1)} mm`,
          totalConductores: totalConds,
        };
      }
    }
    return { ok: false, regla, articulo, nota: 'ΣOD supera el ancho máximo disponible (600 mm). Divida en varias bandejas.', totalConductores: totalConds };
  }

  // Caso: control o PV → porcentaje W×H
  if (regla === 'control' || regla === 'pv') {
    const hCalc = Math.min(alto, 150);
    const factor = limitePct / 100;
    for (const w of ANCHOS) {
      const areaDisp = factor * w * hCalc;
      if (areaTotal <= areaDisp) {
        return {
          ok: true, regla, articulo,
          ancho: w, alto,
          areaTotal: areaTotal.toFixed(1),
          fillPct: ((areaTotal / areaDisp) * 100).toFixed(1),
          limitePct,
          metrica: 'Área',
          valorOcupado: areaTotal.toFixed(1),
          valorLimite: areaDisp.toFixed(1),
          areaLimite: areaDisp,
          unidadMetrica: 'mm²',
          nota: `Límite = ${limitePct}% × W × H${alto > 150 ? ' (H limitada a 150 mm)' : ''}`,
          totalConductores: totalConds,
        };
      }
    }
    return { ok: false, regla, articulo, nota: 'Área supera el ancho máximo (600 mm). Divida en varias bandejas.', totalConductores: totalConds };
  }

  // Caso: tabla RETIE 2024 (multiconductor < 4/0 AWG)
  for (const w of ANCHOS) {
    const row = FILL_TABLE_MULTI[w];
    if (!row) continue;
    const areaLim = tipoTandeja === 'solido' ? row.solido : row.escalera;
    if (areaTotal <= areaLim) {
      const fillPct = (areaTotal / areaLim) * 100;
      return {
        ok: true, regla, articulo,
        ancho: w, alto,
        areaTotal: areaTotal.toFixed(1),
        fillPct: fillPct.toFixed(1),
        limitePct: fillPct.toFixed(1),
        areaLimite: areaLim,
        metrica: 'Área',
        valorOcupado: areaTotal.toFixed(1),
        valorLimite: areaLim.toFixed(0),
        unidadMetrica: 'mm²',
        nota: `Área límite tabla para W=${w}mm (${tipoTandeja === 'solido' ? 'fondo sólido' : 'escalera/ventilado'})`,
        totalConductores: totalConds,
      };
    }
  }
  return { ok: false, regla, articulo, nota: 'Área total supera el límite de tabla para 600 mm. Divida el circuito en varias bandejas.', totalConductores: totalConds };
}

// ── SVG sección transversal ───────────────────────────────────────────────
function TrayDiagram({ ancho, alto, tipo }) {
  const W = 180;
  const H = 110;
  const wallT = 8;
  const baseT = 8;
  const padL = 15;
  const padTop = 20;

  // Scale tray proportionally within the SVG box
  const drawW = W - padL * 2;
  const drawH = H - padTop - 12;

  const x0 = padL;
  const y0 = padTop;
  const x1 = padL + drawW;
  const yBot = padTop + drawH;

  // Ladder rungs (every ~20px)
  const rungCount = 5;
  const rungSpacing = (drawW - wallT * 2) / (rungCount + 1);
  const rungs = tipo === 'escalera' ? Array.from({ length: rungCount }, (_, i) => {
    const rx = x0 + wallT + rungSpacing * (i + 1);
    return `<line x1="${rx}" y1="${y0 + wallT}" x2="${rx}" y2="${yBot - baseT}" stroke="#aaa" stroke-width="3" stroke-linecap="round"/>`;
  }).join('') : '';

  // Dimension labels
  const wLabel = `${ancho != null ? ancho : '?'} mm`;
  const hLabel = `${alto != null ? alto : '?'} mm`;

  return (
    <svg
      className="tray-diagram"
      width={W}
      height={H + 10}
      viewBox={`0 0 ${W} ${H + 10}`}
      aria-label="Sección transversal de bandeja"
      style={{ display: 'block' }}
    >
      {/* U-channel walls */}
      {/* Left wall */}
      <rect x={x0} y={y0} width={wallT} height={drawH} fill="#6a8cae" rx="2" />
      {/* Right wall */}
      <rect x={x1 - wallT} y={y0} width={wallT} height={drawH} fill="#6a8cae" rx="2" />
      {/* Bottom */}
      <rect x={x0} y={yBot - baseT} width={drawW} height={baseT} fill="#6a8cae" rx="2" />

      {/* Rungs for ladder type */}
      {rungs && <g dangerouslySetInnerHTML={{ __html: rungs }} />}

      {/* W arrow + label */}
      <line x1={x0} y1={y0 - 8} x2={x1} y2={y0 - 8} stroke="#0d4f8b" strokeWidth="1.5" markerEnd="url(#arr)" markerStart="url(#arr)" />
      <text x={(x0 + x1) / 2} y={y0 - 10} textAnchor="middle" fontSize="9" fill="#0d4f8b" fontWeight="700">{wLabel}</text>

      {/* H arrow + label */}
      <line x1={x1 + 8} y1={y0} x2={x1 + 8} y2={yBot} stroke="#0d4f8b" strokeWidth="1.5" markerEnd="url(#arr)" markerStart="url(#arr)" />
      <text x={x1 + 12} y={(y0 + yBot) / 2} fontSize="9" fill="#0d4f8b" fontWeight="700">{hLabel}</text>

      <defs>
        <marker id="arr" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#0d4f8b" />
        </marker>
      </defs>
    </svg>
  );
}

// ── Componente principal ───────────────────────────────────────────────────
export default function BandejaSimple({ tramos, setTramos }) {
  const updTramo = (id, patch) =>
    setTramos(p => p.map(t => t.id === id ? { ...t, ...patch, resultado: null } : t));

  const addTramo = () => setTramos(p => [...p, defaultTramoBandeja()]);
  const rmTramo  = (id) => setTramos(p => p.filter(t => t.id !== id));

  const addCond = (tid) =>
    setTramos(p => p.map(t =>
      t.id === tid ? { ...t, conductores: [...t.conductores, newConductor()], resultado: null } : t));

  const rmCond = (tid, cid) =>
    setTramos(p => p.map(t =>
      t.id === tid ? { ...t, conductores: t.conductores.filter(c => c.id !== cid), resultado: null } : t));

  const updCond = (tid, cid, patch) =>
    setTramos(p => p.map(t => {
      if (t.id !== tid) return t;
      const conductores = t.conductores.map(c => {
        if (c.id !== cid) return c;
        const next = { ...c, ...patch };
        next.d_ext = resolveD(next.unidad, next.calibre);
        return next;
      });
      return { ...t, conductores, resultado: null };
    }));

  const calcTramo = (id) =>
    setTramos(p => p.map(t => t.id === id ? { ...t, resultado: calcular(t) } : t));

  const calcTodos = () =>
    setTramos(p => p.map(t => ({ ...t, resultado: calcular(t) })));

  return (
    <div className="conduit-calc">
      <div className="conduit-header">
        <div>
          <h2>Selector de Bandejas Portacables</h2>
          <p className="conduit-sub">Ingresa conductores por tramo — la app recomienda dimensiones según NTC 2050 / RETIE 2024</p>
        </div>
        <div className="conduit-header-btns">
          <button className="btn-add-tramo" onClick={addTramo}>+ Agregar tramo</button>
          <button className="btn-calc-all" onClick={calcTodos}>Calcular todos</button>
        </div>
      </div>

      <div className="tramos-list">
        {tramos.map((tramo, ti) => (
          <TramoCard
            key={tramo.id} tramo={tramo} ti={ti}
            onUpdate={p => updTramo(tramo.id, p)}
            onRemove={() => rmTramo(tramo.id)}
            onAddCond={() => addCond(tramo.id)}
            onRmCond={cid => rmCond(tramo.id, cid)}
            onUpdCond={(cid, p) => updCond(tramo.id, cid, p)}
            onCalc={() => calcTramo(tramo.id)}
            canRemove={tramos.length > 1}
          />
        ))}
      </div>
    </div>
  );
}

// ── Tarjeta de tramo ──────────────────────────────────────────────────────
function TramoCard({ tramo, ti, onUpdate, onRemove, onAddCond, onRmCond, onUpdCond, onCalc, canRemove }) {
  return (
    <div className="tramo-card">
      <div className="tramo-header">
        <div className="tramo-num">Tramo {ti + 1}</div>
        <input className="tramo-nombre" placeholder="Nombre del tramo (ej: Inversor → Tablero AC)"
          value={tramo.nombre} onChange={e => onUpdate({ nombre: e.target.value })} />

        <div className="tramo-tipo-btns">
          {['escalera', 'ventilado', 'solido'].map(tp => (
            <button key={tp}
              className={`tipo-btn ${tramo.tipoTandeja === tp ? 'active' : ''}`}
              onClick={() => onUpdate({ tipoTandeja: tp })}>
              {tp === 'escalera' ? 'Escalera' : tp === 'ventilado' ? 'Ventilado' : 'Fondo sólido'}
            </button>
          ))}
        </div>

        <select className="alt-select" value={tramo.alto}
          onChange={e => onUpdate({ alto: parseInt(e.target.value) })}>
          {ALTURAS.map(h => <option key={h} value={h}>H = {h} mm</option>)}
        </select>

        {canRemove &&
          <button className="btn-remove-tramo" onClick={onRemove}>✕</button>}
      </div>

      {/* Conductores */}
      <div className="conductores-table-wrap">
        <table className="conductores-table">
          <thead>
            <tr>
              <th>Tipo de conductor</th>
              <th>Unidad</th>
              <th>Calibre</th>
              <th style={{ width: 64 }}>Cant.</th>
              <th>Ø ext (mm)</th>
              <th>Área/unit (mm²)</th>
              <th>Área total (mm²)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {tramo.conductores.map(c => {
              let opciones;
              if (c.unidad === 'mm²') opciones = CONDUCTORES_MM2;
              else if (c.unidad === 'kcmil') opciones = CONDUCTORES_KCMIL;
              else opciones = CONDUCTORES_AWG;
              const aUnit = getAreaConductor(c.d_ext);
              return (
                <tr key={c.id} className={`row-${c.tipo}`}>
                  <td>
                    <select value={c.tipo}
                      onChange={e => onUpdCond(c.id, { tipo: e.target.value })}>
                      {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </td>
                  <td>
                    {/* Unit toggle: mm² / AWG / kcmil */}
                    <div className="unit-toggle">
                      {['mm²', 'AWG', 'kcmil'].map(u => (
                        <button
                          key={u}
                          className={c.unidad === u ? 'active' : ''}
                          onClick={() => {
                            const def = getDefaultCalibre(u);
                            onUpdCond(c.id, { unidad: u, calibre: def });
                          }}
                        >{u}</button>
                      ))}
                    </div>
                  </td>
                  <td>
                    <select value={c.calibre}
                      onChange={e => onUpdCond(c.id, { calibre: e.target.value })}>
                      {opciones.map(o => <option key={o.label}>{o.label}</option>)}
                    </select>
                  </td>
                  <td>
                    <input type="number" min="1" max="99" className="qty-input" value={c.cantidad}
                      onChange={e => onUpdCond(c.id, { cantidad: Math.max(1, parseInt(e.target.value) || 1) })} />
                  </td>
                  <td className="num-cell">{c.d_ext.toFixed(2)}</td>
                  <td className="num-cell">{aUnit.toFixed(2)}</td>
                  <td className="num-cell total-cell">{(aUnit * c.cantidad).toFixed(2)}</td>
                  <td>
                    {tramo.conductores.length > 1 &&
                      <button className="btn-rm-conductor" onClick={() => onRmCond(c.id)}>✕</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} className="total-label">Área total ocupada por todos los conductores</td>
              <td className="num-cell total-cell bold">
                {tramo.conductores.reduce((s, c) => s + getAreaConductor(c.d_ext) * c.cantidad, 0).toFixed(2)} mm²
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="tramo-actions">
        <button className="btn-add-conductor" onClick={onAddCond}>+ Conductor</button>
        <button className="btn-calc-tramo" onClick={onCalc}>Calcular bandeja</button>
      </div>

      {tramo.resultado && (
        <ResultadoBandeja r={tramo.resultado} nombre={tramo.nombre} tipo={tramo.tipoTandeja} />
      )}
    </div>
  );
}

// ── Panel de resultado ────────────────────────────────────────────────────
function ResultadoBandeja({ r, nombre, tipo }) {
  if (!r.ok) {
    return (
      <div className="resultado-tramo res-fail" style={{ margin: '0 16px 16px' }}>
        <div className="res-titulo">✘ {nombre || 'Tramo'} — Sin solución</div>
        <div className="res-body">
          <div className="error-msg">{r.nota}</div>
          <div className="res-norma">{r.articulo}</div>
        </div>
      </div>
    );
  }

  const fillNum = parseFloat(r.fillPct);
  const isOk = fillNum <= 100;
  const tipoLabel = tipo === 'escalera' ? 'Escalera (Ladder)' : tipo === 'ventilado' ? 'Fondo ventilado' : 'Fondo sólido';
  const areaLimStr = r.areaLimite != null
    ? `${Number(r.areaLimite).toLocaleString('es-CO')} mm²`
    : `${r.valorLimite} ${r.unidadMetrica}`;

  return (
    <div className={`resultado-tramo ${isOk ? 'res-ok' : 'res-fail'}`}>
      <div className="res-titulo">
        {isOk ? '✔' : '✘'} RESULTADO — {nombre || 'Tramo'}
      </div>
      <div className="res-body">
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          {/* Table */}
          <div style={{ flex: 1, minWidth: 260 }}>
            <table className="informe-table">
              <tbody>
                <tr>
                  <td>Tipo de bandeja</td>
                  <td>{tipoLabel}</td>
                </tr>
                <tr>
                  <td>Ancho W</td>
                  <td>{r.ancho} mm &nbsp;({(r.ancho / 10).toFixed(0)} cm)</td>
                </tr>
                <tr>
                  <td>Alto H (pared)</td>
                  <td>{r.alto} mm &nbsp;({(r.alto / 10).toFixed(0)} cm)</td>
                </tr>
                <tr>
                  <td>Área conductores</td>
                  <td>{r.areaTotal} mm²</td>
                </tr>
                <tr>
                  <td>Área límite tabla</td>
                  <td>{areaLimStr}</td>
                </tr>
                <tr>
                  <td>Ocupación</td>
                  <td>
                    <span className={isOk ? 'val-ok' : 'val-fail'}>
                      {r.fillPct}% &nbsp; {isOk ? '✔ Conforme' : '✘ Excedido'}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>Conductores</td>
                  <td>{r.totalConductores} conductores</td>
                </tr>
                <tr>
                  <td>Norma aplicada</td>
                  <td>{r.articulo}</td>
                </tr>
                <tr>
                  <td>Artículo NTC 2050</td>
                  <td>Art.392.22(A)</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* SVG diagram */}
          <div style={{ flexShrink: 0 }}>
            <div className="informe-section-title">Sección transversal</div>
            <TrayDiagram ancho={r.ancho} alto={r.alto} tipo={tipo} />
          </div>
        </div>

        {r.nota && (
          <div className="bandeja-nota" style={{ marginTop: 8 }}>{r.nota}</div>
        )}
      </div>
    </div>
  );
}
