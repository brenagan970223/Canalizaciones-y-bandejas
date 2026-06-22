import {
  CONDUCTORES_MM2, CONDUCTORES_AWG, TUBERIAS,
  ANCHOS_BANDEJA, ALTURAS_BANDEJA,
  getFillFactor, getAreaConductor,
} from '../data/conduitData.js';

const TIPO_CONDUCTOR = [
  { value: 'potencia',  label: 'Potencia' },
  { value: 'tierra',    label: 'Puesta a tierra (EGC)' },
  { value: 'neutro',    label: 'Neutro' },
  { value: 'control',   label: 'Control / señal' },
  { value: 'pv',        label: 'PV Wire (Solar)' },
];

const CONDUCTORES_KCMIL = CONDUCTORES_AWG.filter(c =>
  ['250 MCM', '300 MCM', '350 MCM', '500 MCM'].includes(c.label)
);

function getDefaultCalibre(unidad) {
  if (unidad === 'mm²') return CONDUCTORES_MM2[3].label;    // 6 mm²
  if (unidad === 'kcmil') return CONDUCTORES_KCMIL[0].label; // 250 MCM
  return CONDUCTORES_AWG[4].label; // 6 AWG
}

function newId() { return Date.now() + Math.floor(Math.random() * 1000); }

function emptyConductor() {
  const d = CONDUCTORES_AWG[4].d_ext; // 6 AWG
  return {
    id: newId(),
    tipo: 'potencia',
    unidad: 'AWG',
    calibre: CONDUCTORES_AWG[4].label,
    cantidad: 1,
    d_ext: d,
    area_unit: getAreaConductor(d),
  };
}

export function defaultTramoConduit() {
  return {
    id: newId(),
    nombre: '',
    canalizacion: 'conduit',
    altBandeja: 80,
    conductores: [emptyConductor()],
    resultado: null,
  };
}

function resolveD(unidad, calibre) {
  if (unidad === 'mm²') {
    return CONDUCTORES_MM2.find(c => c.label === calibre)?.d_ext ?? 6.34;
  }
  // AWG and kcmil both look up from CONDUCTORES_AWG
  return CONDUCTORES_AWG.find(c => c.label === calibre)?.d_ext ?? 6.47;
}

function calcTramo(tramo) {
  const { conductores, canalizacion, altBandeja } = tramo;
  const totalConductores = conductores.reduce((s, c) => s + c.cantidad, 0);
  const areaTotal = conductores.reduce((s, c) => s + getAreaConductor(c.d_ext) * c.cantidad, 0);

  if (canalizacion === 'conduit') {
    const fillFactor = getFillFactor(totalConductores);
    const areaReq = areaTotal / fillFactor;
    const tuberia = TUBERIAS.find(t => t.area >= areaReq) ?? TUBERIAS[TUBERIAS.length - 1];
    const fillPct = (areaTotal / tuberia.area) * 100;
    return {
      tipo: 'conduit',
      areaTotal: areaTotal.toFixed(2),
      fillFactor: (fillFactor * 100).toFixed(0),
      areaReq: areaReq.toFixed(2),
      tuberia: tuberia.label,
      d_int: tuberia.d_int,
      areaDisp: tuberia.area.toFixed(2),
      fillPct: fillPct.toFixed(1),
      ok: fillPct <= fillFactor * 100 + 0.5,
      totalConductores,
    };
  } else {
    // Bandeja escalera: 50% de W×H (NTC 2050 392.22 / RETIE 2024)
    const fill = 0.50;
    for (const w of ANCHOS_BANDEJA) {
      const areaDisp = fill * w * altBandeja;
      if (areaTotal <= areaDisp) {
        return {
          tipo: 'bandeja',
          areaTotal: areaTotal.toFixed(2),
          ancho: w,
          alto: altBandeja,
          areaDisp: areaDisp.toFixed(2),
          fillPct: ((areaTotal / areaDisp) * 100).toFixed(1),
          ok: true,
          totalConductores,
        };
      }
    }
    const w = ANCHOS_BANDEJA[ANCHOS_BANDEJA.length - 1];
    const areaDisp = fill * w * altBandeja;
    return {
      tipo: 'bandeja',
      areaTotal: areaTotal.toFixed(2),
      ancho: w,
      alto: altBandeja,
      areaDisp: areaDisp.toFixed(2),
      fillPct: ((areaTotal / areaDisp) * 100).toFixed(1),
      ok: false,
      totalConductores,
    };
  }
}

