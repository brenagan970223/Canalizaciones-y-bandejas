import { useState } from 'react';
import ConduitCalculator, { defaultTramoConduit } from './components/ConduitCalculator.jsx';
import BandejaSimple, { defaultTramoBandeja } from './components/BandejaSimple.jsx';
import { useProyectos } from './hooks/useProyectos.js';
import './App.css';

// ── Helpers ───────────────────────────────────────────────────────────────
function newId() { return Date.now() + Math.floor(Math.random() * 1000); }
function newProjId() { return 'proj_' + Date.now(); }

function proyectoVacio() {
  return {
    id: newProjId(),
    nombre: 'Proyecto nuevo',
    tramosConduit: [defaultTramoConduit()],
    tramosBandeja: [defaultTramoBandeja()],
  };
}

// Arrays used for the unified report
const TIPO_CONDUCTOR = [
  { value: 'potencia', label: 'Potencia' },
  { value: 'tierra',   label: 'Puesta a tierra (EGC)' },
  { value: 'neutro',   label: 'Neutro' },
  { value: 'control',  label: 'Control / señal' },
  { value: 'pv',       label: 'PV Wire (Solar)' },
];

const TIPOS_BANDEJA = [
  { value: 'potencia', label: 'Potencia (fase)' },
  { value: 'tierra',   label: 'Puesta a tierra (EGC)' },
  { value: 'neutro',   label: 'Neutro' },
  { value: 'control',  label: 'Control / señal' },
  { value: 'pv',       label: 'PV Wire (Solar DC)' },
];

