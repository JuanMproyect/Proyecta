import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { pct, useEstado } from '../estado.jsx';
import { Encabezado, LeyendaNota, NotaBar, Riesgo } from '../components/ui.jsx';

export default function Seccion() {
  const { id } = useParams();
  const { datos, tutoriaDe, asignarTutoria, asignarVarias, guardando } = useEstado();
  const [asignandoTodos, setAsignandoTodos] = useState(false);
  const navegar = useNavigate();
  const [soloRiesgo, setSoloRiesgo] = useState(false);
  const sec = datos.porSeccion.get(Number(id));
  const lista = useMemo(() => datos.estudiantes.filter((e) => e.seccion === Number(id))
    .filter((e) => !soloRiesgo || e.riesgo !== 'bajo')
    .sort((a, b) => a.estimada - b.estimada), [datos, id, soloRiesgo]);

  if (!sec) return <div className="vacio">No existe la sección {id}. <Link to="/secciones">Volver a secciones</Link></div>;
  const nombre = datos.meta.nombresAsignaturas[sec.asignatura] ?? sec.asignatura;
  const pendientes = lista.filter((e) => e.riesgo === 'alto' && !tutoriaDe.has(e.id));

  return (
    <>
      <Encabezado titulo={nombre} migas={<><Link to="/secciones">Secciones</Link> / {sec.codigo}</>}
        texto={`${sec.modalidad}, ${sec.estudiantes} estudiantes. ${sec.enRiesgo} con nota estimada menor a 65 y ${sec.atencion} en atención (65 a 74).`}>
        <button type="button" className="boton" disabled={pendientes.length === 0 || asignandoTodos}
          onClick={async () => { setAsignandoTodos(true); await asignarVarias(pendientes); setAsignandoTodos(false); }}>
          {asignandoTodos ? 'Asignando…' : pendientes.length ? `Asignar tutoría a ${pendientes.length} en riesgo` : 'Todos los estudiantes en riesgo tienen tutoría'}
        </button>
      </Encabezado>

      <section className="hoja hoja-lista">
        <div className="bloque" style={{ paddingBottom: 8 }}>
          <div className="filtros" style={{ marginBottom: 4, justifyContent: 'space-between' }}>
            <div className="form-check mb-0"><input className="form-check-input" id="solo-riesgo" type="checkbox" checked={soloRiesgo} onChange={(e) => setSoloRiesgo(e.target.checked)} /><label className="form-check-label" htmlFor="solo-riesgo">Mostrar solo en riesgo y atención</label></div>
            <span className="muted small">Ordenados de menor a mayor nota estimada</span>
          </div>
          <LeyendaNota />
        </div>
        <div className="tabla-envoltura">
          <table className="tabla-tarjetas cols-4">
            <thead>
              <tr><th>Cuenta</th><th className="col-barra">Nota final estimada</th><th className="der">Estimada</th><th>Riesgo</th>
                <th className="der">Semana 5</th><th className="der">Asistencia</th><th className="der">Entregas</th><th>Tutoría</th></tr>
            </thead>
            <tbody>
              {lista.map((e) => {
                const t = tutoriaDe.get(e.id);
                return (
                  <tr key={e.id} className="clic" onClick={() => navegar(`/estudiantes/${e.id}`)}>
                    <td className="c-titulo"><Link to={`/estudiantes/${e.id}`} onClick={(ev) => ev.stopPropagation()}>{e.cuenta}</Link></td>
                    <td className="col-barra c-barra"><NotaBar est={e} /></td>
                    <td className="der num" data-label="Estimada"><strong>{e.estimada.toFixed(0)}</strong></td>
                    <td className="c-esquina"><Riesgo nivel={e.riesgo} /></td>
                    <td className="der num" data-label="Semana 5">{pct(e.pct5)}</td>
                    <td className="der num" data-label="Asistencia">{e.asistencia === null ? <span className="muted">Virtual</span> : pct(e.asistencia)}</td>
                    <td className="der num" data-label="Entregas">{pct(e.entregas)}</td>
                    <td className="c-accion" onClick={(ev) => ev.stopPropagation()}>
                      {t ? <span className="etiqueta-tutoria">{t.estado} ({t.sesiones} ses.)</span>
                        : e.riesgo !== 'bajo' ? <button type="button" className="boton chico" disabled={guardando.has(e.id)} onClick={() => asignarTutoria(e)}>{guardando.has(e.id) ? 'Guardando…' : 'Asignar'}</button>
                          : <span className="muted small">No necesita</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {lista.length === 0 && <div className="vacio">Nadie en riesgo en esta sección. Quita el filtro para ver a todos.</div>}
        </div>
      </section>
    </>
  );
}
