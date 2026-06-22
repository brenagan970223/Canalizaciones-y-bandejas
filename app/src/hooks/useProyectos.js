import { useState } from 'react';

const KEY = 'canal_proyectos';

export function useProyectos() {
  const [proyectos, setProyectos] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
    catch { return []; }
  });

  function guardar(p) {
    const ts = new Date().toLocaleDateString('es-CO');
    const existe = proyectos.some(x => x.id === p.id);
    const updated = existe
      ? proyectos.map(x => x.id === p.id ? { ...p, fecha: ts } : x)
      : [...proyectos, { ...p, fecha: ts }];
    setProyectos(updated);
    localStorage.setItem(KEY, JSON.stringify(updated));
    return updated;
  }

  function eliminar(id) {
    const updated = proyectos.filter(x => x.id !== id);
    setProyectos(updated);
    localStorage.setItem(KEY, JSON.stringify(updated));
  }

  return { proyectos, guardar, eliminar };
}