// ── ProyectosModal ────────────────────────────────────────────────────────
function ProyectosModal({ proyectos, onCargar, onEliminar, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Proyectos guardados</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        {proyectos.length === 0
          ? <p className="modal-empty">No hay proyectos guardados.</p>
          : <div className="modal-list">
              {proyectos.map(p => (
                <div key={p.id} className="modal-item">
                  <div className="modal-item-info">
                    <strong>{p.nombre}</strong>
                    <small>{p.fecha} · {p.tramosConduit?.length || 0} conduit · {p.tramosBandeja?.length || 0} bandejas</small>
                  </div>
                  <div className="modal-item-btns">
                    <button className="btn-proj btn-guardar" onClick={() => onCargar(p)}>Cargar</button>
                    <button className="btn-rm-conductor" onClick={() => onEliminar(p.id)}>✕</button>
                  </div>
                </div>
              ))}
            </div>
        }
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────
export default function App() {
  const [proyecto, setProyecto] = useState(proyectoVacio);
  const [guardado, setGuardado] = useState(false);
  const [tab, setTab] = useState('verificador');
  const [showModal, setShowModal] = useState(false);
  const { proyectos, guardar, eliminar } = useProyectos();

  function setTramosConduit(tramos) {
    setProyecto(p => ({ ...p, tramosConduit: typeof tramos === 'function' ? tramos(p.tramosConduit) : tramos }));
    setGuardado(false);
  }

  function setTramosBandeja(tramos) {
    setProyecto(p => ({ ...p, tramosBandeja: typeof tramos === 'function' ? tramos(p.tramosBandeja) : tramos }));
    setGuardado(false);
  }

  function handleGuardar() {
    guardar(proyecto);
    setGuardado(true);
  }

  function handleNuevo() {
    setProyecto(proyectoVacio());
    setGuardado(false);
  }

  function handleCargar(p) {
    const tramosConduit = p.tramosConduit.map(t => ({
      ...t,
      id: newId(),
      conductores: t.conductores.map(c => ({ ...c, id: newId() })),
    }));
    const tramosBandeja = p.tramosBandeja.map(t => ({
      ...t,
      id: newId(),
      conductores: t.conductores.map(c => ({ ...c, id: newId() })),
    }));
    setProyecto({ ...p, tramosConduit, tramosBandeja });
    setGuardado(true);
    setShowModal(false);
  }

  function handleExportar() {
    const datos = JSON.stringify(proyecto, null, 2);
    const blob = new Blob([datos], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proyecto.nombre.replace(/[^a-z0-9]/gi, '_') || 'proyecto'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportar(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const p = JSON.parse(ev.target.result);
        if (!p.tramosConduit || !p.tramosBandeja) throw new Error('Archivo inválido');
        handleCargar({ ...p, id: newProjId() });
        setGuardado(false);
      } catch {
        alert('El archivo no es un proyecto válido de esta aplicación.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function generarInformeProyecto() {
    const fecha = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
    const tramosConduitCalc = proyecto.tramosConduit.filter(t => t.resultado);
    const tramosBandejaCalc = proyecto.tramosBandeja.filter(t => t.resultado);

    if (tramosConduitCalc.length === 0 && tramosBandejaCalc.length === 0) {
      alert('Calcule al menos un tramo antes de generar el informe.');
      return;
    }

    // ── Sección 1: Conduit ──
    let seccionConduit = '';
    if (tramosConduitCalc.length > 0) {
      const filasConduit = tramosConduitCalc.map((t, i) => {
        const r = t.resultado;
        const canalLabel = t.canalizacion === 'conduit' ? 'Tubería (conduit)' : 'Bandeja escalera';
        const dimLabel = r.tipo === 'conduit'
          ? `${r.tuberia} — Ø ${r.d_int} mm`
          : `${r.ancho} × ${r.alto} mm`;
        const areaDisp = r.areaDisp;
        const factorLabel = r.tipo === 'conduit'
          ? `${r.fillFactor}% (NTC 2050 Cap. 9 Tab. 1)`
          : '50% W×H (Art.392.22)';
        const okCell = r.ok
          ? `<td style="text-align:center;color:#155724;font-weight:700">&#10004; ${r.fillPct}%</td>`
          : `<td style="text-align:center;color:#721c24;font-weight:700">&#10008; ${r.fillPct}%</td>`;
        const conductoresSummary = t.conductores.map(c =>
          `${c.cantidad}× ${c.calibre} (${TIPO_CONDUCTOR.find(tp => tp.value === c.tipo)?.label || c.tipo})`
        ).join('<br>');
        return `<tr>
          <td>${i + 1}. ${t.nombre || 'Sin nombre'}</td>
          <td>${canalLabel}<br><small style="color:#555">${dimLabel}</small></td>
          <td style="text-align:right">${r.areaTotal}</td>
          <td style="text-align:right">${areaDisp}</td>
          <td style="text-align:center">${factorLabel}</td>
          ${okCell}
          <td style="text-align:center">${r.totalConductores}</td>
          <td style="font-size:0.72rem;color:#444">${conductoresSummary}</td>
        </tr>`;
      }).join('');

      seccionConduit = `
        <h2 class="section-heading">SECCIÓN 1 — VERIFICACIÓN DE CANALIZACIONES (CONDUIT / TUBERÍA)</h2>
        <table>
          <thead>
            <tr>
              <th>Tramo</th>
              <th>Tipo / Especificación</th>
              <th style="text-align:right">Área ocup. (mm²)</th>
              <th style="text-align:right">Área disp. (mm²)</th>
              <th style="text-align:center">Factor llenado</th>
              <th style="text-align:center">Ocupación</th>
              <th style="text-align:center">N° cond.</th>
              <th>Conductores</th>
            </tr>
          </thead>
          <tbody>${filasConduit}</tbody>
        </table>`;
    }

    // ── Sección 2: Bandejas ──
    let seccionBandeja = '';
    if (tramosBandejaCalc.length > 0) {
      const secNum = tramosConduitCalc.length > 0 ? 2 : 1;
      const filasB = tramosBandejaCalc.map((t, i) => {
        const r = t.resultado;
        const tipoLabel = t.tipoTandeja === 'escalera' ? 'Escalera' : t.tipoTandeja === 'ventilado' ? 'Ventilado' : 'Fondo sólido';
        const dimLabel = r.ancho ? `${r.ancho} × ${r.alto} mm` : '—';
        const areaDisp = r.areaLimite != null ? Number(r.areaLimite).toFixed(1) : r.valorLimite;
        const factorLabel = r.regla === 'grandes' ? 'ΣOD ≤ W' : (r.regla === 'control' || r.regla === 'pv') ? '50% W×H' : 'Tabla RETIE Art.3.17.6.2';
        const okCell = r.ok
          ? `<td style="text-align:center;color:#155724;font-weight:700">&#10004; ${r.fillPct}%</td>`
          : `<td style="text-align:center;color:#721c24;font-weight:700">&#10008; ${r.fillPct}%</td>`;
        const conductoresSummary = t.conductores.map(c =>
          `${c.cantidad}× ${c.calibre} (${TIPOS_BANDEJA.find(tp => tp.value === c.tipo)?.label || c.tipo})`
        ).join('<br>');
        return `<tr>
          <td>${i + 1}. ${t.nombre || 'Sin nombre'}</td>
          <td>${tipoLabel}<br><small style="color:#555">${dimLabel}</small></td>
          <td style="text-align:right">${r.areaTotal}</td>
          <td style="text-align:right">${areaDisp}</td>
          <td style="text-align:center">${factorLabel}</td>
          ${okCell}
          <td style="text-align:center">${r.totalConductores}</td>
          <td style="font-size:0.72rem;color:#444">${conductoresSummary}</td>
        </tr>`;
      }).join('');

      seccionBandeja = `
        <h2 class="section-heading">SECCIÓN ${secNum} — SELECCIÓN DE BANDEJAS PORTACABLES</h2>
        <table>
          <thead>
            <tr>
              <th>Tramo</th>
              <th>Tipo / Dimensiones</th>
              <th style="text-align:right">Área ocup. (mm²)</th>
              <th style="text-align:right">Área disp. (mm²)</th>
              <th style="text-align:center">Factor llenado</th>
              <th style="text-align:center">Ocupación</th>
              <th style="text-align:center">N° cond.</th>
              <th>Conductores</th>
            </tr>
          </thead>
          <tbody>${filasB}</tbody>
        </table>`;
    }

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Informe del Proyecto — ${proyecto.nombre}</title>
<style>
  * { box-sizing:border-box; margin:0; padding:0; }
  body { font-family:Arial,Helvetica,sans-serif; font-size:10pt; color:#111; background:white; padding:20px 28px; }
  h1 { font-size:1.15rem; color:#0d4f8b; margin-bottom:3px; }
  .sub { font-size:0.78rem; color:#555; margin-bottom:2px; }
  .fecha { font-size:0.72rem; color:#888; margin-bottom:14px; }
  hr { border:none; border-top:2px solid #0d4f8b; margin:10px 0 16px; }
  .section-heading { font-size:0.95rem; color:#0d4f8b; margin:24px 0 10px; padding-bottom:4px; border-bottom:1.5px solid #ccd5e0; text-transform:uppercase; letter-spacing:0.4px; }
  table { width:100%; border-collapse:collapse; font-size:0.78rem; margin-bottom:16px; }
  th { background:#0d4f8b; color:white; padding:6px 7px; text-align:left; font-size:0.72rem; white-space:nowrap; }
  td { padding:5px 7px; border:1px solid #ccd5e0; vertical-align:top; }
  tr:nth-child(even) td { background:#f5f8fc; }
  .norm-box { margin-top:22px; border:1px solid #ccd5e0; border-radius:4px; padding:12px 14px; font-size:0.76rem; }
  .norm-box h3 { font-size:0.78rem; text-transform:uppercase; color:#0d4f8b; margin-bottom:8px; letter-spacing:0.5px; }
  .norm-box ul { padding-left:16px; line-height:1.9; color:#333; }
  .btn-print { display:block; margin:0 auto 16px; padding:8px 24px; background:#0d4f8b; color:white; border:none; border-radius:5px; font-size:0.9rem; font-weight:700; cursor:pointer; }
  @media print { .btn-print { display:none; } body { padding:0; } }
</style>
<script>window.onload=function(){ setTimeout(function(){ window.print(); },500); }</script>
</head>
<body>
<button class="btn-print" onclick="window.print()">&#128438; Guardar como PDF</button>
<h1>INFORME DE PROYECTO: ${proyecto.nombre}</h1>
<p class="sub">NTC 2050 · RETIE 2024 — Resolución 40117</p>
<p class="fecha">Fecha: ${fecha}</p>
<hr>
${seccionConduit}
${seccionBandeja}
<div class="norm-box">
  <h3>Normativa de referencia</h3>
  <ul>
    <li><strong>NTC 2050 Cap. 9, Tabla 1</strong> — Factor máximo de llenado de tuberías conduit: 53% (1 conductor), 31% (2 conductores), 40% (≥ 3 conductores)</li>
    <li><strong>RETIE 2024 — Resolución 40117, Tabla 3.17.6.2.a</strong> — Áreas límite de llenado de bandejas portacables por ancho W</li>
    <li><strong>NTC 2050 Art.392.22(A)</strong> — Llenado de bandejas para cables multiconductores de potencia ≤ 2000 V</li>
    <li><strong>NTC 2050 Art.392.22(A)(1)</strong> — Conductores ≥ 4/0 AWG: capa única, ΣOD ≤ W de la bandeja</li>
    <li><strong>NTC 2050 Art.392.22(A)(2)</strong> — Cables de control: máximo 50% de W×H (H limitada a 150 mm)</li>
    <li><strong>NTC 2050 Art.690.31(C)(2)</strong> — PV Wire en bandejas escalera: límite 50% de W×H</li>
    <li><strong>NTC 2050 Art.310.15(B)(16) y (17)</strong> — Tablas de ampacidad de conductores en bandeja</li>
  </ul>
</div>
</body>
</html>`;

    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
  }

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-top">
          <div>
            <h1>Herramienta de Canalizaciones Eléctricas</h1>
            <p className="app-subtitle">NTC 2050 · RETIE 2024 — Resolución 40117</p>
          </div>
          <div className="proyecto-bar">
            <input
              className="proyecto-nombre-input"
              value={proyecto.nombre}
              onChange={e => { setProyecto(p => ({ ...p, nombre: e.target.value })); setGuardado(false); }}
              placeholder="Nombre del proyecto"
            />
            <button className="btn-proj btn-nuevo" onClick={handleNuevo} title="Nuevo proyecto">+ Nuevo</button>
            <button className="btn-proj btn-guardar" onClick={handleGuardar} title="Guardar proyecto">
              {guardado ? '✔ Guardado' : '💾 Guardar'}
            </button>
            <button className="btn-proj btn-cargar" onClick={() => setShowModal(true)} title="Cargar proyecto guardado">📂 Proyectos</button>
            <button className="btn-proj btn-exportar" onClick={handleExportar} title="Exportar proyecto como archivo JSON">⬇ Exportar</button>
            <label className="btn-proj btn-importar" title="Importar proyecto desde archivo JSON">
              ⬆ Importar
              <input type="file" accept=".json" onChange={handleImportar} style={{ display: 'none' }} />
            </label>
            <button className="btn-proj btn-informe" onClick={generarInformeProyecto} title="Generar informe PDF del proyecto">📄 Informe PDF</button>
          </div>
        </div>
        <nav className="tab-nav">
          <button className={`tab-btn ${tab === 'verificador' ? 'tab-active' : ''}`} onClick={() => setTab('verificador')}>
            Verificador de Canalizaciones
          </button>
          <button className={`tab-btn ${tab === 'bandeja' ? 'tab-active' : ''}`} onClick={() => setTab('bandeja')}>
            Selector de Bandejas
          </button>
        </nav>
      </header>

      <main className="app-main">
        <div className="tab-full">
          {tab === 'verificador'
            ? <ConduitCalculator tramos={proyecto.tramosConduit} setTramos={setTramosConduit} />
            : <BandejaSimple tramos={proyecto.tramosBandeja} setTramos={setTramosBandeja} />
          }
        </div>
      </main>

      {showModal && (
        <ProyectosModal
          proyectos={proyectos}
          onCargar={handleCargar}
          onEliminar={eliminar}
          onClose={() => setShowModal(false)}
        />
      )}

      <footer className="app-footer">
        <p>Basado en NTC 2050 (2a actualización) · RETIE — Resolución 40117 de 2024</p>
      </footer>
    </div>
  );
}