// ── Componente principal ───────────────────────────────────────────────────
export default function ConduitCalculator({ tramos, setTramos }) {

  function updateTramo(id, patch) {
    setTramos(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
  }

  function addTramo() {
    setTramos(prev => [...prev, defaultTramoConduit()]);
  }

  function removeTramo(id) {
    setTramos(prev => prev.filter(t => t.id !== id));
  }

  function addConductor(tramoId) {
    setTramos(prev => prev.map(t =>
      t.id === tramoId ? { ...t, conductores: [...t.conductores, emptyConductor()] } : t
    ));
  }

  function removeConductor(tramoId, cId) {
    setTramos(prev => prev.map(t =>
      t.id === tramoId ? { ...t, conductores: t.conductores.filter(c => c.id !== cId) } : t
    ));
  }

  function updateConductor(tramoId, cId, patch) {
    setTramos(prev => prev.map(t => {
      if (t.id !== tramoId) return t;
      const conductores = t.conductores.map(c => {
        if (c.id !== cId) return c;
        const updated = { ...c, ...patch };
        const d_ext = resolveD(updated.unidad, updated.calibre);
        return { ...updated, d_ext, area_unit: getAreaConductor(d_ext) };
      });
      return { ...t, conductores };
    }));
  }

  function calcularTodos() {
    setTramos(prev => prev.map(t => ({ ...t, resultado: calcTramo(t) })));
  }

  function calcularTramo(id) {
    setTramos(prev => prev.map(t =>
      t.id === id ? { ...t, resultado: calcTramo(t) } : t
    ));
  }

  return (
    <div className="conduit-calc">
      <div className="conduit-header">
        <div>
          <h2>Verificador de Canalizaciones</h2>
          <p className="conduit-sub">Selecciona el tramo, conductores y tipo de canalización — NTC 2050 / RETIE 2024</p>
        </div>
        <div className="conduit-header-btns">
          <button className="btn-add-tramo" onClick={addTramo}>+ Agregar tramo</button>
          <button className="btn-calc-all" onClick={calcularTodos}>Calcular todos</button>
        </div>
      </div>

      <div className="tramos-list">
        {tramos.map((tramo, ti) => (
          <div key={tramo.id} className="tramo-card">
            {/* Header del tramo */}
            <div className="tramo-header">
              <div className="tramo-num">Tramo {ti + 1}</div>
              <input
                className="tramo-nombre"
                placeholder="Nombre del tramo (ej: Paneles → Tab. DC)"
                value={tramo.nombre}
                onChange={e => updateTramo(tramo.id, { nombre: e.target.value })}
              />
              <div className="tramo-tipo-btns">
                <button
                  className={`tipo-btn ${tramo.canalizacion === 'conduit' ? 'active' : ''}`}
                  onClick={() => updateTramo(tramo.id, { canalizacion: 'conduit' })}
                >Tubería (conduit)</button>
                <button
                  className={`tipo-btn ${tramo.canalizacion === 'bandeja' ? 'active' : ''}`}
                  onClick={() => updateTramo(tramo.id, { canalizacion: 'bandeja' })}
                >Bandeja escalera</button>
              </div>
              {tramo.canalizacion === 'bandeja' && (
                <select
                  className="alt-select"
                  value={tramo.altBandeja}
                  onChange={e => updateTramo(tramo.id, { altBandeja: parseInt(e.target.value) })}
                >
                  {ALTURAS_BANDEJA.map(h => (
                    <option key={h} value={h}>Alto {h} mm</option>
                  ))}
                </select>
              )}
              {tramos.length > 1 && (
                <button className="btn-remove-tramo" onClick={() => removeTramo(tramo.id)} title="Eliminar tramo">✕</button>
              )}
            </div>

            {/* Tabla de conductores */}
            <div className="conductores-table-wrap">
              <table className="conductores-table">
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Unidad</th>
                    <th>Calibre</th>
                    <th>Cantidad</th>
                    <th>Ø ext (mm)</th>
                    <th>Área unit. (mm²)</th>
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
                    return (
                      <tr key={c.id} className={`row-${c.tipo}`}>
                        <td>
                          <select value={c.tipo}
                            onChange={e => updateConductor(tramo.id, c.id, { tipo: e.target.value })}>
                            {TIPO_CONDUCTOR.map(t => (
                              <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {/* Visible unit toggle: mm² / AWG / kcmil */}
                          <div className="unit-toggle">
                            {['mm²', 'AWG', 'kcmil'].map(u => (
                              <button
                                key={u}
                                className={c.unidad === u ? 'active' : ''}
                                onClick={() => {
                                  const def = getDefaultCalibre(u);
                                  updateConductor(tramo.id, c.id, { unidad: u, calibre: def });
                                }}
                              >{u}</button>
                            ))}
                          </div>
                        </td>
                        <td>
                          <select value={c.calibre}
                            onChange={e => updateConductor(tramo.id, c.id, { calibre: e.target.value })}>
                            {opciones.map(o => <option key={o.label}>{o.label}</option>)}
                          </select>
                        </td>
                        <td>
                          <input type="number" min="1" max="99" value={c.cantidad}
                            onChange={e => updateConductor(tramo.id, c.id, { cantidad: Math.max(1, parseInt(e.target.value) || 1) })}
                            className="qty-input" />
                        </td>
                        <td className="num-cell">{c.d_ext.toFixed(2)}</td>
                        <td className="num-cell">{c.area_unit.toFixed(2)}</td>
                        <td className="num-cell total-cell">{(c.area_unit * c.cantidad).toFixed(2)}</td>
                        <td>
                          {tramo.conductores.length > 1 && (
                            <button className="btn-rm-conductor" onClick={() => removeConductor(tramo.id, c.id)}>✕</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={6} className="total-label">Área total ocupada</td>
                    <td className="num-cell total-cell bold">
                      {tramo.conductores.reduce((s, c) => s + c.area_unit * c.cantidad, 0).toFixed(2)} mm²
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="tramo-actions">
              <button className="btn-add-conductor" onClick={() => addConductor(tramo.id)}>
                + Agregar conductor
              </button>
              <button className="btn-calc-tramo" onClick={() => calcularTramo(tramo.id)}>
                Calcular tramo
              </button>
            </div>

            {/* Resultado */}
            {tramo.resultado && <ResultadoTramo r={tramo.resultado} nombre={tramo.nombre} />}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Panel de resultado ────────────────────────────────────────────────────
function ResultadoTramo({ r, nombre }) {
  const fillNum = parseFloat(r.fillPct);
  const limitePct = r.tipo === 'conduit' ? parseFloat(r.fillFactor) : 50;
  const isOk = r.ok;

  return (
    <div className={`resultado-tramo ${isOk ? 'res-ok' : 'res-fail'}`}>
      <div className="res-titulo">
        {isOk ? '✔' : '✘'} RESULTADO — {nombre || 'Tramo'}
      </div>
      <div className="res-body">
        {r.tipo === 'conduit' ? (
          <table className="informe-table">
            <tbody>
              <tr>
                <td>Tubería seleccionada</td>
                <td>{r.tuberia} ({r.d_int} mm Ø interior)</td>
              </tr>
              <tr>
                <td>Área conductores</td>
                <td>{r.areaTotal} mm²</td>
              </tr>
              <tr>
                <td>Área disponible</td>
                <td>{r.areaDisp} mm²</td>
              </tr>
              <tr>
                <td>Factor de llenado</td>
                <td>
                  {r.fillFactor}%&nbsp;
                  ({r.totalConductores >= 3 ? '≥ 3 conductores' : r.totalConductores === 2 ? '2 conductores' : '1 conductor'})
                </td>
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
                <td>Norma</td>
                <td>NTC 2050 Cap. 9 Tabla 1</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="informe-table">
            <tbody>
              <tr>
                <td>Bandeja seleccionada</td>
                <td>{r.ancho} mm × {r.alto} mm</td>
              </tr>
              <tr>
                <td>Área conductores</td>
                <td>{r.areaTotal} mm²</td>
              </tr>
              <tr>
                <td>Área disponible (50% W×H)</td>
                <td>{r.areaDisp} mm²</td>
              </tr>
              <tr>
                <td>Factor de llenado</td>
                <td>50% (NTC 2050 Art.392.22)</td>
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
                <td>Norma</td>
                <td>NTC 2050 Art.392.22 · RETIE 2024 Art.3.17.6.2</td>
              </tr>
            </tbody>
          </table>
        )}

        {!isOk && (
          <div className="error-msg" style={{ marginTop: 8 }}>
            Llenado excedido — {r.fillPct}% &gt; {limitePct}% — Aumente la canalización
          </div>
        )}
      </div>
    </div>
  );
}
