import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { pct, prioridad, useEstado } from '../estado.jsx';
import { Encabezado, NotaBar, RelojPeriodo } from '../components/ui.jsx';

const SESIONES_POR_TUTOR = 75; // supuesto: 15 sesiones por semana durante las semanas 6 a 10

function descargarCSV(filas, nombres) {
  const enc = ['cuenta', 'asignatura', 'area', 'seccion', 'sesiones', 'estado', 'nota_estimada_al_asignar', 'asignada_por'];
  const lineas = [enc.join(',')].concat(filas.map((t) => [t.cuenta, `"${nombres[t.asignatura] ?? t.asignatura}"`, t.area, t.seccion,
    t.sesiones, t.estado, t.estimadaAlAsignar, t.asignadaPor].join(',')));
  const url = URL.createObjectURL(new Blob(['﻿' + lineas.join('\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'tutorias_asignadas.csv'; a.click(); URL.revokeObjectURL(url);
}

export default function Tutorias() {
  const { datos, tutorias, tutoriaDe, asignarTutoria, asignarVarias, actualizarTutoria, quitarTutoria, guardando } = useEstado();
  const [texto, setTexto] = useState('');
  const [asignandoVarios, setAsignandoVarios] = useState(false);
  const codigoSeccion = (id) => datos.porSeccion.get(id)?.codigo ?? '';
  const { meta } = datos;
  const [area, setArea] = useState('');
  const [mostrar, setMostrar] = useState(15);

  const cola = useMemo(() => datos.estudiantes
    .filter((e) => e.riesgo === 'alto' && !tutoriaDe.has(e.id) && (!area || e.area === area))
    .filter((e) => { const t = texto.trim().toLowerCase(); return !t || String(e.cuenta).includes(t) || codigoSeccion(e.seccion).toLowerCase().includes(t); })
    .sort((a, b) => prioridad(b) - prioridad(a)), [datos, tutoriaDe, area, texto]);

  const cargaArea = useMemo(() => {
    const m = {};
    for (const t of tutorias) { m[t.area] ??= { area: t.area, estudiantes: 0, sesiones: 0 }; m[t.area].estudiantes += 1; m[t.area].sesiones += Number(t.sesiones) || 0; }
    return Object.values(m).sort((a, b) => b.sesiones - a.sesiones);
  }, [tutorias]);

  const areas = [...new Set(datos.estudiantes.map((e) => e.area))].sort();
  return (
    <>
      <Encabezado titulo="Tutorías" texto={`Primero aparecen quienes están unos 6 puntos debajo de 65: con 4 sesiones de tutoría (unos ${(4 * meta.simulador.puntos_por_tutoria).toFixed(0)} puntos) podrían aprobar. Entre notas iguales, va primero quien asiste menos y aún no ha recibido tutorías.`}>
        <RelojPeriodo />
      </Encabezado>

      <div className="pila">
        <section className="hoja">
          <div className="bloque" style={{ paddingBottom: 8 }}>
            <h2>Por asignar ({cola.length})</h2>
            <div className="filtros" style={{ marginTop: 10, marginBottom: 0 }}>
              <label>Área
                <select value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
              </label>
              <input type="search" placeholder="Buscar cuenta o sección (ej. MAT102-2026-Q2-06)" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar cuenta o sección" style={{ minWidth: 300 }} />
              <button type="button" className="boton secundario chico" disabled={!cola.length || asignandoVarios}
                onClick={async () => { setAsignandoVarios(true); await asignarVarias(cola.slice(0, 10)); setAsignandoVarios(false); }}>
                {asignandoVarios ? 'Asignando…' : 'Asignar a los primeros 10'}</button>
            </div>
          </div>
          <div className="tabla-envoltura">
            <table>
              <thead><tr><th>Cuenta</th><th>Asignatura y sección</th><th style={{ width: '26%' }}>Nota final estimada</th><th className="der">Estimada</th><th className="der">Asistencia</th><th className="der">Tutorías previas</th><th /></tr></thead>
              <tbody>
                {cola.slice(0, mostrar).map((e) => (
                  <tr key={e.id}>
                    <td><Link to={`/estudiantes/${e.id}`}>{e.cuenta}</Link></td>
                    <td>{meta.nombresAsignaturas[e.asignatura] ?? e.asignatura}<div className="muted small"><Link to={`/secciones/${e.seccion}`}>{codigoSeccion(e.seccion)}</Link>, {e.modalidad}</div></td>
                    <td><NotaBar est={e} /></td><td className="der num"><strong>{e.estimada.toFixed(0)}</strong></td>
                    <td className="der num">{e.asistencia === null ? <span className="muted">Virtual</span> : pct(e.asistencia)}</td>
                    <td className="der num">{e.tutorias5}</td>
                    <td><button type="button" className="boton chico" disabled={guardando.has(e.id)} onClick={() => asignarTutoria(e)}>{guardando.has(e.id) ? 'Guardando…' : 'Asignar'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {cola.length === 0 && <div className="vacio">{texto ? 'Ningún estudiante en riesgo sin tutoría coincide con la búsqueda.' : `Todos los estudiantes en riesgo${area ? ` de ${area}` : ''} ya tienen tutoría asignada.`}</div>}
            {cola.length > mostrar && <div className="bloque"><button type="button" className="boton secundario" onClick={() => setMostrar((m) => m + 15)}>Mostrar 15 más</button></div>}
          </div>
        </section>

        <div className="rejilla-tutorias">
          <section className="hoja bloque">
            <h2>Tutores necesarios por área</h2>
            <p className="muted small">Calculado con las sesiones asignadas, suponiendo {SESIONES_POR_TUTOR} sesiones por tutor entre las semanas 6 y 10.</p>
            {cargaArea.length === 0 ? <div className="vacio">Aún no hay tutorías asignadas.</div> : (
              <table>
                <thead><tr><th>Área</th><th className="der">Estudiantes</th><th className="der">Sesiones</th><th className="der">Tutores</th></tr></thead>
                <tbody>{cargaArea.map((a) => (
                  <tr key={a.area}><td>{a.area}</td><td className="der num">{a.estudiantes}</td><td className="der num">{a.sesiones}</td>
                    <td className="der num"><strong>{Math.ceil(a.sesiones / SESIONES_POR_TUTOR)}</strong></td></tr>))}
                </tbody>
              </table>
            )}
          </section>

          <section className="hoja">
            <div className="bloque" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2>Asignadas ({tutorias.length})</h2>
              <button type="button" className="boton secundario chico" disabled={!tutorias.length} onClick={() => descargarCSV(tutorias, meta.nombresAsignaturas)}>Descargar lista (CSV)</button>
            </div>
            <div className="tabla-envoltura" style={{ maxHeight: 420 }}>
              <table>
                <thead><tr><th>Cuenta</th><th>Asignatura y sección</th><th className="der">Sesiones</th><th>Estado</th><th /></tr></thead>
                <tbody>
                  {tutorias.map((t) => {
                    const e = datos.porId.get(t.matriculaId);
                    return (
                      <tr key={t.id}>
                        <td><Link to={`/estudiantes/${t.matriculaId}`}>{t.cuenta}</Link>{e && <div className="muted small" style={{ whiteSpace: 'nowrap' }}>Estimada {e.estimada.toFixed(0)}</div>}</td>
                        <td>{meta.nombresAsignaturas[t.asignatura] ?? t.asignatura}<div className="muted small"><Link to={`/secciones/${t.seccion}`}>{codigoSeccion(t.seccion)}</Link></div></td>
                        <td className="der">
                          <select aria-label="Sesiones" value={t.sesiones} onChange={(ev) => actualizarTutoria(t.id, { sesiones: Number(ev.target.value) })}>
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}
                          </select>
                        </td>
                        <td>
                          <select aria-label="Estado" value={t.estado} onChange={(ev) => actualizarTutoria(t.id, { estado: ev.target.value })}>
                            <option>Asignada</option><option>En curso</option><option>Completada</option>
                          </select>
                        </td>
                        <td><button type="button" className="boton secundario chico" onClick={() => quitarTutoria(t.id)}>Quitar</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {tutorias.length === 0 && <div className="vacio">Asigna tutorías desde la lista de arriba o desde una sección.</div>}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
