import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { pct, prioridad, useEstado } from '../estado.jsx';
import { coincide } from '../utils/texto.js';
import { Encabezado, NotaBar, RelojPeriodo } from '../components/ui.jsx';

export default function Tutorias() {
  const { datos, tutorias, tutoriaDe, asignarTutoria, asignarVarias, guardando } = useEstado();
  const { meta } = datos;
  const [area, setArea] = useState('');
  const [texto, setTexto] = useState('');
  const [mostrar, setMostrar] = useState(15);
  const [asignandoVarios, setAsignandoVarios] = useState(false);
  const codigoSeccion = (id) => datos.porSeccion.get(id)?.codigo ?? '';
  const nombre = (codigo) => meta.nombresAsignaturas[codigo] ?? codigo;

  const cola = useMemo(() => datos.estudiantes
    .filter((e) => e.riesgo === 'alto' && !tutoriaDe.has(e.id) && (!area || e.area === area))
    .filter((e) => coincide(texto, e.cuenta, codigoSeccion(e.seccion), nombre(e.asignatura)))
    .sort((a, b) => prioridad(b) - prioridad(a)), [datos, tutoriaDe, area, texto]); // eslint-disable-line react-hooks/exhaustive-deps

  const areas = [...new Set(datos.estudiantes.map((e) => e.area))].sort();
  return (
    <>
      <Encabezado titulo="Tutorías" texto={`Primero aparecen quienes están unos 6 puntos debajo de 65: con 4 sesiones de tutoría (unos ${(4 * meta.simulador.puntos_por_tutoria).toFixed(0)} puntos) podrían aprobar. Entre notas iguales, va primero quien asiste menos y aún no ha recibido tutorías.`}>
        <RelojPeriodo />
      </Encabezado>

      <section className="hoja hoja-lista">
        <div className="bloque pb-2">
          <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2">
            <h2>Por asignar ({cola.length.toLocaleString('es-HN')})</h2>
            <Link className="small" to="/asignadas">Ver tutorías asignadas ({tutorias.length}) y tutores por área</Link>
          </div>
          <div className="filtros mt-3 mb-0">
            <label>Área
              <select className="form-select form-select-sm" value={area} onChange={(e) => { setArea(e.target.value); setMostrar(15); }}>
                <option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
            <input type="search" className="form-control form-control-sm busqueda" placeholder="Buscar cuenta, asignatura o sección"
              value={texto} onChange={(e) => { setTexto(e.target.value); setMostrar(15); }} aria-label="Buscar cuenta, asignatura o sección" />
            <button type="button" className="boton secundario chico" disabled={!cola.length || asignandoVarios}
              onClick={async () => { setAsignandoVarios(true); await asignarVarias(cola.slice(0, 10)); setAsignandoVarios(false); }}>
              {asignandoVarios ? 'Asignando…' : `Asignar a los primeros ${Math.min(10, cola.length) || 10}`}
            </button>
          </div>
        </div>
        <div className="tabla-envoltura">
          <table className="tabla-tarjetas">
            <thead>
              <tr><th>Cuenta</th><th>Asignatura y sección</th><th className="col-barra">Nota final estimada</th><th className="der">Estimada</th>
                <th className="der">Asistencia</th><th className="der">Tutorías previas</th><th><span className="visually-hidden">Acción</span></th></tr>
            </thead>
            <tbody>
              {cola.slice(0, mostrar).map((e) => (
                <tr key={e.id}>
                  <td className="c-titulo"><Link to={`/estudiantes/${e.id}`}>{e.cuenta}</Link></td>
                  <td className="c-ancha">{nombre(e.asignatura)}<div className="muted small"><Link to={`/secciones/${e.seccion}`}>{codigoSeccion(e.seccion)}</Link>, {e.modalidad}</div></td>
                  <td className="col-barra c-barra"><NotaBar est={e} /></td>
                  <td className="der num c-esquina" data-label="Estimada"><strong>{e.estimada.toFixed(0)}</strong></td>
                  <td className="der num" data-label="Asistencia">{e.asistencia === null ? <span className="muted">Virtual</span> : pct(e.asistencia)}</td>
                  <td className="der num" data-label="Tutorías previas">{e.tutorias5}</td>
                  <td className="c-fin"><button type="button" className="boton chico" disabled={guardando.has(e.id)} onClick={() => asignarTutoria(e)}>{guardando.has(e.id) ? 'Guardando…' : 'Asignar'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {cola.length === 0 && <div className="vacio">{texto ? 'Ningún estudiante en riesgo sin tutoría coincide con la búsqueda.' : `Todos los estudiantes en riesgo${area ? ` de ${area}` : ''} ya tienen tutoría asignada.`}</div>}
          {cola.length > mostrar && <div className="bloque"><button type="button" className="boton secundario" onClick={() => setMostrar((m) => m + 15)}>Mostrar 15 más</button></div>}
        </div>
      </section>
    </>
  );
}
