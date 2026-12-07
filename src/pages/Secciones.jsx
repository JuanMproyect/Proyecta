import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEstado } from '../estado.jsx';
import { Encabezado, RelojPeriodo } from '../components/ui.jsx';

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
    const t = texto.trim().toLowerCase();
    const f = secciones.filter((s) => (!area || s.area === area) && (!modalidad || s.modalidad === modalidad)
      && (!t || s.codigo.toLowerCase().includes(t) || (meta.nombresAsignaturas[s.asignatura] ?? '').toLowerCase().includes(t)));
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
        <input type="search" placeholder="Buscar asignatura o sección" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar" />
        <label>Área
          <select value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
        </label>
        <label>Modalidad
          <select value={modalidad} onChange={(e) => setModalidad(e.target.value)}><option value="">Todas</option><option>Presencial</option><option>Teledocencia</option><option>Virtual</option></select>
        </label>
        <span className="muted small">{filas.length} secciones</span>
      </div>
      <section className="hoja tabla-envoltura">
        <table>
          <thead>
            <tr>{COLUMNAS.map(([c, t]) => (
              <th key={c} className={['estudiantes', 'enRiesgo', 'atencion', 'promedio'].includes(c) ? 'der' : ''}
                aria-sort={orden.campo === c ? (orden.desc ? 'descending' : 'ascending') : 'none'}>
                <button type="button" onClick={() => ordenarPor(c)}>{t}{orden.campo === c ? (orden.desc ? ' ▼' : ' ▲') : ''}</button>
              </th>))}
            </tr>
          </thead>
          <tbody>
            {filas.map((s) => (
              <tr key={s.id} className="clic" onClick={() => navegar(`/secciones/${s.id}`)}>
                <td><Link to={`/secciones/${s.id}`} onClick={(e) => e.stopPropagation()}>{s.codigo}</Link></td>
                <td>{meta.nombresAsignaturas[s.asignatura] ?? s.asignatura}<div className="muted small">{s.area}</div></td>
                <td>{s.modalidad}</td>
                <td className="der num">{s.estudiantes}</td>
                <td className="der num">{s.enRiesgo}</td>
                <td className="der num">{s.atencion}</td>
                <td className="der num">{s.promedio.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filas.length === 0 && <div className="vacio">Ninguna sección coincide con los filtros. Cambia el área, la modalidad o la búsqueda.</div>}
      </section>
    </>
  );
}
