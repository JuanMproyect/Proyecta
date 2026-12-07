import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEstado } from '../estado.jsx';
import { coincide } from '../utils/texto.js';
import { Encabezado, RelojPeriodo } from '../components/ui.jsx';

const ORDENES_MOVIL = [
  ['enRiesgo:d', 'Más estudiantes en riesgo'], ['promedio:a', 'Menor nota promedio'], ['estudiantes:d', 'Más estudiantes'],
  ['codigo:a', 'Código de sección'], ['asignatura:a', 'Asignatura'],
];

const COLUMNAS = [
  ['codigo', 'Sección'], ['asignatura', 'Asignatura'], ['modalidad', 'Modalidad'],
  ['estudiantes', 'Estudiantes'], ['enRiesgo', 'En riesgo'], ['atencion', 'Atención'], ['promedio', 'Nota estimada promedio'],
];

export default function Secciones() {
  const { datos } = useEstado();
  const navegar = useNavigate();
  const { secciones, meta } = datos;
  const [area, setArea] = useState('');
  const [modalidad, setModalidad] = useState('');
  const [texto, setTexto] = useState('');
  const [orden, setOrden] = useState({ campo: 'enRiesgo', desc: true });

  const areas = [...new Set(secciones.map((s) => s.area))].sort();
  const filas = useMemo(() => {
    const f = secciones.filter((s) => (!area || s.area === area) && (!modalidad || s.modalidad === modalidad)
      && coincide(texto, s.codigo, meta.nombresAsignaturas[s.asignatura], s.area, s.modalidad));
    return f.sort((a, b) => {
      const x = a[orden.campo], y = b[orden.campo];
      const c = typeof x === 'number' ? x - y : String(x).localeCompare(String(y));
      return orden.desc ? -c : c;
    });
  }, [secciones, area, modalidad, texto, orden, meta]);

  const ordenarPor = (campo) => setOrden((o) => ({ campo, desc: o.campo === campo ? !o.desc : true }));
  return (
    <>
      <Encabezado titulo="Secciones" texto="Abre una sección para ver la nota estimada de cada estudiante y asignar tutorías.">
        <RelojPeriodo />
      </Encabezado>
      <div className="filtros">
        <input type="search" className="form-control form-control-sm busqueda" placeholder="Buscar asignatura, sección o área" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar asignatura, sección o área" />
        <label>Área
          <select className="form-select form-select-sm" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
        </label>
        <label>Modalidad
          <select className="form-select form-select-sm" value={modalidad} onChange={(e) => setModalidad(e.target.value)}><option value="">Todas</option><option>Presencial</option><option>Teledocencia</option><option>Virtual</option></select>
        </label>
        <label className="d-md-none">Ordenar
          <select className="form-select form-select-sm" value={`${orden.campo}:${orden.desc ? 'd' : 'a'}`}
            onChange={(e) => { const [campo, d] = e.target.value.split(':'); setOrden({ campo, desc: d === 'd' }); }}>
            {!ORDENES_MOVIL.some(([v]) => v === `${orden.campo}:${orden.desc ? 'd' : 'a'}`) && <option value={`${orden.campo}:${orden.desc ? 'd' : 'a'}`}>Personalizado</option>}
            {ORDENES_MOVIL.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <span className="muted small">{filas.length} secciones</span>
      </div>
      <section className="hoja hoja-lista tabla-envoltura">
        <table className="tabla-tarjetas cols-4">
          <thead>
            <tr>{COLUMNAS.map(([c, t]) => (
              <th key={c} className={[['estudiantes', 'enRiesgo', 'atencion', 'promedio'].includes(c) ? 'der' : '', ''].join(' ').trim()}
                aria-sort={orden.campo === c ? (orden.desc ? 'descending' : 'ascending') : 'none'}>
                <button type="button" onClick={() => ordenarPor(c)}>{t}{orden.campo === c ? (orden.desc ? ' ▼' : ' ▲') : ''}</button>
              </th>))}
            </tr>
          </thead>
          <tbody>
            {filas.map((s) => (
              <tr key={s.id} className="clic" onClick={() => navegar(`/secciones/${s.id}`)}>
                <td className="c-titulo"><Link to={`/secciones/${s.id}`} onClick={(e) => e.stopPropagation()}>{s.codigo}</Link></td>
                <td className="c-ancha">{meta.nombresAsignaturas[s.asignatura] ?? s.asignatura}<div className="muted small">{s.area}</div></td>
                <td className="c-esquina c-modalidad">{s.modalidad}</td>
                <td className="der num" data-label="Estudiantes">{s.estudiantes}</td>
                <td className="der num" data-label="En riesgo">{s.enRiesgo}</td>
                <td className="der num" data-label="Atención">{s.atencion}</td>
                <td className="der num" data-label="Promedio">{s.promedio.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filas.length === 0 && <div className="vacio">Ninguna sección coincide con los filtros. Cambia el área, la modalidad o la búsqueda.</div>}
      </section>
    </>
  );
}
