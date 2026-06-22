import { useState } from 'react';
import { AWG_ORDER } from '../data/conductorData.js';

export default function InputForm({ defaultValues, onCalculate }) {
  const [f, setF] = useState({ ...defaultValues });

  function set(key, val) {
    setF(prev => ({ ...prev, [key]: val }));
  }

  function num(key, val) {
    setF(prev => ({ ...prev, [key]: parseFloat(val) || 0 }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onCalculate({ ...f, phases: parseInt(f.phases), quantity: parseInt(f.quantity) });
  }

  const isDC = f.systemType === 'dc';
  const isPV = f.conductorType === 'pv';
  const isControl = f.conductorType === 'control';
  const isMono = f.conductorType === 'mono';

  return (
    <form className="input-form" onSubmit={handleSubmit}>
      <h2 className="section-title">Parámetros del Sistema</h2>

      {/* Sistema */}
      <div className="form-group">
        <label>Tipo de sistema</label>
        <div className="radio-group">
          <label className={`radio-btn ${f.systemType === 'ac' ? 'active' : ''}`}>
            <input type="radio" value="ac" checked={f.systemType === 'ac'}
              onChange={() => set('systemType', 'ac')} /> CA (AC)
          </label>
          <label className={`radio-btn ${f.systemType === 'dc' ? 'active' : ''}`}>
            <input type="radio" value="dc" checked={f.systemType === 'dc'}
              onChange={() => { set('systemType', 'dc'); set('conductorType', 'pv'); }} /> CC (DC / Solar)
          </label>
        </div>
      </div>

      {!isDC && (
        <div className="form-group">
          <label>Fases</label>
          <div className="radio-group">
            <label className={`radio-btn ${f.phases === 1 ? 'active' : ''}`}>
              <input type="radio" value={1} checked={f.phases === 1}
                onChange={() => set('phases', 1)} /> Monofásico
            </label>
            <label className={`radio-btn ${f.phases === 3 ? 'active' : ''}`}>
              <input type="radio" value={3} checked={f.phases === 3}
                onChange={() => set('phases', 3)} /> Trifásico
            </label>
          </div>
        </div>
      )}

      <div className="form-group">
        <label>Tipo de conductor</label>
        <select value={f.conductorType} onChange={e => set('conductorType', e.target.value)}>
          {!isDC && <option value="multi">Multiconductor (potencia)</option>}
          {!isDC && <option value="mono">Monoconductor (potencia)</option>}
          {!isDC && <option value="control">Control / señal</option>}
          <option value="pv">PV Wire (fotovoltaico)</option>
        </select>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Calibre AWG / kcmil</label>
          <select value={f.awg} onChange={e => set('awg', e.target.value)}>
            {AWG_ORDER.map(a => (
              <option key={a} value={a}>{a >= '250' && !a.includes('/') ? `${a} kcmil` : `${a} AWG`}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Cantidad conductores de fase</label>
          <input type="number" min="1" max="50" value={f.quantity}
            onChange={e => num('quantity', e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Material</label>
          <select value={f.material} onChange={e => set('material', e.target.value)}>
            <option value="copper">Cobre</option>
            <option value="aluminum">Aluminio</option>
          </select>
        </div>
        <div className="form-group">
          <label>Temperatura aislamiento (°C)</label>
          <select value={f.insulTemp} onChange={e => num('insulTemp', e.target.value)}>
            <option value={60}>60°C (TW)</option>
            <option value={75}>75°C (THW, XHHW)</option>
            <option value={90}>90°C (THHN, THWN-2)</option>
          </select>
        </div>
      </div>

      {!isControl && (
        <div className="form-group">
          <label className="checkbox-label">
            <input type="checkbox" checked={f.hasNeutral}
              onChange={e => set('hasNeutral', e.target.checked)} />
            Incluir conductor neutro (mismo calibre)
          </label>
        </div>
      )}

      <h2 className="section-title">Parámetros del Circuito</h2>

      <div className="form-row">
        <div className="form-group">
          <label>Corriente continua I<sub>cont</sub> (A)</label>
          <input type="number" min="0" step="0.1" value={f.I_cont}
            onChange={e => num('I_cont', e.target.value)} />
        </div>
        <div className="form-group">
          <label>Corriente no continua I<sub>nc</sub> (A)</label>
          <input type="number" min="0" step="0.1" value={f.I_noncont}
            onChange={e => num('I_noncont', e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Tensión nominal (V)</label>
          <input type="number" min="1" value={f.V_nominal}
            onChange={e => num('V_nominal', e.target.value)} />
        </div>
        <div className="form-group">
          <label>Longitud circuito (m)</label>
          <input type="number" min="0" step="0.5" value={f.length}
            onChange={e => num('length', e.target.value)} />
        </div>
      </div>

      {!isDC && (
        <div className="form-row">
          <div className="form-group">
            <label>Factor de potencia (cos θ)</label>
            <input type="number" min="0.1" max="1" step="0.01" value={f.pf}
              onChange={e => num('pf', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Límite caída de tensión (%)</label>
            <input type="number" min="0.5" max="10" step="0.5" value={f.Vd_limit}
              onChange={e => num('Vd_limit', e.target.value)} />
          </div>
        </div>
      )}

      {isDC && (
        <div className="form-group">
          <label>Límite caída de tensión CC (%)</label>
          <input type="number" min="0.5" max="10" step="0.5" value={f.Vd_limit}
            onChange={e => num('Vd_limit', e.target.value)} />
        </div>
      )}

      <h2 className="section-title">Protección</h2>

      <div className="form-group">
        <label>OCPD — Dispositivo de protección (A)</label>
        <input type="number" min="1" value={f.ocpd}
          onChange={e => num('ocpd', e.target.value)} />
      </div>

      <div className="form-group">
        <label className="checkbox-label">
          <input type="checkbox" checked={f.includeEGC}
            onChange={e => set('includeEGC', e.target.checked)} />
          Incluir conductor de puesta a tierra (EGC)
        </label>
      </div>

      {f.includeEGC && (
        <div className="form-group">
          <label>Material EGC</label>
          <select value={f.egcMaterial} onChange={e => set('egcMaterial', e.target.value)}>
            <option value="copper">Cobre</option>
            <option value="aluminum">Aluminio</option>
          </select>
        </div>
      )}

      <h2 className="section-title">Bandeja y Condiciones Ambientales</h2>

      <div className="form-row">
        <div className="form-group">
          <label>Tipo de bandeja</label>
          <select value={f.trayType} onChange={e => set('trayType', e.target.value)}>
            <option value="ladder">Escalera (Ladder)</option>
            <option value="ventilated">Fondo ventilado</option>
            <option value="solid">Fondo sólido</option>
          </select>
        </div>
        <div className="form-group">
          <label>Altura útil de la bandeja H (mm)</label>
          <select value={f.trayHeight} onChange={e => num('trayHeight', e.target.value)}>
            <option value={50}>50 mm</option>
            <option value={75}>75 mm</option>
            <option value={100}>100 mm</option>
            <option value={150}>150 mm</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="checkbox-label">
          <input type="checkbox" checked={f.hasSolidCover}
            onChange={e => set('hasSolidCover', e.target.checked)} />
          Bandeja con tapa sólida (sin ventilación) {'>'} 1.8 m
        </label>
      </div>

      {isMono && (
        <div className="form-group">
          <label>Disposición de monoconductores</label>
          <select value={f.arrangement} onChange={e => set('arrangement', e.target.value)}>
            <option value="grouped">Agrupados compactos</option>
            <option value="large_grouped">Agrupados compactos ≥ 600 kcmil</option>
            <option value="single_layer">Capa única (espacio ≥ 1×OD)</option>
            <option value="trifoil">Trifolio (espacio ≥ 2.15×OD)</option>
          </select>
        </div>
      )}

      <div className="form-row">
        <div className="form-group">
          <label>Temperatura ambiente máx. (°C)</label>
          <input type="number" min="10" max="80" value={f.T_amb}
            onChange={e => num('T_amb', e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label className="checkbox-label">
          <input type="checkbox" checked={f.roofInstall}
            onChange={e => set('roofInstall', e.target.checked)} />
          Instalación sobre cubierta expuesta al sol
        </label>
      </div>

      {f.roofInstall && (
        <div className="form-group">
          <label>Distancia vertical a la cubierta (mm)</label>
          <input type="number" min="0" max="1000" value={f.roofDistance}
            onChange={e => num('roofDistance', e.target.value)} />
          <span className="field-hint">
            {f.roofDistance <= 13 ? '+33°C' :
             f.roofDistance <= 90 ? '+22°C' :
             f.roofDistance <= 300 ? '+17°C' :
             f.roofDistance <= 900 ? '+14°C' : '+0°C'} adicionados a T_amb
          </span>
        </div>
      )}

      <button type="submit" className="btn-calculate">Calcular Bandeja</button>
    </form>
  );
}
