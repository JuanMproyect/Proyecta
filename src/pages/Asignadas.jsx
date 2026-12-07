import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useEstado } from '../estado.jsx';
import { coincide } from '../utils/texto.js';
import { Encabezado, Riesgo } from '../components/ui.jsx';

const SESIONES_POR_TUTOR = 75; // supuesto: 15 sesiones por semana durante las semanas 6 a 10
const ESTADOS = ['Asignada', 'En curso', 'Completada'];

function descargarCSV(filas, nombre, codigoSeccion) {
  const enc = ['cuenta', 'asignatura', 'area', 'seccion', 'sesiones', 'estado', 'nota_estimada_al_asignar', 'asignada_por'];
  const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lineas = [enc.join(',')].concat(filas.map((t) => [t.cuenta, nombre(t.asignatura), t.area, codigoSeccion(t.seccion),
    t.sesiones, t.estado, t.estimadaAlAsignar, t.asignadaPor].map(celda).join(',')));
  const url = URL.createObjectURL(new Blob(['﻿' + lineas.join('\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'tutorias_asignadas.csv'; a.click(); URL.revokeObjectURL(url);
}

export default function Asignadas() {
  const { datos, tutorias, actualizarTutoria, quitarTutoria } = useEstado();
  const { meta } = datos;
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState('');
  const codigoSeccion = (id) => datos.porSeccion.get(id)?.codigo ?? '';
  const nombre = (codigo) => meta.nombresAsignaturas[codigo] ?? codigo;

  const cargaArea = useMemo(() => {
    const m = {};
    for (const t of tutorias) {
      m[t.area] ??= { area: t.area, estudiantes: 0, sesiones: 0 };
      m[t.area].estudiantes += 1; m[t.area].sesiones += Number(t.sesiones) || 0;
    }
    return Object.values(m).sort((a, b) => b.sesiones - a.sesiones);
  }, [tutorias]);
  const totalTutores = cargaArea.reduce((n, a) => n + Math.ceil(a.sesiones / SESIONES_POR_TUTOR), 0);
  const total = cargaArea.reduce((acc, a) => ({ estudiantes: acc.estudiantes + a.estudiantes, sesiones: acc.sesiones + a.sesiones }), { estudiantes: 0, sesiones: 0 });

  const filas = useMemo(() => tutorias
    .filter((t) => (!estado || t.estado === estado) && coincide(texto, t.cuenta, nombre(t.asignatura), codigoSeccion(t.seccion), t.area))
    .sort((a, b) => String(a.cuenta).localeCompare(String(b.cuenta))), [tutorias, texto, estado]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Encabezado titulo="Tutorías asignadas" migas={<><Link to="/tutorias">Tutorías</Link> / Asignadas</>}
        texto="Seguimiento de las tutorías ya asignadas y de cuántos tutores se necesitan en cada área. Los cambios se guardan al momento." />

      <div className="row g-3 align-items-start">
        <div className="col-12 col-xl-8">
          <section className="hoja hoja-lista">
            <div className="bloque pb-2">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <h2>Asignadas ({tutorias.length})</h2>
                <button type="button" className="boton secundario chico" disabled={!filas.length} onClick={() => descargarCSV(filas, nombre, codigoSeccion)}>Descargar lista (CSV)</button>
              </div>
              <div className="filtros mt-3 mb-0">
                <input type="search" className="form-control form-control-sm busqueda" placeholder="Buscar cuenta, asignatura, sección o área"
                  value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar en tutorías asignadas" />
                <label>Estado
                  <select className="form-select form-select-sm" value={estado} onChange={(e) => setEstado(e.target.value)}>
                    <option value="">Todos</option>{ESTADOS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </label>
              </div>
            </div>
            <div className="tabla-envoltura tabla-alta">
              <table className="tabla-tarjetas cols-4">
                <thead><tr><th>Cuenta</th><th>Asignatura y sección</th><th>Riesgo</th><th>Sesiones</th><th>Estado</th><th><span className="visually-hidden">Acción</span></th></tr></thead>
                <tbody>
                  {filas.map((t) => {
                    const e = datos.porId.get(t.matriculaId);
                    return (
                      <tr key={t.id} title={t.asignadaPor ? `Asignada por ${t.asignadaPor}` : undefined}>
                        <td className="c-titulo"><Link to={`/estudiantes/${t.matriculaId}`}>{t.cuenta}</Link>{e && <div className="muted small text-nowrap">Estimada {e.estimada.toFixed(0)}</div>}</td>
                        <td className="c-ancha">{nombre(t.asignatura)}<div className="muted small"><Link to={`/secciones/${t.seccion}`}>{codigoSeccion(t.seccion)}</Link>, {t.area}</div></td>
                        <td className="c-esquina">{e && <Riesgo nivel={e.riesgo} />}</td>
                        <td data-label="Sesiones">
                          <select className="form-select form-select-sm control-corto" aria-label={`Sesiones de la cuenta ${t.cuenta}`} value={t.sesiones}
                            onChange={(ev) => actualizarTutoria(t.id, { sesiones: Number(ev.target.value) })}>
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}
                          </select>
                        </td>
                        <td className="c-doble" data-label="Estado">
                          <select className="form-select form-select-sm control-estado" aria-label={`Estado de la tutoría de la cuenta ${t.cuenta}`} value={t.estado}
                            onChange={(ev) => actualizarTutoria(t.id, { estado: ev.target.value })}>
                            {ESTADOS.map((x) => <option key={x}>{x}</option>)}
                          </select>
                        </td>
                        <td className="c-fin"><button type="button" className="boton secundario chico" onClick={() => quitarTutoria(t.id)}>Quitar</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {tutorias.length === 0 && <div className="vacio">Todavía no hay tutorías. Asígnalas desde <Link to="/tutorias">Tutorías</Link> o desde una sección.</div>}
              {tutorias.length > 0 && filas.length === 0 && <div className="vacio">Ninguna tutoría coincide con la búsqueda.</div>}
            </div>
          </section>
        </div>

        <div className="col-12 col-xl-4">
          <section className="hoja bloque tutores-panel">
            <h2>Tutores necesarios por área</h2>
            <p className="muted small">Cada tutor atiende hasta {SESIONES_POR_TUTOR} sesiones entre las semanas 6 y 10.</p>
            {cargaArea.length === 0 ? <div className="vacio">Aún no hay tutorías asignadas.</div> : (
              <>
                <div className="tutores-total">
                  <span className="valor num">{totalTutores}</span>
                  <span>{totalTutores === 1 ? 'tutor' : 'tutores'} para {total.sesiones} sesiones de {total.estudiantes} {total.estudiantes === 1 ? 'estudiante' : 'estudiantes'}</span>
                </div>
                <ul className="lista-areas">
                  {cargaArea.map((a) => {
                    const tutores = Math.ceil(a.sesiones / SESIONES_POR_TUTOR);
                    const uso = a.sesiones / (tutores * SESIONES_POR_TUTOR);
                    return (
                      <li key={a.area}>
                        <div className="fila"><strong>{a.area}</strong><span className="num"><strong>{tutores}</strong> {tutores === 1 ? 'tutor' : 'tutores'}</span></div>
                        <div className="medidor" role="img" aria-label={`Carga de los tutores de ${a.area}: ${Math.round(100 * uso)} %`}><i style={{ width: `${Math.max(2, 100 * uso)}%` }} /></div>
                        <div className="muted small">{a.estudiantes} {a.estudiantes === 1 ? 'estudiante' : 'estudiantes'}, {a.sesiones} sesiones: {Math.round(100 * uso)} % de la capacidad</div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
