export default function ResultsPanel({ result }) {
  if (!result.ok && result.errors?.length > 0) {
    return (
      <div className="results-error">
        <h2>Error en el cálculo</h2>
        {result.errors.map((e, i) => <p key={i} className="error-msg">{e}</p>)}
      </div>
    );
  }

  const { vd, egc } = result;
  const allOk = result.geometryOk && result.ampacityOk && (!vd || vd.ok);

  return (
    <div className="results-container">
      <div className={`result-badge ${allOk ? 'badge-ok' : 'badge-warn'}`}>
        {allOk ? '✔ Diseño conforme NTC 2050 / RETIE 2024' : '⚠ Revisar advertencias'}
      </div>

      {result.warnings?.map((w, i) => (
        <div key={i} className="warning-msg">{w}</div>
      ))}

      {/* Bandeja seleccionada */}
      <div className="result-card highlight-card">
        <h3>Bandeja Seleccionada</h3>
        <div className="big-value">{result.trayDimensions}</div>
        <div className="sub-value">Ancho × Alto (Altura de pared)</div>
        {result.awgUpgraded && (
          <div className="upgrade-note">
            Calibre aumentado de {result.inputAWG} AWG a {result.selectedAWG} AWG por ampacidad / caída de tensión
          </div>
        )}
      </div>

      {/* Llenado geométrico */}
      <div className="result-card">
        <h3>Llenado Geométrico</h3>
        <div className="metric-row">
          <span>Área ocupada</span>
          <span className="metric-val">{result.fillArea.toLocaleString()} mm²</span>
        </div>
        <div className="metric-row">
          <span>Área límite ({result.geometryNote.includes('OD') ? 'ΣOD' : 'Tabla RETIE 2024'})</span>
          <span className="metric-val">{result.fillLimit.toLocaleString()} mm²</span>
        </div>
        <div className="metric-row">
          <span>Porcentaje de llenado</span>
          <span className={`metric-val ${result.fillPct > 90 ? 'val-warn' : 'val-ok'}`}>
            {result.fillPct}%
          </span>
        </div>
        <div className="progress-bar-wrap">
          <div
            className={`progress-bar ${result.fillPct > 90 ? 'bar-warn' : 'bar-ok'}`}
            style={{ width: `${Math.min(result.fillPct, 100)}%` }}
          />
        </div>
        <div className="note-small">{result.geometryNote}</div>
        <StatusTag ok={result.geometryOk} label="Llenado" />
      </div>

      {/* Ampacidad */}
      <div className="result-card">
        <h3>Ampacidad Corregida</h3>
        <div className="metric-row">
          <span>Ampacidad base (tabla)</span>
          <span className="metric-val">{result.I_base} A</span>
        </div>
        <div className="metric-row">
          <span>Factor temperatura C<sub>temp</sub></span>
          <span className="metric-val">{result.C_temp}</span>
        </div>
        <div className="metric-row">
          <span>Factor bandeja C<sub>tray</sub></span>
          <span className="metric-val">{result.C_tray}</span>
        </div>
        <div className="metric-row">
          <span>T<sub>amb</sub> efectiva</span>
          <span className="metric-val">
            {result.T_amb_eff}°C
            {result.T_adder > 0 && <span className="tag-small"> (+{result.T_adder}°C cubierta)</span>}
          </span>
        </div>
        <div className="metric-row highlight-row">
          <span>I<sub>allowed</sub> (corregida)</span>
          <span className="metric-val val-big">{result.I_allowed} A</span>
        </div>
        <div className="metric-row">
          <span>I<sub>diseño</sub> (125% I<sub>cont</sub> + I<sub>nc</sub>)</span>
          <span className="metric-val">{result.I_design} A</span>
        </div>
        <StatusTag ok={result.ampacityOk} label="Ampacidad" />
      </div>

      {/* Caída de tensión */}
      {vd && (
        <div className="result-card">
          <h3>Caída de Tensión</h3>
          <div className="metric-row">
            <span>Caída absoluta</span>
            <span className="metric-val">{vd.Vd} V</span>
          </div>
          <div className="metric-row">
            <span>Caída porcentual</span>
            <span className={`metric-val ${vd.ok ? 'val-ok' : 'val-warn'}`}>{vd.pct}%</span>
          </div>
          <div className="metric-row">
            <span>Límite admisible</span>
            <span className="metric-val">{vd.limit}%</span>
          </div>
          <div className="progress-bar-wrap">
            <div
              className={`progress-bar ${vd.ok ? 'bar-ok' : 'bar-warn'}`}
              style={{ width: `${Math.min((vd.pct / vd.limit) * 100, 100)}%` }}
            />
          </div>
          <StatusTag ok={vd.ok} label="Caída de tensión" />
        </div>
      )}

      {/* EGC */}
      {egc && (
        <div className="result-card">
          <h3>Conductor de Puesta a Tierra (EGC)</h3>
          <div className="metric-row">
            <span>Calibre mínimo EGC ({egc.material === 'copper' ? 'Cobre' : 'Aluminio'})</span>
            <span className="metric-val">
              {egc.awg}{egc.awg.includes('/') || isNaN(egc.awg) ? '' : parseInt(egc.awg) >= 250 ? ' kcmil' : ' AWG'}
            </span>
          </div>
          <div className="metric-row">
            <span>Sección transversal</span>
            <span className="metric-val">{egc.mm2} mm²</span>
          </div>
          <div className="metric-row">
            <span>OD con aislamiento</span>
            <span className="metric-val">{egc.OD} mm</span>
          </div>
          <div className="metric-row">
            <span>Área ocupada en bandeja</span>
            <span className="metric-val">{egc.area} mm²</span>
          </div>
          <div className="note-small">NTC 2050 Tabla 250.122 — incluido en el cálculo de llenado</div>
        </div>
      )}

      {/* Resumen técnico */}
      <div className="result-card summary-card">
        <h3>Resumen Técnico</h3>
        <table className="summary-table">
          <tbody>
            <tr><td>Calibre seleccionado</td><td><strong>{result.selectedAWG} {parseInt(result.selectedAWG) >= 250 && !result.selectedAWG.includes('/') ? 'kcmil' : 'AWG'}</strong></td></tr>
            <tr><td>OD conductor</td><td>{result.OD_conductor} mm</td></tr>
            <tr><td>Área con aislamiento</td><td>{result.A_conductor} mm²</td></tr>
            <tr><td>Ancho bandeja</td><td><strong>{result.selectedWidth} mm</strong></td></tr>
            <tr><td>Alto bandeja</td><td>{result.trayHeight} mm</td></tr>
            <tr><td>Llenado</td><td>{result.fillPct}%</td></tr>
            <tr><td>I<sub>allowed</sub></td><td>{result.I_allowed} A</td></tr>
            <tr><td>I<sub>diseño</sub></td><td>{result.I_design} A</td></tr>
            {vd && <tr><td>Caída de tensión</td><td>{vd.pct}%</td></tr>}
            {egc && <tr><td>EGC</td><td>{egc.awg} AWG / {egc.mm2} mm²</td></tr>}
          </tbody>
        </table>
        <div className="norm-refs">
          <span>NTC 2050 Art.392</span>
          <span>NTC 2050 Art.310.15</span>
          <span>RETIE 2024 T.3.17.6.2</span>
          <span>NTC 2050 Art.250.122</span>
        </div>
      </div>
    </div>
  );
}

function StatusTag({ ok, label }) {
  return (
    <div className={`status-tag ${ok ? 'tag-ok' : 'tag-fail'}`}>
      {ok ? '✔' : '✘'} {label} {ok ? 'conforme' : 'NO conforme'}
    </div>
  );
}
